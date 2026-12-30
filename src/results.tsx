import { ClearRosterSheet } from "./clearRoster";
import { useShake } from "./use-shake";
import { useFocusEffect, useRouter } from "expo-router";
import { Matches } from "./matches";
import { Export } from "./export";
import { useState, useEffect, useCallback } from "react";
import { BackHandler } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { T, useTheme } from "./ui";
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
import { isFinalized, teamSubstitutes, type Player, type Session } from "./draw";
import { formatMatchDateTime } from "./shareCore";
import { applyMoveToTeams, presentationEntries, teamsWithSubs } from "./resultsModel";
import { ChangesSheet, PartialReshuffleSheet, ReshuffleSummaryCard } from "./partialReshuffle";

/**
 * Results orchestrator: owns draw state (selection, detail, sheets) and
 * wires the presentation, move, and partial-reshuffle behaviour to the
 * leaf components in presentation.tsx / partialReshuffle.tsx. Pure team
 * maths lives in resultsModel.ts.
 */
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
    save,
    finish,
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
        else if (isFinal || !previous) return false;
        else back();
        return true;
      });
      return () => sub.remove();
    }, [back, previous, share, partialOpen, changesOpen, fixtures, detail, isFinal]),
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
  const assigned = isFinal && s.benchTeamOrder ? teamSubstitutes(s) : null;
  const all = teamsWithSubs(s, c.muted);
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
      benchTeamOrder: undefined,
      previousBenchTeamOrder: undefined,
      previousBenchIds: undefined,
      stage: next.stage === "finalized" ? "finalized" : "starters",
    });
    pick("");
  }
  function onAcceptStarters() {
    // Flow screens replace each other, keeping exactly one step in the
    // stack: Back from the final screen then lands on the roster (or
    // home) instead of a defunct starters/substitutes screen below it.
    // Already accepted: reviewing starters must not reshuffle the bench.
    if (s.startersAccepted && s.bench.length) {
      router.replace("/substitutes");
      return;
    }
    // Only the focused route guard replaces a finalized draw with Results.
    if (acceptStarters() === "substitutes") router.replace("/substitutes");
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
        "Move player",
      );
      return;
    }
    applyMove(i, other);
  }
  function applyMove(i: number, other?: string) {
    if (!moving) return;
    // Starter stage edits never change substitute membership.
    if (from >= s.teams.length || i >= s.teams.length)
      return notice("Substitutes are assigned separately. Move players between starting teams only.");
    const target = all[i].players.find((p) => p.id === other);
    if (!target && from < s.teams.length && all[from].players.length === 1)
      return notice("A team needs at least one player.");
    const next = applyMoveToTeams(all, i, moving, target);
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
        "Reshuffle",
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
        entries={presentationEntries({ s, ids, locked, assigned, subsColor: c.muted })}
        readOnly={isFinal}
        confirmed={isFinal}
        onAccept={isFinal ? undefined : onAcceptStarters}
        onBack={() =>
          router.canGoBack() ? router.back() : router.replace(isFinal ? "/" : "/roster")
        }
        movingName={moving?.name}
        hasUndo={!!undo}
        hasPrevious={!!previous}
        quick={!!s.quick}
        notice={
          <>
            {!isFinal && (
              <T color={c.muted} size={13}>
                {s.bench.length ? "Review starters before assigning substitutes" : "Review starters before confirming teams"}
              </T>
            )}
            {s.matchDate && (
              <T color={c.brand} bold>
                Match · {formatMatchDateTime(s.matchDate, data.prefs.matchTime)}
              </T>
            )}
            {summary && (
              <ReshuffleSummaryCard
                summary={summary}
                onDismiss={() => hideSummary(true)}
                onViewChanges={() => setChangesOpen(true)}
                onUndo={back}
              />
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
        onDone={finish}
        onClearRoster={() => setClearing(true)}
      />
      {clearing && <ClearRosterSheet close={() => setClearing(false)} />}
      {fixtures && <Matches s={s} close={() => display(false)} />}
      {partialOpen && (
        <PartialReshuffleSheet
          s={s}
          ids={ids}
          locked={locked}
          selectedIds={selectedIds}
          onToggle={toggleSelected}
          onSelectAll={() => setSelectedIds([...eligibleIds])}
          onClearAll={() => setSelectedIds([])}
          includeSubs={includeSubs}
          onIncludeSubs={setIncludeSubs}
          keepCaptains={keepCaptains}
          onKeepCaptains={setKeepCaptains}
          respectLocks={respectLocks}
          onRespectLocks={setRespectLocks}
          quick={quick}
          canRun={canRun}
          partialMessage={partialMessage}
          onClose={() => setPartialOpen(false)}
          onRun={runPartial}
        />
      )}
      {changesOpen && summary && (
        <ChangesSheet summary={summary} onClose={() => setChangesOpen(false)} />
      )}
      {share && <Export s={s} close={() => exporting(false)} />}
    </>
  );
}
