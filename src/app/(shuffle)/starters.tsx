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
      if (router.canGoBack()) router.back();
      else router.replace("/roster");
    } else if (isFinalized(s)) router.replace("/results");
  }, [router, s]);
  return s && !isFinalized(s) ? <Results key={s.id} s={s} /> : null;
}
