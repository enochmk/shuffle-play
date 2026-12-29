import { useCallback, useState } from "react";
import { BackHandler, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { ArrowLeft, CheckCircle2 } from "lucide-react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { Page, T, Btn, Row, Card, useTheme } from "./ui";
import { useApp } from "./state";
import { PlayerGroup } from "./presentation";
import { Kit } from "./kit";
import { isFinalized, teamSubstitutes } from "./draw";
import { useShake } from "./use-shake";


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

  // Redirect only while focused; keep rendering the current stage while
  // it runs so accepting substitutes never flashes a blank screen.
  useFocusEffect(
    useCallback(() => {
      if (!s) router.replace("/roster");
      else if (isFinalized(s)) router.replace("/results");
      else if (s.stage === "starters") router.replace("/starters");
    }, [router, s]),
  );
  // Flow screens replace each other (see Results), so hardware Back would
  // otherwise pop past Starters to the roster; match the on-screen Back.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!s || isFinalized(s) || s.stage === "starters") return false;
        router.replace("/starters");
        return true;
      });
      return () => sub.remove();
    }, [router, s]),
  );

  useShake(
    data.prefs.shake && bench.length > 0 && !animating && s?.stage === "substitutes",
    () => {
      if (reduced) shuffleSubstitutes();
      else {
        setAnimating(true);
        shuffleSubstitutes();
        setTimeout(() => setAnimating(false), 650);
      }
    },
  );

  if (!s || s.stage === "starters")
    return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  const groups = teamSubstitutes(s);
  const orderKey = JSON.stringify(groups.map((group) => group.map((p) => p.id)));
  const canRestore = !!s.previousBenchTeamOrder;

  return (
    <Page
      title="Substitutes"
      footer={
        <Row>
          <Btn
            flex
            accessibilityLabel="Shuffle substitutes"
            label={animating ? "Shuffling…" : "Shuffle"}
            disabled={!bench.length || animating}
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
              accessibilityLabel="Undo substitute shuffle"
              label="Undo"
              onPress={restoreSubstitutes}
            />
          )}
          <Btn
            flex
            primary
            label="Accept"
            accessibilityLabel="Accept substitutes"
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

      <T color={c.muted}>
        {bench.length} {bench.length === 1 ? "substitute" : "substitutes"} across {s.teams.length} teams. Shuffle to reassign substitutes only.
      </T>
      <Animated.View key={orderKey} entering={reduced ? undefined : FadeInDown.duration(350)} style={{ gap: 12 }}>
        {s.teams.map((team, i) => (
          <Card key={team.id ?? i} style={{ padding: 12 }}>
            <Row>
              <Kit color={team.color} size={36} />
              <T flex bold size={17}>{team.name}</T>
            </Row>
            <PlayerGroup title="Substitutes" players={groups[i]} bench />
          </Card>
        ))}
      </Animated.View>
    </Page>
  );
}
