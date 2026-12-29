export type Player = {
  id: string;
  name: string;
  out?: boolean;
  skill?: number;
  position?: string;
  lock?: number;
};
export type Rule = { a: string; b: string; together: boolean };
export type Config = {
  mode: string;
  count: number;
  size: number;
  bench: boolean;
  naming: string;
  balanced: boolean;
  captains: boolean;
  rules: Rule[];
};
export const defaults: Config = {
  mode: "Teams",
  count: 4,
  size: 8,
  bench: false,
  naming: "Colours",
  balanced: false,
  captains: false,
  rules: [],
};
export type Team = {
  // Stable within a session; absent on legacy draws (index is the fallback).
  id?: string;
  name: string;
  color: string;
  players: Player[];
  captain?: string;
};
export type Session = {
  id: string;
  title: string;
  date: number;
  matchDate?: string;
  config: Config;
  teams: Team[];
  bench: Player[];
  previousId?: string;
  // Generated in Quick Mode: standard random only, never Fair Play input.
  quick?: boolean;
  // Team ids locked against reshuffling in this draw.
  lockedTeams?: string[];
  reshuffle?: import("./partial").ReshuffleMeta;
  star?: boolean;
  competition?: import("./games").Competition;
};
export const colors = [
  "#d64550",
  "#3673dd",
  "#09815c",
  "#cb8700",
  "#8951ce",
  "#e56620",
  "#223344",
  "#0c98ab",
];
const labels = [
  "Red",
  "Blue",
  "Green",
  "Gold",
  "Purple",
  "Orange",
  "Slate",
  "Teal",
];
const animals = [
  "Lions",
  "Eagles",
  "Tigers",
  "Sharks",
  "Falcons",
  "Wolves",
  "Bulls",
  "Foxes",
];
export function parse(s: string, removeNumbering = true) {
  return s
    .split(/[\n,;]+/)
    .map((n) => {
      const name = n.replace(/[\u200b-\u200d\ufeff]/g, "").trim();
      return (
        removeNumbering
          ? name.replace(/^(?:\(\d+\)\.?|\d+[.)\-:]+|[-*•])\s*/, "")
          : name
      )
        .replace(/\s+/g, " ")
        .trim();
    })
    .filter(Boolean);
}
export function plan(n: number, c: Config) {
  const count =
    c.mode === "Size"
      ? c.bench
        ? Math.floor(n / c.size)
        : Math.ceil(n / c.size)
      : c.count;
  const size = c.mode === "Teams" ? Math.floor(n / count) : c.size;
  const extra = n - count * size;
  const error =
    n < 2
      ? "Add at least two players"
      : count < 2
        ? "Reduce the size for at least two teams"
        : count > n
          ? "Choose fewer teams"
          : c.mode === "Both" && extra < 0
            ? "Short by " +
              -extra +
              " players. Try " +
              Math.floor(n / count) +
              " per team."
            : "";
  const bench = c.bench ? Math.max(0, extra) : 0;
  const sizes = error
    ? []
    : Array.from(
        { length: count },
        (_, i) =>
          Math.floor((n - bench) / count) + (i < (n - bench) % count ? 1 : 0),
      );
  // Size mode can distribute across two teams as soon as the first overflows.
  const minimum =
    c.mode === "Both" ? c.count * c.size
      : c.mode === "Size" ? (c.bench ? 2 * c.size : c.size + 1)
        : c.count;
  return { count, size, extra, error, bench, sizes, minimum };
}
export function randomIndex(limit: number, next: () => number) {
  const bound = 2 ** 32 - (2 ** 32 % limit);
  let v;
  do {
    v = next();
  } while (v >= bound);
  return v % limit;
}
export function mix<T>(list: T[], pick: (n: number) => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function draw(
  roster: Player[],
  config: Config,
  pick: (n: number) => number,
) {
  const active = roster.filter((p) => !p.out),
    { error, sizes, bench: benchCount } = plan(active.length, config);
  if (error) throw Error(error);
  // First come, first served: the first starting places (in list order)
  // are shuffled into teams; everyone after them is a substitute.
  const reserved = new Set(config.rules.flatMap((r) => [r.a, r.b]));
  const subs = active.slice(active.length - benchCount);
  if (subs.some((p) => p.lock || reserved.has(p.id)))
    throw Error(
      "A locked or paired player is beyond the starting places. Move them earlier in the list or remove the lock or rule.",
    );
  let pool = mix(active.slice(0, active.length - benchCount), pick);
  const bins =
    config.balanced || config.rules.length || pool.some((p) => p.lock)
      ? assign(pool, sizes, config)
      : null;
  const teams: Team[] = sizes.map((s, i) => ({
    name:
      config.naming === "Letters" && i < 26
        ? "Team " + String.fromCharCode(65 + i)
        : (config.naming === "Animals" && animals[i]) ||
          (config.naming === "Colours" && labels[i]) ||
          "Team " + (i + 1),
    color: colors[i % colors.length],
    players: bins?.[i] ?? pool.splice(0, s),
  }));
  if (config.captains)
    for (const t of teams) t.captain = t.players[pick(t.players.length)].id;
  return { teams, bench: subs };
}

// Form inseparable groups, then try the most constrained groups first.
// Random input order breaks ties. Balancing is a heuristic, never a hard rule.
function assign(pool: Player[], sizes: number[], c: Config) {
  const bins: Player[][] = sizes.map(() => []);
  const groups = pool.map((p) => [p]);
  const apart = new Map<string, Set<string>>();
  for (const r of c.rules) {
    const a = groups.find((g) => g.some((p) => p.id === r.a)),
      b = groups.find((g) => g.some((p) => p.id === r.b));
    if (!a || !b) continue;
    if (r.together) {
      if (a !== b) {
        a.push(...b);
        groups.splice(groups.indexOf(b), 1);
      }
    } else
      for (const [x, y] of [
        [r.a, r.b],
        [r.b, r.a],
      ]) {
        if (!apart.has(x)) apart.set(x, new Set());
        apart.get(x)!.add(y);
      }
  }
  const conflicts = (a: Player[], b: Player[]) =>
    a.some((p) => b.some((q) => apart.get(p.id)?.has(q.id)));
  if (groups.some((g) => conflicts(g, g)))
    throw Error("A pair cannot both stay together and play apart.");
  const rating = (g: Player[]) => g.reduce((s, p) => s + (p.skill ?? 3), 0);
  const weight = (g: Player[]) =>
    g.some((p) => p.lock)
      ? 1e7
      : g.length * 1000 +
        g.filter((p) => apart.has(p.id)).length * 100 +
        (c.balanced ? rating(g) : 0);
  groups.sort((a, b) => weight(b) - weight(a));
  let tries = 0;
  function place(k: number): boolean {
    if (k === groups.length) return true;
    if (++tries > 20000)
      throw Error("Search limit reached. Try fewer restrictions.");
    const g = groups[k];
    const cost = (i: number) =>
      !c.balanced
        ? 0
        : rating(bins[i]) / sizes[i] +
          g.reduce(
            (s, p) =>
              s +
              (p.position
                ? bins[i].filter((q) => q.position === p.position).length * 5
                : 0),
            0,
          );
    const choices = bins
      .map((_, i) => i)
      .filter(
        (i) =>
          bins[i].length + g.length <= sizes[i] &&
          g.every((p) => !p.lock || p.lock === i + 1) &&
          !conflicts(g, bins[i]),
      );
    choices.sort((a, b) => cost(a) - cost(b));
    for (const i of choices) {
      bins[i].push(...g);
      if (place(k + 1)) return true;
      bins[i].splice(-g.length);
    }
    return false;
  }
  if (!place(0))
    throw Error(
      "These locks or pairs do not fit. Adjust the rules or team sizes.",
    );
  return bins;
}
