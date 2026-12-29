import { Deal } from "./kit";
import { useShake } from "./use-shake";
import { useFocusEffect } from "expo-router";
import { Matches } from "./matches";
import { Export } from "./export";
import { memo, useRef, useState, useEffect, useCallback } from "react";
import { View, Pressable, BackHandler, Switch } from "react-native";
import {
  Pencil,
  Shuffle,
  Undo2,
  Share2,
  ArrowLeft,
  Users,
  Lock,
  Unlock,
  CheckCircle2,
  Circle,
} from "lucide-react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Page, Card, T, Btn, Row, Choices, Sheet, Field, useTheme } from "./ui";
import { useApp, notice, confirmAction } from "./state";
import {
  teamIds,
  lockedTeamIds,
  summarizeReshuffle,
  type ReshuffleSummary,
} from "./partial";
import { colors, type Player, type Session, type Team } from "./draw";
import { formatMatchDateTime } from "./shareCore";
function Reveal({ done, teams }: { teams: Team[]; done: () => void }) {
  useEffect(() => {
    // Last kit finishes at (shown-1)*100ms delay + 400ms spring.
    const shown = Math.min(teams.length, 4);
    const timer = setTimeout(done, (shown - 1) * 100 + 450);
    return () => clearTimeout(timer);
  }, [done, teams.length]);
  return (
    <Page title="Drawing teams" footer={<Btn label="Skip" onPress={done} />}>
      <Card
        style={{
          backgroundColor: "#073c31",
          alignItems: "center",
          paddingVertical: 38,
        }}
      >
        <T color="#bdfa68" bold>
          {teams.length} TEAMS
        </T>
        <View
          style={{
            height: 230,
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
          }}
        >
          {teams.slice(0, 4).map((team, i) => (
            <Deal
              key={i}
              color={team.color}
              count={Math.min(teams.length, 4)}
              index={i}
            />
          ))}
        </View>
        <T color="white" bold size={22}>
          Dealing the kits…
        </T>
      </Card>
    </Page>
  );
}
const PlayerRow = memo(function PlayerRow({
  p,
  rank,
  teamIndex,
  selected,
  captain,
  moved,
  soft,
  muted,
  onPress,
}: {
  p: Player;
  rank: number;
  teamIndex: number;
  selected: boolean;
  captain: boolean;
  moved: boolean;
  soft: string;
  muted: string;
  onPress: (i: number, p: Player) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => ({
        minHeight: 44,
        justifyContent: "center",
        padding: 4,
        borderRadius: 8,
        backgroundColor: selected || moved ? soft : "transparent",
        opacity: pressed ? 0.6 : 1,
      })}
      onPress={() => onPress(teamIndex, p)}
    >
      <Row>
        <T size={12} color={muted}>
          {rank}
        </T>
        <T flex>
          {p.name}
          {captain ? " ©" : ""}
        </T>
      </Row>
    </Pressable>
  );
});
export function Results({ s }: { s: Session }) {
  const { generate, partial, patch, save, data, reveal, show, back, previous } =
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
    [share, exporting] = useState(false),
    [partialOpen, setPartialOpen] = useState(false),
    [selectedIds, setSelectedIds] = useState<string[]>([]),
    [includeSubs, setIncludeSubs] = useState(false),
    [keepCaptains, setKeepCaptains] = useState(true),
    [respectLocks, setRespectLocks] = useState(true),
    [summaryOff, hideSummary] = useState(false),
    [changesOpen, setChangesOpen] = useState(false);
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
        // Close the topmost sheet first; never navigate away under a modal.
        if (share) exporting(false);
        else if (partialOpen) setPartialOpen(false);
        else if (changesOpen) setChangesOpen(false);
        else if (fixtures) display(false);
        else if (edit >= 0) open(-1);
        else back();
        return true;
      });
      return () => sub.remove();
    }, [back, share, partialOpen, changesOpen, fixtures, edit]),
  );
  const reshuffle = useCallback(() => generate(s), [generate, s]);
  useShake(
    data.prefs.shake &&
      !reveal &&
      !fixtures &&
      !share &&
      !partialOpen &&
      edit < 0 &&
      !chosen,
    reshuffle,
  );
  const ids = teamIds(s),
    locked = lockedTeamIds(s),
    quick = data.prefs.quick,
    summary: ReshuffleSummary | undefined =
      !summaryOff && s.reshuffle && previous
        ? summarizeReshuffle(previous, s)
        : undefined,
    movedIds = new Set(summary?.moved.map((m) => m.id) ?? []);
  function buzz() {
    if (data.prefs.haptics) Haptics.selectionAsync().catch(() => {});
    if (data.prefs.sound) sound.play();
  }
  function setLocked(next: string[]) {
    change({ ...s, lockedTeams: next.length ? next : undefined });
    buzz();
  }
  function toggleLock(i: number) {
    const id = ids[i];
    setLocked(locked.includes(id) ? locked.filter((x) => x !== id) : [...locked, id]);
  }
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
    const lockedHit =
      (from < s.teams.length && locked.includes(ids[from])) ||
      (i < s.teams.length && locked.includes(ids[i]));
    if (lockedHit) {
      confirmAction(
        "A locked team can be edited manually, but it will no longer stay intact. Continue?",
        () => applyMove(i, other),
      );
      return;
    }
    applyMove(i, other);
  }
  function applyMove(i: number, other?: string) {
    if (!moving) return;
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
  const movingRef = useRef(moving);
  const moveRef = useRef<(i: number, other?: string) => void>(() => {});
  useEffect(() => {
    movingRef.current = moving;
    moveRef.current = move;
  });
  const pressPlayer = useCallback((i: number, p: Player) => {
    if (movingRef.current) moveRef.current(i, p.id);
    else pick(p.id);
  }, []);
  if (reveal && !reduced)
    return <Reveal teams={s.teams} done={() => show(false)} />;
  function start(i: number) {
    open(i);
    rename(all[i]?.name ?? s.title);
    tint(all[i]?.color ?? "");
  }
  const eligibleIds = ids.filter((id) => !locked.includes(id)),
    canRun =
      selectedIds.length >= 2 ||
      (selectedIds.length === 1 && includeSubs && !!s.bench.length),
    partialMessage = canRun
      ? ""
      : selectedIds.length === 1 && !s.bench.length
        ? "One team cannot reshuffle on its own and there are no substitutes to exchange with."
        : "Select at least two teams to reshuffle.";
  function toggleSelected(id: string) {
    buzz();
    setSelectedIds((v) =>
      v.includes(id) ? v.filter((x) => x !== id) : [...v, id],
    );
  }
  function runPartial() {
    const go = () => {
      const next = partial(s, selectedIds, {
        includeSubstitutes: includeSubs,
        preserveCaptains: keepCaptains,
        respectPlayerLocks: respectLocks,
      });
      if (next) {
        buzz();
        setPartialOpen(false);
      }
    };
    const scores = s.competition?.scores ?? {};
    if (Object.keys(scores).length)
      confirmAction(
        "This draw contains recorded results. Reshuffling will create a new draft. Your original teams and scores will remain in history.",
        go,
      );
    else go();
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
        <>
          <Row>
            <Btn
              flex
              label="Partial reshuffle"
              icon={Shuffle}
              onPress={() => {
                setSelectedIds([]);
                setPartialOpen(true);
              }}
            />
          </Row>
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
        </>
      }
    >
      {s.matchDate && (
        <T color={c.brand} bold>
          Match · {formatMatchDateTime(s.matchDate, data.prefs.matchTime)}
        </T>
      )}
      {s.quick && (
        <T color={c.muted}>Quick Mode · standard random draw</T>
      )}
      {previous && (
        <Btn label="Previous shuffle" icon={ArrowLeft} onPress={back} />
      )}
      <T bold>
        {all.reduce((n, t) => n + t.players.length, 0)} players ·{" "}
        {s.teams.length} teams · {s.bench.length} subs
      </T>
      {summary && (
        <Card>
          <Row>
            <T bold flex>
              ✓ Partial reshuffle complete
            </T>
            <Btn label="Dismiss" quiet onPress={() => hideSummary(true)} />
          </Row>
          <T>
            Teams reshuffled {summary.teamsReshuffled} · Teams unchanged{" "}
            {summary.teamsUnchanged}
          </T>
          <T>
            Players moved {summary.playersMoved} · Players retained{" "}
            {summary.playersRetained}
          </T>
          <T>
            Captains preserved {summary.captainsPreserved} · Substitutes
            changed {summary.substitutesChanged}
          </T>
          <Row>
            <Btn label="View changes" onPress={() => setChangesOpen(true)} />
            <Btn label="Undo" icon={Undo2} onPress={back} />
          </Row>
        </Card>
      )}
      <Row wrap>
        <Btn
          label="Lock all teams"
          quiet
          onPress={() => setLocked([...ids])}
        />
        <Btn label="Unlock all teams" quiet onPress={() => setLocked([])} />
      </Row>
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
              key={i < s.teams.length ? ids[i] : "subs"}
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
                  <>
                    <Btn
                      label={
                        (locked.includes(ids[i]) ? "Unlock team " : "Lock team ") +
                        t.name
                      }
                      icon={locked.includes(ids[i]) ? Lock : Unlock}
                      only
                      quiet
                      onPress={() => toggleLock(i)}
                    />
                    <Btn
                      label={"Edit " + t.name}
                      icon={Pencil}
                      only
                      quiet
                      onPress={() => start(i)}
                    />
                  </>
                )}
              </Row>
              {t.players.map((p, j) => (
                <PlayerRow
                  key={p.id}
                  p={p}
                  rank={j + 1}
                  teamIndex={i}
                  selected={chosen === p.id}
                  captain={p.id === t.captain}
                  moved={movedIds.has(p.id)}
                  soft={c.soft}
                  muted={c.muted}
                  onPress={pressPlayer}
                />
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
          <Field
            placeholder={edit < s.teams.length ? "Team name" : "Draw name"}
            value={name}
            onChangeText={rename}
          />
          {edit < s.teams.length && (
            <Row wrap>
              {colors.map((v) => (
                <Pressable
                  key={v}
                  accessibilityLabel={v}
                  onPress={() => tint(v)}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: v,
                    borderWidth: v === color ? 4 : 0,
                    borderColor: c.ink,
                    opacity: pressed ? 0.6 : 1,
                  })}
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
      {partialOpen && (
        <Sheet title="Partial reshuffle" close={() => setPartialOpen(false)}>
          <T color={c.muted}>
            Select teams to reshuffle. Other teams will remain unchanged.
          </T>
          {s.teams.map((t, i) => {
            const isLocked = locked.includes(ids[i]),
              on = selectedIds.includes(ids[i]);
            return (
              <Pressable
                key={ids[i]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on, disabled: isLocked }}
                disabled={isLocked}
                onPress={() => toggleSelected(ids[i])}
                style={({ pressed }) => ({
                  minHeight: 44,
                  justifyContent: "center",
                  opacity: isLocked ? 0.5 : pressed ? 0.65 : 1,
                })}
              >
                <Row>
                  {on ? (
                    <CheckCircle2 color={c.brand} />
                  ) : (
                    <Circle color={c.muted} />
                  )}
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: t.color,
                    }}
                  />
                  <T flex bold={on}>
                    {t.name}
                    {isLocked ? " · locked" : ""}
                  </T>
                  <T color={c.muted}>{t.players.length} players</T>
                </Row>
              </Pressable>
            );
          })}
          <Row>
            <Btn
              flex
              label="Select all"
              onPress={() => setSelectedIds([...eligibleIds])}
            />
            <Btn flex label="Clear all" onPress={() => setSelectedIds([])} />
          </Row>
          <Row>
            <T flex>Include substitutes</T>
            <Switch
              accessibilityLabel="Include substitutes"
              disabled={!s.bench.length}
              value={includeSubs}
              onValueChange={setIncludeSubs}
            />
          </Row>
          {!quick && (
            <>
              <Row>
                <T flex>Keep captains in place</T>
                <Switch
                  accessibilityLabel="Keep captains in place"
                  value={keepCaptains}
                  onValueChange={setKeepCaptains}
                />
              </Row>
              <Row>
                <T flex>Respect player locks</T>
                <Switch
                  accessibilityLabel="Respect player locks"
                  value={respectLocks}
                  onValueChange={setRespectLocks}
                />
              </Row>
            </>
          )}
          <T bold>
            {selectedIds.length} teams selected ·{" "}
            {selectedIds.reduce(
              (n2, id) =>
                n2 + (s.teams[ids.indexOf(id)]?.players.length ?? 0),
              0,
            ) + (includeSubs ? s.bench.length : 0)}{" "}
            players will be reshuffled · {s.teams.length - selectedIds.length}{" "}
            teams will remain unchanged
          </T>
          {!!partialMessage && <T color={c.brand}>{partialMessage}</T>}
          <Btn
            primary
            label={"Reshuffle " + selectedIds.length + " teams"}
            disabled={!canRun}
            onPress={runPartial}
          />
          <Btn label="Cancel" quiet onPress={() => setPartialOpen(false)} />
        </Sheet>
      )}
      {changesOpen && summary && (
        <Sheet title="What changed" close={() => setChangesOpen(false)}>
          {summary.moved.length ? (
            summary.moved.map((m) => (
              <Row key={m.id}>
                <T flex>
                  {m.name} · {m.from} → {m.to}
                </T>
              </Row>
            ))
          ) : (
            <T>No players changed teams.</T>
          )}
          <Btn primary label="Done" onPress={() => setChangesOpen(false)} />
        </Sheet>
      )}
      {share && <Export s={s} close={() => exporting(false)} />}
    </Page>
  );
}
