import { appName } from "./brand";
import { previousDraw } from "./reshuffle";
import React, { createContext, useContext, useState, useRef } from "react";
import { Alert, Platform, useColorScheme, Text } from "react-native";
import * as Crypto from "expo-crypto";
import { read, write } from "./storage";
import { type Player, type Session, defaults, draw, randomIndex } from "./draw";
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
  version: 1,
  players: [] as Player[],
  config: defaults,
  title: "Matchday",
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
    defaults,
  },
};
export type Data = typeof initial;
function useModel() {
  const [data, set] = useState<Data>(() => {
    const stored = JSON.parse(read() || "null");
    return stored
      ? { ...stored, prefs: { ...initial.prefs, ...stored.prefs } }
      : initial;
  });
  const [failure, fail] = useState(false);
  const [reveal, show] = useState(false);
  const latest = useRef(data);
  const [temporary, setTemporary] = useState<Session[]>([]);
  const previous = previousDraw(data.current, data.history, temporary);
  function back() {
    show(false);
    patch({ current: previous ?? null });
    if (previous) setTemporary(temporary.filter((t) => t.id !== previous.id));
  }
  function patch(v: Partial<Data>) {
    if (v.current === null || v.version !== undefined) setTemporary([]);
    const next = { ...latest.current, ...v };
    latest.current = next;
    set(next);
    try {
      write(JSON.stringify(next));
      fail(false);
    } catch {
      fail(true);
    }
  }
  function save(s: Session, force = false) {
    const found = data.history.some((h) => h.id === s.id);
    patch({
      current: s,
      history: found
        ? data.history.map((h) => (h.id === s.id ? s : h))
        : force || data.prefs.auto
          ? [s, ...data.history]
          : data.history,
    });
  }
  function generate(previous?: Session) {
    const config = previous?.config ?? data.config;
    const roster = previous
      ? [...previous.teams.flatMap((t) => t.players), ...previous.bench]
      : data.players;
    try {
      let buf = new Uint32Array(128),
        index = 128;
      const result = draw(roster, config, (n) =>
        randomIndex(n, () => {
          if (index === 128) {
            Crypto.getRandomValues(buf);
            index = 0;
          }
          return buf[index++];
        }),
      );
      const id = uid();
      if (previous && !data.history.some((h) => h.id === previous.id)) {
        setTemporary((old) => [previous, ...old].slice(0, 50));
      }
      save({
        previousId: previous?.id,
        ...result,
        title: previous?.title ?? data.title,
        config,
        id,
        date: Date.now(),
      });
      show(data.prefs.motion);
    } catch (e) {
      notice(String(e));
    }
  }
  return { data, patch, generate, save, reveal, show, failure, previous, back };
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
  return (
    <Context.Provider value={model}>
      <Theme.Provider
        value={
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
              }
        }
      >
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
