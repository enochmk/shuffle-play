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
  // Redirect only while focused: a covered flow screen must not fire
  // navigation when the draw's stage changes underneath a newer screen.
  useFocusEffect(
    useCallback(() => {
      if (!s) {
        if (router.canGoBack()) router.back();
        else router.replace("/roster");
      } else if (isFinalized(s)) router.replace("/results");
    }, [router, s]),
  );
  // Keep rendering the draw (read-only once finalized) while the guard
  // redirects, instead of flashing a blank screen during the transition.
  return s ? (
    <Results key={s.id} s={s} final={isFinalized(s)} />
  ) : (
    <View style={{ flex: 1, backgroundColor: c.bg }} />
  );
}
