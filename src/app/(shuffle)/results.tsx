import { useCallback } from "react";
import { View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Results } from "../../results";
import { useApp } from "../../state";
import { useTheme } from "../../ui";
import { isFinalized } from "../../draw";

export default function Screen() {
  const { data } = useApp(),
    router = useRouter(),
    s = data.current,
    c = useTheme();
  useFocusEffect(
    useCallback(() => {
      if (!s) {
        router.dismissTo("/");
      } else if (!isFinalized(s)) router.replace("/starters");
    }, [router, s]),
  );
  // Render the draw in whatever stage it is while the guard redirects,
  // instead of flashing a blank screen during the transition.
  return s ? (
    <Results key={s.id} s={s} final={isFinalized(s)} />
  ) : (
    <View style={{ flex: 1, backgroundColor: c.bg }} />
  );
}
