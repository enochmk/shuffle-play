import { ClearRosterSheet } from "./clearRoster";
import { useShake } from "./use-shake";
import { useFocusEffect, useRouter } from "expo-router";
import { Matches } from "./matches";
import { Export } from "./export";
import { useState, useEffect, useCallback } from "react";
import { Pressable, View, BackHandler } from "react-native";
import { Undo2, CheckCircle2, Circle } from "lucide-react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Card, T, Btn, Row, Sheet, useTheme, Toggle } from "./ui";
import { Reveal } from "./reveal";
import { PresentationScreen } from "./presentation";
import { TeamDetailScreen } from "./teamDetail";
import { useApp, notice, confirmAction } from "./state";
import {
  teamIds,
  lockedTeamIds,
  summarizeReshuffle,
  type ReshuffleSummary,
} from "./partial";
import { isFinalized, type Player, type Session, type Team } from "./draw";
import { formatMatchDateTime } from "./shareCore";
export function Results({
  s,
  final,
}: {
  s: Session;
  final?: boolean;
}) {
  const {
    generate,
    partial,
    patch,
    save,
    acceptStarters,
    data,
    reveal,
    show,
    back,
    previous,
  } = useApp(),
    router = useRouter(),
    isFinal = final ?? isFinalized(s),
    c = useTheme(),
    reduced = useReducedMotion();
  const [fixtures, display] = useState(false);
  const [detail, setDetail] = useState(-1),
    [name, rename] = useState(""),
    [color, tint] = useState(""),
    [chosen, pick] = useState(""),
    [undo, remember] = useState<Session>(),
    [share, exporting] = useState(false),
    [clearing, setClearing] = useState(false),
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
        else if (!isFinal && partialOpen) setPartialOpen(false);
        else if (changesOpen) setChangesOpen(false);
        else if (fixtures) display(false);
        else if (!isFinal && detail >= 0) setDetail(-1);
        else if (isFinal) return false;
        else back();
        return true;
      });
      return () => sub.remove();
    }, [back, share, partialOpen, changesOpen, fixtures, detail, isFinal]),
  );
  const reshuffle = useCallback(() => generate(s), [generate, s]);
  useShake(
    data.prefs.shake &&
      !isFinal &&
      !reveal &&
      !fixtures &&
      !share &&
      !clearing &&
      !partialOpen &&
      detail < 0 &&
      !chosen,
    reshuffle,
  );
  const ids = teamIds(s),
    locked = lockedTeamIds(s),
    quick = data.prefs.quick,
    summary: ReshuffleSummary | undefined =
      !isFinal && !summaryOff && s.reshuffle && previous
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
    if (isFinal) return;
    remember(s);
    // Any manual edit after acceptance invalidates it; re-accept to continue.
    save({
      ...next,
      startersAccepted: false,
      substitutesAccepted: false,
      stage: next.stage === "finalized" ? "finalized" : "starters",
    });
    pick("");
  }
  function onAcceptStarters() {
    // Already accepted: reviewing starters must not reshuffle the bench.
    if (s.startersAccepted && s.bench.length) {
      router.push("/substitutes");
      return;
    }
    const stage = acceptStarters();
    if (stage === "finalized") router.replace("/results");
    else if (stage === "substitutes") router.push("/substitutes");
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
    // Starter stage edits never change substitute membership.
    if (from >= s.teams.length || i >= s.teams.length)
      return notice("Substitutes are ordered separately. Move players between starting teams only.");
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
  function pressDetail(p: Player) {
    if (moving) move(detail, p.id);
    else pick(p.id);
  }
  if (reveal && !reduced && !isFinal)
    return (
      <Reveal teams={s.teams} substitutes={0} done={() => show(false)} />
    );
  function openDetail(i: number) {
    rename(all[i]?.name ?? s.title);
    tint(all[i]?.color ?? "");
    setDetail(i);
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
  function startOver() {
    const saved = data.history.some((h) => h.id === s.id);
    confirmAction(
      saved
        ? "Start a new draw? This draw stays in History and your roster is kept."
        : "Start over? This draw has not been saved — it will be discarded. Your roster is kept.",
      () => patch({ current: null }),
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
  if (!isFinal && detail >= 0) {
    const t = all[detail],
      isSubs = detail >= s.teams.length;
    return (
      <TeamDetailScreen
        name={t.name}
        players={t.players}
        captainId={t.captain}
        isSubs={isSubs}
        locked={isSubs ? undefined : locked.includes(ids[detail])}
        nameDraft={name}
        colorDraft={color}
        teamColor={t.color}
        onName={rename}
        onColor={tint}
        onSaveEdit={
          isSubs
            ? undefined
            : () => {
                if (!name.trim()) return;
                change({
                  ...s,
                  teams: s.teams.map((x, i) =>
                    i === detail ? { ...x, name: name.trim(), color } : x,
                  ),
                });
              }
        }
        movingName={moving?.name}
        canMoveHere={from !== detail}
        selectedId={chosen}
        movedIds={movedIds}
        onBack={() => setDetail(-1)}
        onToggleLock={isSubs ? undefined : () => toggleLock(detail)}
        onPressPlayer={pressDetail}
        onMoveHere={() => move(detail)}
        onCancelMove={() => pick("")}
      />
    );
  }
  return (
    <>
      <PresentationScreen
        title={s.title || "Matchday"}
        total={all.reduce((n, t) => n + t.players.length, 0)}
        entries={all.map((t, i) => ({
          key: i < s.teams.length ? ids[i] : "subs",
          name: t.name,
          color: t.color,
          count: t.players.length,
          captainName: t.players.find((x) => x.id === t.captain)?.name,
          locked: i < s.teams.length ? locked.includes(ids[i]) : undefined,
          isSubs: i >= s.teams.length,
          players: t.players.map((p) => ({
            id: p.id,
            name: p.name,
            captain: p.id === t.captain,
          })),
        }))}
        readOnly={isFinal}
        hideSave={!isFinal}
        confirmed={isFinal}
        acceptLabel={
          s.startersAccepted
            ? "Continue to substitutes"
            : "Accept starting teams"
        }
        onAccept={isFinal ? undefined : onAcceptStarters}
        onBack={() =>
          isFinal
            ? router.canGoBack()
              ? router.back()
              : router.replace("/")
            : router.replace("/roster")
        }
        movingName={moving?.name}
        hasUndo={!!undo}
        hasPrevious={!!previous}
        quick={!!s.quick}
        saved={data.history.some((h) => h.id === s.id)}
        notice={
          <>
            {!isFinal && (
              <T color={c.muted} size={13}>
                ● Starters ○ Bench ○ Final
              </T>
            )}
            {s.matchDate && (
              <T color={c.brand} bold>
                Match · {formatMatchDateTime(s.matchDate, data.prefs.matchTime)}
              </T>
            )}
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
          </>
        }
        onOpen={openDetail}
        onShuffleAgain={reshuffle}
        onShare={() => exporting(true)}
        onPartial={() => {
          setSelectedIds([]);
          setPartialOpen(true);
        }}
        onFixtures={() => display(true)}
        onLockAll={() => setLocked([...ids])}
        onUnlockAll={() => setLocked([])}
        onUndo={() => {
          if (!undo) return;
          save({ ...undo, competition: s.competition, star: s.star });
          remember(undefined);
          pick("");
        }}
        onCancelMove={() => pick("")}
        onPrevious={back}
        onRenameDraw={(title) => change({ ...s, title })}
        onSaveHistory={() => save(s, true)}
        onNewDraw={startOver}
        onClearRoster={() => setClearing(true)}
      />
      {clearing && <ClearRosterSheet close={() => setClearing(false)} />}
      {fixtures && <Matches s={s} close={() => display(false)} />}
      {partialOpen && (
        <Sheet title="Partial reshuffle" close={() => setPartialOpen(false)}>
          <T color={c.muted}>
            Select teams to reshuffle. Other teams will remain unchanged.
          </T>
          <Card style={{ gap: 4 }}>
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
                    <T size={13} color={c.muted}>{t.players.length} players</T>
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
          </Card>
          <Card style={{ gap: 16 }}>
            <Row>
              <T flex>Include substitutes</T>
              <Toggle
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
                  <Toggle
                    accessibilityLabel="Keep captains in place"
                    value={keepCaptains}
                    onValueChange={setKeepCaptains}
                  />
                </Row>
                <Row>
                  <T flex>Respect player locks</T>
                  <Toggle
                    accessibilityLabel="Respect player locks"
                    value={respectLocks}
                    onValueChange={setRespectLocks}
                  />
                </Row>
              </>
            )}
          </Card>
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
            <Card>
              {summary.moved.map((m) => (
                <Row key={m.id}>
                  <T bold flex>{m.name}</T>
                  <T flex color={c.muted}>{m.from} → {m.to}</T>
                </Row>
              ))}
            </Card>
          ) : (
            <T>No players changed teams.</T>
          )}
          <Btn primary label="Done" onPress={() => setChangesOpen(false)} />
        </Sheet>
      )}
      {share && <Export s={s} close={() => exporting(false)} />}
    </>
  );
}
