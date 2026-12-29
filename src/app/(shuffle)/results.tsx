import { useEffect } from "react";
import { useRouter } from "expo-router";
import { Results } from "../../results";
import { useApp } from "../../state";
import { isFinalized } from "../../draw";

export default function Screen() {
  const { data } = useApp(),
    router = useRouter(),
    s = data.current;
  useEffect(() => {
    if (!s) {
      router.dismissTo("/");
    } else if (!isFinalized(s)) router.replace("/starters");
  }, [router, s]);
  return s && isFinalized(s) ? <Results key={s.id} s={s} final /> : null;
}
