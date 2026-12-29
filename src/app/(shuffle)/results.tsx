import { useCallback } from "react";
import { Home } from "../../home";
import { useFocusEffect, useRouter } from "expo-router";
import { Results } from "../../results";
import { useApp } from "../../state";
import { isFinalized } from "../../draw";

export default function Screen() {
  const { data } = useApp(),
    router = useRouter(),
    s = data.current;
  useFocusEffect(
    useCallback(() => {
      if (!s) {
        // Done clears the session after saving. Unwind the shuffle stack
        // in one operation, including the roster underneath Results.
        if (router.canDismiss()) router.dismissAll();
        else router.replace("/");
      } else if (!isFinalized(s)) router.replace("/starters");
    }, [router, s]),
  );
  // Render the draw in whatever stage it is while the guard redirects,
  // instead of flashing a blank screen during the transition.
  return s ? (
    <Results key={s.id} s={s} final={isFinalized(s)} />
  ) : (
    <Home />
  );
}
