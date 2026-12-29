import { appName } from "./brand";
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
  Alert,
  AppState,
  Platform,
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
  reorderByIds,
  shuffleSubstitutes as shuffleBenchOrder,
} from "./draw";
import { quickConfig, quickRoster } from "./quick";
import {
  partialReshuffle,
  reshuffleUnlocked,
  type PartialOptions,
} from "./partial";
import { Theme, light, night } from "./ui";
export const uid = () => Crypto.randomUUID();
export function confirmAction(message: string, yes: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(message)) yes();
  } else
    Alert.alert(appName, message, [
      { text: "Cancel", style: "cancel" },
      { text: "Continue", onPress: yes },
    ]);
}
export function notice(message: string) {
  if (Platform.OS === "web") window.alert(message);
  else Alert.alert(appName, message);
}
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
    template: "Classic",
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
    (v: Partial<Data>) => {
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
  // History when already there, when forced, or when autosave is on.
  const save = useCallback(
    (s: Session, force = false) => {
      const cur = latest.current,
        found = cur.history.some((h) => h.id === s.id),
        draft = !isFinalized(s);
      patch({
        current: s,
        history: draft
          ? cur.history
          : found
            ? cur.history.map((h) => (h.id === s.id ? s : h))
            : force || cur.prefs.auto
              ? [s, ...cur.history]
              : cur.history,
      });
    },
    [patch],
  );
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
      const bench = shuffleBenchOrder(s.bench, makePick());
      if (!s.bench.length) {
        save(finalizeSession({ ...s, bench }));
        return "finalized";
      }
      save({
        ...s,
        bench,
        previousBenchIds: s.bench.map((p) => p.id),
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
    if (!s || isFinalized(s) || s.bench.length < 2) return;
    save({
      ...s,
      previousBenchIds: s.bench.map((p) => p.id),
      bench: shuffleBenchOrder(s.bench, makePick()),
    });
  }, [makePick, save]);
  const restoreSubstitutes = useCallback(() => {
    const s = latest.current.current;
    if (!s || isFinalized(s)) return;
    save({ ...s, bench: reorderByIds(s.bench, s.previousBenchIds) });
  }, [save]);
  const acceptSubstitutes = useCallback((): boolean => {
    const s = latest.current.current;
    if (!s || isFinalized(s)) return false;
    try {
      save(finalizeSession({ ...s, stage: "substitutes" }));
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
          title: prev?.title ?? cur.title,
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
          <Text style={{ backgroundColor: "#ffc" }}>
            Storage full. Changes are temporary.
          </Text>
        )}
        {children}
      </Theme.Provider>
    </Context.Provider>
  );
}
