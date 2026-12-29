import { useShake } from "./use-shake";
import { useFocusEffect } from "expo-router";
import { Matches } from "./matches";
import { Export } from "./export";
import { useState, useEffect, useCallback } from "react";
import { View, Pressable, BackHandler } from "react-native";
import {
  Pencil,
  Shuffle,
  Undo2,
  Share2,
  ArrowLeft,
  Users,
} from "lucide-react-native";
import Animated, {
  FadeInDown,
  useReducedMotion,
} from "react-native-reanimated";
import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Page, Card, T, Btn, Row, Choices, Sheet, Field, useTheme } from "./ui";
import { useApp, notice } from "./state";
import { colors, type Session, type Team } from "./draw";
function Reveal({ done }: { done: () => void }) {
  useEffect(() => {
    const timer = setTimeout(done, 1350);
    return () => clearTimeout(timer);
  }, [done]);
  return (
    <Page title="Drawing teams" footer={<Btn label="Skip" onPress={done} />}>
      {colors.slice(0, 4).map((color, i) => (
        <Animated.View
          key={color}
          entering={FadeInDown.delay(i * 220).duration(370)}
        >
          <Card
            style={{
              backgroundColor: color,
              alignItems: "center",
              padding: 25,
            }}
          >
            <Shuffle color="white" size={34} />
          </Card>
        </Animated.View>
      ))}
    </Page>
  );
}
export function Results({ s }: { s: Session }) {
  const { generate, patch, save, data, reveal, show, back, previous } =
      useApp(),
    c = useTheme(),
    reduced = useReducedMotion();
  const [fixtures, display] = useState(false);
  const [view, mode] = useState("Grid"),
    [index, select] = useState(0),
    [edit, open] = useState(-1),
    [name, rename] = useState(""),
    [color, tint] = useState(""),
    [chosen, pick] = useState(""),
    [undo, remember] = useState<Session>(),
    [share, exporting] = useState(false);
  const sound = useAudioPlayer(require("../assets/tap.wav"));
  useEffect(() => {
    if (reveal && reduced) show(false);
  }, [reveal, reduced, show]);
  useEffect(() => {
    if (data.prefs.haptics) Haptics.selectionAsync().catch(() => {});
    if (data.prefs.sound) sound.play();
    // Feedback only when opening a draw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        back();
        return true;
      });
      return () => sub.remove();
    }, [back]),
  );
  const reshuffle = useCallback(() => generate(s), [generate, s]);
  useShake(
    data.prefs.shake && !reveal && !fixtures && !share && edit < 0 && !chosen,
    reshuffle,
  );
  if (reveal && !reduced) return <Reveal done={() => show(false)} />;
  const all: Team[] = [
    ...s.teams,
    { name: "Substitutes", color: c.muted, players: s.bench },
  ];
  const from = all.findIndex((t) => t.players.some((p) => p.id === chosen)),
    moving = all[from]?.players.find((p) => p.id === chosen);
  function change(next: Session) {
    remember(s);
    save(next);
    pick("");
  }
  function move(i: number, other?: string) {
    if (!moving) return;
    if (other === chosen) {
      pick("");
      return;
    }
    const target = all[i].players.find((p) => p.id === other);
    if (!target && from < s.teams.length && all[from].players.length === 1)
      return notice("A team needs at least one player.");
    let next = all.map((t, j) => {
      let players = t.players.flatMap((p) =>
        p === moving ? (target ? [target] : []) : p === target ? [moving] : [p],
      );
      if (i === j && !target) players.push(moving);
      return {
        ...t,
        players,
        captain: players.some((p) => p.id === t.captain)
          ? t.captain
          : t.captain
            ? players[0]?.id
            : undefined,
      };
    });
    change({
      ...s,
      teams: next.slice(0, -1),
      bench: next[next.length - 1].players,
    });
  }
  function start(i: number) {
    open(i);
    rename(all[i]?.name ?? s.title);
    tint(all[i]?.color ?? "");
  }
  return (
    <Page
      title={s.title || "Matchday"}
      right={
        <Row>
          <Btn
            only
            quiet
            label="Rename draw"
            icon={Pencil}
            onPress={() => start(s.teams.length + 1)}
          />
          <Btn
            label="Roster"
            icon={Users}
            onPress={() => patch({ current: null })}
          />
        </Row>
      }
      footer={
        <Row>
          <Btn
            flex
            primary
            label="Shuffle again"
            icon={Shuffle}
            onPress={reshuffle}
          />
          <Btn label="Share" icon={Share2} onPress={() => exporting(true)} />
        </Row>
      }
    >
      {previous && (
        <Btn label="Previous shuffle" icon={ArrowLeft} onPress={back} />
      )}
      <T bold>
        {all.reduce((n, t) => n + t.players.length, 0)} players ·{" "}
        {s.teams.length} teams · {s.bench.length} subs
      </T>
      <Row wrap>
        <Btn label="Fixtures" onPress={() => display(true)} />
        <Choices items={["Grid", "List", "Solo"]} value={view} set={mode} />
      </Row>
      {fixtures && <Matches s={s} close={() => display(false)} />}
      {view === "Solo" && (
        <Row wrap>
          {all.map((t, i) => (
            <Btn
              key={i}
              label={t.name}
              primary={index === i}
              onPress={() => select(i)}
            />
          ))}
        </Row>
      )}
      <Row wrap>
        <T flex color={c.muted}>
          {moving
            ? "Swap " + moving.name + " or choose a destination"
            : "Tap two names to swap players"}
        </T>
        {moving && <Btn label="Cancel" onPress={() => pick("")} />}
        {undo && (
          <Btn
            icon={Undo2}
            label="Undo"
            onPress={() => {
              save({ ...undo, competition: s.competition, star: s.star });
              remember(undefined);
              pick("");
            }}
          />
        )}
      </Row>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {all.map((t, i) =>
          (view === "Solo" && i !== index) ||
          (!t.players.length && !moving && view !== "Solo") ? null : (
            <Card
              key={i}
              style={{
                width: view === "Grid" ? "48%" : "100%",
                padding: 10,
                borderTopWidth: 5,
                borderTopColor: t.color,
                gap: 2,
              }}
            >
              <Row>
                <T bold flex size={17}>
                  {t.name} · {t.players.length}
                </T>
                {i < s.teams.length && (
                  <Btn
                    label={"Edit " + t.name}
                    icon={Pencil}
                    only
                    quiet
                    onPress={() => start(i)}
                  />
                )}
              </Row>
              {t.players.map((p, j) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  style={{
                    minHeight: 44,
                    justifyContent: "center",
                    padding: 4,
                    borderRadius: 8,
                    backgroundColor: chosen === p.id ? c.soft : "transparent",
                  }}
                  onPress={() => (moving ? move(i, p.id) : pick(p.id))}
                >
                  <Row>
                    <T size={12} color={c.muted}>
                      {j + 1}
                    </T>
                    <T flex>
                      {p.name}
                      {p.id === t.captain ? " ©" : ""}
                    </T>
                  </Row>
                </Pressable>
              ))}
              {moving && from !== i && (
                <Btn label="Move here" onPress={() => move(i)} />
              )}
            </Card>
          ),
        )}
      </View>
      {!data.history.some((h) => h.id === s.id) && (
        <Btn label="Save to history" onPress={() => save(s, true)} />
      )}
      {edit >= 0 && (
        <Sheet title="Rename" close={() => open(-1)}>
          <Field value={name} onChangeText={rename} />
          {edit < s.teams.length && (
            <Row wrap>
              {colors.map((v) => (
                <Pressable
                  key={v}
                  accessibilityLabel={v}
                  onPress={() => tint(v)}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: v,
                    borderWidth: v === color ? 4 : 0,
                    borderColor: c.ink,
                  }}
                />
              ))}
            </Row>
          )}
          <Btn
            label="Save"
            primary
            disabled={!name.trim()}
            onPress={() => {
              change(
                edit >= s.teams.length
                  ? { ...s, title: name.trim() }
                  : {
                      ...s,
                      teams: s.teams.map((t, i) =>
                        i === edit ? { ...t, name: name.trim(), color } : t,
                      ),
                    },
              );
              open(-1);
            }}
          />
        </Sheet>
      )}
      {share && <Export s={s} close={() => exporting(false)} />}
    </Page>
  );
}
