import { datedMatchTitle, defaultTemplate } from "./shareCore";
import { finishDraw } from "./finish";
import { notice } from "./dialogs";
import { previousDraw } from "./reshuffle";
import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import {
  AppState,
  useColorScheme,
  Text,
} from "react-native";
import * as Crypto from "expo-crypto";
import { read, write } from "./storage";
import {
  type Player,
  type Session,
  defaults,
  drawStarters,
  finalizeSession,
  isFinalized,
  randomIndex,
  dealSubstitutes,
  undoSubstitutes,
} from "./draw";
import { quickConfig, quickRoster } from "./quick";
import {
  partialReshuffle,
  reshuffleUnlocked,
  type PartialOptions,
} from "./partial";
import { DialogHost, Theme, light, night } from "./ui";
export { confirmAction, notice } from "./dialogs";
export const uid = () => Crypto.randomUUID();
type Group = { id: string; name: string; players: Player[] };
export const initial = {
  version: 2,
  players: [] as Player[],
  config: defaults,
  title: "Matchday",
  matchDate: "",
  groups: [] as Group[],
  history: [] as Session[],
  current: null as Session | null,
  prefs: {
    theme: "System",
    accent: "Green",
    shake: true,
    motion: true,
    haptics: true,
    sound: false,
    auto: true,
    date: true,
    branding: true,
    template: defaultTemplate as string,
    exportSize: "Adaptive",
    fontScale: 1,
    numbering: true,
    captains: true,
    subs: true,
    arrangement: "Grid",
    background: "",
    venue: "",
    footer: "",
    matchTime: "",
    defaults,
    // New installs start in Quick Mode; existing stored data does not.
    quick: true,
  },
};
export type Data = typeof initial;
function useModel() {
  const [data, set] = useState<Data>(() => {
    const stored = JSON.parse(read() || "null");
    // v1 → v2: extras became substitutes by default and team mode was
    // removed. One-time migration for installs saved before those defaults;
    // choices made afterwards (e.g. Distribute) are preserved.
    const migrate = !stored?.version || stored.version < 2;
    return stored
      ? {
          ...initial,
          ...stored,
          version: 2,
          config: {
            ...stored.config,
            mode: "Both",
            ...(migrate ? { bench: true } : {}),
          },
          prefs: {
            ...initial.prefs,
            ...stored.prefs,
            quick: stored.prefs?.quick ?? false,
            defaults: {
              ...stored.prefs?.defaults,
              mode: "Both",
              ...(migrate ? { bench: true } : {}),
            },
          },
        }
      : initial;
  });
  const [failure, fail] = useState(false);
  const [reveal, show] = useState(false);
  const latest = useRef(data);
  const [temporary, setTemporaryState] = useState<Session[]>([]);
  const temporaryRef = useRef(temporary);
  const persistTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastGenerate = useRef(0);
  const setTemporary = useCallback((next: Session[]) => {
    temporaryRef.current = next;
    setTemporaryState(next);
  }, []);
  // Persisting serializes the whole history. Coalesce bursts (typing,
  // steppers, rapid toggles) into one write instead of blocking the
  // tap/keystroke that triggered each patch; flush on backgrounding.
  const flush = useCallback(() => {
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = undefined;
    try {
      write(JSON.stringify(latest.current));
      fail(false);
    } catch {
      fail(true);
    }
  }, []);
  const patch = useCallback(
    (update: Partial<Data> | ((current: Data) => Partial<Data>)) => {
      let v = typeof update === "function" ? update(latest.current) : update;
      if (v.current === null || v.version !== undefined) setTemporary([]);
      // Changing roster or configuration invalidates an unfinished draw;
      // finalized results are independent snapshots and are kept.
      if (
        (v.players !== undefined || v.config !== undefined) &&
        v.current === undefined &&
        latest.current.current &&
        !isFinalized(latest.current.current)
      ) {
        v = { ...v, current: null };
        setTemporary([]);
      }
      const next = { ...latest.current, ...v };
      latest.current = next;
      set(next);
      if (persistTimer.current) clearTimeout(persistTimer.current);
      persistTimer.current = setTimeout(flush, 250);
    },
    [flush, setTemporary],
  );
  useEffect(() => {
    const app = AppState.addEventListener("change", (s) => {
      if (s !== "active") flush();
    });
    return () => app.remove();
  }, [flush]);
  const previous = previousDraw(data.current, data.history, temporary);
  const back = useCallback(() => {
    const cur = latest.current,
      prev = previousDraw(cur.current, cur.history, temporaryRef.current);
    show(false);
    patch({ current: prev ?? null });
    if (prev)
      setTemporary(temporaryRef.current.filter((t) => t.id !== prev.id));
  }, [patch, setTemporary]);
  // Drafts live only in `current` until finalized. Finalized sessions join
  // History when already there, when autosave is on, or via Done.
  const save = useCallback(
    (s: Session) => {
      const cur = latest.current,
        found = cur.history.some((h) => h.id === s.id),
        draft = !isFinalized(s);
      patch({
        current: s,
        history: draft
          ? cur.history
          : found
            ? cur.history.map((h) => (h.id === s.id ? s : h))
            : cur.prefs.auto
              ? [s, ...cur.history]
              : cur.history,
      });
    },
    [patch],
  );
  const finish = useCallback(() => {
    const cur = latest.current;
    if (!cur.current || !isFinalized(cur.current)) return;
    const next = finishDraw(cur, cur.current, uid());
    // Commit the roster, history and reset together before leaving results.
    try {
      write(JSON.stringify(next));
    } catch {
      notice("Could not save the roster. Your draw is still open. Please try again.");
      return;
    }
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = undefined;
    latest.current = next;
    setTemporary([]);
    fail(false);
    set(next);
  }, [setTemporary]);
  const makePick = useCallback(() => {
    let buf = new Uint32Array(128),
      index = 128;
    return (n: number) =>
      randomIndex(n, () => {
        if (index === 128) {
          Crypto.getRandomValues(buf);
          index = 0;
        }
        return buf[index++];
      });
  }, []);
  const acceptStarters = useCallback((): "substitutes" | "finalized" | null => {
    const s = latest.current.current;
    if (!s || isFinalized(s)) return null;
    try {
      if (!s.bench.length) {
        save(finalizeSession(s));
        return "finalized";
      }
      save({
        ...dealSubstitutes(s, makePick()),
        startersAccepted: true,
        substitutesAccepted: false,
        stage: "substitutes",
      });
      return "substitutes";
    } catch (e) {
      notice(String(e));
      return null;
    }
  }, [makePick, save]);
  const shuffleSubstitutes = useCallback(() => {
    const s = latest.current.current;
    if (!s || s.stage !== "substitutes" || !s.bench.length) return;
    save(dealSubstitutes(s, makePick()));
  }, [makePick, save]);
  const restoreSubstitutes = useCallback(() => {
    const s = latest.current.current;
    if (!s || isFinalized(s)) return;
    save(undoSubstitutes(s));
  }, [save]);
  const acceptSubstitutes = useCallback((): boolean => {
    const s = latest.current.current;
    if (!s || isFinalized(s)) return false;
    try {
      // Legacy unfinished draws preview the original team order.
      save(finalizeSession({
        ...s,
        benchTeamOrder: s.benchTeamOrder ?? s.teams.map((_, i) => i),
      }));
      return true;
    } catch (e) {
      notice(String(e));
      return false;
    }
  }, [save]);
  const generate = useCallback(
    (prev?: Session) => {
      // Ignore duplicate taps/shakes landing before the reveal mounts.
      const now = Date.now();
      if (now - lastGenerate.current < 600) return false;
      const cur = latest.current,
        quick = cur.prefs.quick,
        base = prev?.config ?? cur.config,
        // Quick Mode draws with advanced constraints off; cur.config and
        // player locks are preserved untouched for when it is switched off.
        config = quick ? quickConfig(base) : base,
        rawRoster = prev
          ? [...prev.teams.flatMap((t) => t.players), ...prev.bench]
          : cur.players,
        roster = quick ? quickRoster(rawRoster) : rawRoster;
      try {
        const pick = makePick();
        lastGenerate.current = now;
        const id = uid();
        if (prev && !cur.history.some((h) => h.id === prev.id)) {
          setTemporary([prev, ...temporaryRef.current].slice(0, 50));
        }
        const draft = {
          stage: "starters" as const,
          startersAccepted: false,
          substitutesAccepted: false,
          previousBenchIds: undefined,
          benchTeamOrder: undefined,
          previousBenchTeamOrder: undefined,
          previousId: prev?.id,
        };
        if (prev?.lockedTeams?.length) {
          // Locked teams also bind Shuffle again and shake: only the
          // unlocked teams are redistributed, the rest stay exact.
          save({
            ...reshuffleUnlocked(
              prev,
              {
                config,
                preserveCaptains: !quick,
                respectPlayerLocks: !quick,
              },
              pick,
            ),
            ...draft,
            ...(quick ? { quick: true } : {}),
            id,
            date: now,
          });
          show(cur.prefs.motion);
          return true;
        }
        const result = drawStarters(roster, config, pick);
        save({
          ...draft,
          bench: result.bench,
          ...(quick ? { quick: true } : {}),
          teams: result.teams.map((t) => ({ ...t, id: uid() })),
          title: prev?.title ?? datedMatchTitle(cur.title, cur.matchDate),
          config,
          id,
          date: now,
          matchDate: prev ? prev.matchDate : cur.matchDate || undefined,
        });
        show(cur.prefs.motion);
        return true;
      } catch (e) {
        notice(String(e));
        return false;
      }
    },
    [makePick, save, setTemporary],
  );
  const partial = useCallback(
    (
      s: Session,
      selectedIds: string[],
      options: PartialOptions,
    ): Session | null => {
      const cur = latest.current,
        quick = cur.prefs.quick,
        now = Date.now();
      if (now - lastGenerate.current < 600) return null;
      try {
        const pick = makePick();
        const next = partialReshuffle(
          s,
          selectedIds,
          {
            ...options,
            // Quick Mode hides advanced controls and draws standard random.
            config: quick ? quickConfig(s.config) : s.config,
            preserveCaptains: quick ? false : options.preserveCaptains,
            respectPlayerLocks: quick ? false : options.respectPlayerLocks,
          },
          pick,
        );
        lastGenerate.current = now;
        if (!cur.history.some((h) => h.id === s.id))
          setTemporary([s, ...temporaryRef.current].slice(0, 50));
        const saved: Session = {
          ...next,
          stage: "starters",
          startersAccepted: false,
          substitutesAccepted: false,
          previousBenchIds: undefined,
          benchTeamOrder: undefined,
          previousBenchTeamOrder: undefined,
          previousId: s.id,
          ...(quick ? { quick: true } : { quick: undefined }),
          id: uid(),
          date: now,
        };
        save(saved);
        return saved;
      } catch (e) {
        notice(String(e));
        return null;
      }
    },
    [makePick, save, setTemporary],
  );
  return useMemo(
    () => ({
      data,
      patch,
      generate,
      partial,
      save,
      finish,
      acceptStarters,
      shuffleSubstitutes,
      restoreSubstitutes,
      acceptSubstitutes,
      reveal,
      show,
      failure,
      previous,
      back,
    }),
    [
      data,
      patch,
      generate,
      partial,
      save,
      finish,
      acceptStarters,
      shuffleSubstitutes,
      restoreSubstitutes,
      acceptSubstitutes,
      reveal,
      failure,
      previous,
      back,
    ],
  );
}
const Context = createContext<ReturnType<typeof useModel>>(null!);
export const useApp = () => useContext(Context);
export function Provider({ children }: { children: React.ReactNode }) {
  const model = useModel(),
    p = model.data.prefs,
    system = useColorScheme();
  const c = (p.theme === "System" ? system === "dark" : p.theme === "Dark")
    ? night
    : light;
  const theme = useMemo(
    () =>
      p.accent === "Green"
        ? c
        : {
            ...c,
            brand:
              p.accent === "Ocean"
                ? c.dark
                  ? "#7dcaff"
                  : "#145fa6"
                : c.dark
                  ? "#e0afff"
                  : "#8235a6",
            soft: c.dark ? "#263047" : "#edf0fa",
          },
    [p.accent, c],
  );
  return (
    <Context.Provider value={model}>
      <Theme.Provider value={theme}>
        {model.failure && (
          <Text style={{ backgroundColor: theme.benchBg, color: theme.benchFg, padding: 12 }}>
            Storage full. Changes are temporary.
          </Text>
        )}
        {children}
        <DialogHost />
      </Theme.Provider>
    </Context.Provider>
  );
}
