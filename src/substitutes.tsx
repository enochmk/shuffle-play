import { useEffect, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2 } from "lucide-react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { Page, T, Btn, Row, Card, useTheme } from "./ui";
import { useApp } from "./state";
import { isFinalized } from "./draw";
import { useShake } from "./use-shake";

const pad = (n: number) => String(n).padStart(2, "0");

export function DrawProgress({ stage }: { stage: "starters" | "bench" | "final" }) {
  const c = useTheme();
  const step = (label: string, active: boolean, done: boolean) => (
    <T bold color={done || active ? c.brand : c.muted}>
      {done ? "✓ " : active ? "● " : "○ "}
      {label}
    </T>
  );
  return (
    <Row>
      {step("Starters", stage === "starters", stage !== "starters")}
      {step("Bench", stage === "bench", stage === "final")}
      {step("Final", stage === "final", false)}
    </Row>
  );
}

export function SubstitutesScreen() {
  const {
    data,
    shuffleSubstitutes,
    restoreSubstitutes,
    acceptSubstitutes,
  } = useApp(),
    c = useTheme(),
    router = useRouter(),
    reduced = useReducedMotion();
  const [animating, setAnimating] = useState(false);
  const s = data.current;
  const bench = s?.bench ?? [];

  useEffect(() => {
    if (!s) router.replace("/roster");
    else if (isFinalized(s)) router.replace("/results");
    else if (s.stage === "starters") router.replace("/starters");
  }, [router, s]);

  useShake(
    data.prefs.shake && bench.length > 1 && !animating && !!s && !isFinalized(s),
    () => {
      if (reduced) shuffleSubstitutes();
      else {
        setAnimating(true);
        shuffleSubstitutes();
        setTimeout(() => setAnimating(false), 650);
      }
    },
  );

  if (!s || isFinalized(s) || s.stage === "starters") return null;
  const orderKey = bench.map((p) => p.id).join(",");
  const canRestore =
    !!s.previousBenchIds &&
    s.previousBenchIds.join(",") !== orderKey;

  return (
    <Page
      title="Substitute order"
      footer={
        <Row>
          <Btn
            flex
            accessibilityLabel="Shuffle substitutes"
            label={animating ? "Shuffling…" : "Shuffle"}
            disabled={bench.length < 2 || animating}
            onPress={() => {
              if (reduced) shuffleSubstitutes();
              else {
                setAnimating(true);
                shuffleSubstitutes();
                setTimeout(() => setAnimating(false), 650);
              }
            }}
          />
          {canRestore && (
            <Btn
              flex
              accessibilityLabel="Previous substitute order"
              label="Undo"
              onPress={restoreSubstitutes}
            />
          )}
          <Btn
            flex
            primary
            label="Accept"
            accessibilityLabel="Accept substitute order"
            onPress={() => {
              if (acceptSubstitutes()) router.replace("/results");
            }}
          />
        </Row>
      }
      left={
        <Btn
          quiet
          only
          icon={ArrowLeft}
          label="Back to starting teams"
          onPress={() => router.replace("/starters")}
        />
      }
    >
      <DrawProgress stage="bench" />
      <Card
        style={{
          backgroundColor: c.starterBg,
          borderColor: c.starterBorder,
        }}
      >
        <Row>
          <CheckCircle2 color={c.starterFg} />
          <T bold flex color={c.starterFg}>
            Starting teams accepted
          </T>
        </Row>
      </Card>

      <Animated.View key={orderKey} entering={reduced ? undefined : FadeInDown.duration(350)}>
        <Card
          style={{
            backgroundColor: c.benchBg,
            borderColor: c.benchBorder,
            gap: 6,
          }}
        >
          <Row>
            <View
              style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.benchFg }}
            />
            <T bold flex color={c.benchFg}>
              Substitutes
            </T>
            <T bold color={c.benchFg}>
              {bench.length}
            </T>
          </Row>
          {bench.map((p, i) => (
            <Row key={p.id}>
              <T size={13} color={c.muted}>
                {pad(i + 1)}
              </T>
              <T flex bold={i === 0}>
                {p.name}
                {i === 0 ? " · Next to play" : ""}
              </T>
            </Row>
          ))}
        </Card>
      </Animated.View>
      <T color={c.muted}>Players come on in this order.</T>
    </Page>
  );
}
