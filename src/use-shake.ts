import { useDialogOpen } from "./dialogs";
import { useCallback } from "react";
import { AppState, Platform } from "react-native";
import { useFocusEffect } from "expo-router";
import { Accelerometer } from "expo-sensors";
import { shakeDetector } from "./reshuffle";

export function useShake(enabled: boolean, reshuffle: () => void) {
  const blocked = useDialogOpen();
  useFocusEffect(
    useCallback(() => {
      if (blocked || !enabled || Platform.OS === "web") return;
      let subscription:
        ReturnType<typeof Accelerometer.addListener> | undefined;
      let generation = 0;
      function stop() {
        generation++;
        subscription?.remove();
        subscription = undefined;
      }
      function sync() {
        stop();
        if (AppState.currentState !== "active") return;
        const token = generation;
        Accelerometer.isAvailableAsync()
          .then((available) => {
            if (!available || generation !== token) return;
            const detect = shakeDetector(Date.now());
            Accelerometer.setUpdateInterval(40);
            subscription = Accelerometer.addListener((sample) => {
              if (token === generation && detect(sample, Date.now()))
                reshuffle();
            });
          })
          .catch(() => {
            /* The manual action remains available without a sensor. */
          });
      }
      const app = AppState.addEventListener("change", sync);
      sync();
      return () => {
        app.remove();
        stop();
      };
    }, [blocked, enabled, reshuffle]),
  );
}
