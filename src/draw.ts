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
  mode: "Both",
  count: 4,
  size: 8,
  // Extra players are substitutes by default; Modes can switch to Distribute.
  bench: true,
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
  // Generation lifecycle: absent on legacy sessions (treated as finalized).
  stage?: "starters" | "substitutes" | "finalized";
  startersAccepted?: boolean;
  substitutesAccepted?: boolean;
  previousBenchIds?: string[];
  // Deal the shuffled bench round-robin in this random team order.
  // Older final draws without an order retain their shared bench.
  benchTeamOrder?: number[];
  previousBenchTeamOrder?: number[];
  reshuffle?: import("./partial").ReshuffleMeta;
  star?: boolean;
  competition?: import("./games").Competition;
};
export const colors = [
  "#d64550",
  "#3673dd",
  "#09815c",
  "#6b7280",
  "#8951ce",
  "#e56620",
  "#223344",
  "#0c98ab",
];
const labels = [
  "Red",
  "Blue",
  "Green",
  "Grey",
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
  const pool = mix(active.slice(0, active.length - benchCount), pick);
  const bins =
    config.balanced || config.rules.length || pool.some((p) => p.lock)
      ? assign(pool, sizes, config)
      : null;
  let offset = 0;
  function take(size: number) {
    const start = offset;
    offset += size;
    return pool.slice(start, offset);
  }
  const teams: Team[] = sizes.map((s, i) => ({
    name:
      config.naming === "Letters" && i < 26
        ? "Team " + String.fromCharCode(65 + i)
        : (config.naming === "Animals" && animals[i]) ||
          (config.naming === "Colours" && labels[i]) ||
          "Team " + (i + 1),
    color: colors[i % colors.length],
    players: bins?.[i] ?? take(s),
  }));
  if (config.captains)
    for (const t of teams) t.captain = t.players[pick(t.players.length)].id;
  return { teams, bench: subs };
}

export type Pick = (n: number) => number;

export function isFinalized(s: Session | null | undefined): boolean {
  // Legacy sessions predate stages; saved history is an official result.
  return !!s && (!s.stage || s.stage === "finalized");
}

// First-come, first-served allocation: absent players are excluded first,
// the earliest eligible substitutes fill starting places, the rest bench.
export function allocation(roster: Player[], config: Config) {
  const absent = roster.filter((p) => p.out);
  const eligible = roster.filter((p) => !p.out);
  const p = plan(eligible.length, config);
  const benchCount = p.error ? 0 : p.bench;
  const starters = eligible.slice(0, eligible.length - benchCount);
  const substitutes = eligible.slice(eligible.length - benchCount);
  const reserved = new Set(config.rules.flatMap((r) => [r.a, r.b]));
  const protectedConflict = substitutes.some(
    (player) => player.lock || reserved.has(player.id),
  );
  return { plan: p, starters, substitutes, absent, eligible, protectedConflict };
}

// Generate only starting teams; substitutes keep roster order untouched.
export function drawStarters(roster: Player[], config: Config, pick: Pick) {
  const a = allocation(roster, config);
  if (a.plan.error) throw Error(a.plan.error);
  const { teams } = draw(roster, config, pick);
  return { teams, bench: a.substitutes, starters: a.starters, plan: a.plan };
}

export function dealSubstitutes(s: Session, pick: Pick): Session {
  return {
    ...s,
    previousBenchIds: s.benchTeamOrder ? s.bench.map((p) => p.id) : undefined,
    previousBenchTeamOrder: s.benchTeamOrder,
    bench: shuffleSubstitutes(s.bench, pick),
    benchTeamOrder: mix(s.teams.map((_, i) => i), pick),
  };
}

export function teamSubstitutes(s: Session): Player[][] {
  const groups = s.teams.map((): Player[] => []);
  const order = s.benchTeamOrder ?? s.teams.map((_, i) => i);
  s.bench.forEach((player, i) => groups[order[i % order.length]].push(player));
  return groups;
}

export function undoSubstitutes(s: Session): Session {
  if (!s.previousBenchIds || !s.previousBenchTeamOrder) return s;
  return {
    ...s,
    bench: reorderByIds(s.bench, s.previousBenchIds),
    benchTeamOrder: s.previousBenchTeamOrder,
    previousBenchIds: undefined,
    previousBenchTeamOrder: undefined,
  };
}

export function shuffleSubstitutes(bench: Player[], pick: Pick): Player[] {
  return bench.length < 2 ? [...bench] : mix(bench, pick);
}

export function reorderByIds(
  bench: Player[],
  ids: string[] | undefined,
): Player[] {
  if (!ids || ids.length !== bench.length) return bench;
  const byId = new Map(bench.map((p) => [p.id, p]));
  const next = ids.map((id) => byId.get(id)).filter(Boolean) as Player[];
  return next.length === bench.length ? next : bench;
}

// "" when the composition can be finalized, otherwise why not.
export function validateFinal(s: {
  teams: Team[];
  bench: Player[];
}): string {
  if (s.teams.length < 2) return "At least two teams are needed.";
  const seen = new Set<string>();
  for (const t of s.teams) {
    if (!t.players.length) return "Every team needs at least one player.";
    for (const p of t.players) {
      if (p.out) return p.name + " is marked absent and cannot be finalized.";
      if (seen.has(p.id)) return "A player appears more than once.";
      seen.add(p.id);
    }
    if (t.captain && !t.players.some((p) => p.id === t.captain))
      return "A team captain is no longer in the team.";
  }
  for (const p of s.bench) {
    if (p.out) return p.name + " is marked absent and cannot be finalized.";
    if (seen.has(p.id)) return "A player appears more than once.";
    seen.add(p.id);
  }
  return "";
}

export function finalizeSession(s: Session): Session {
  const error = validateFinal(s);
  if (error) throw Error(error);
  return {
    ...s,
    stage: "finalized",
    startersAccepted: true,
    substitutesAccepted: true,
  };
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
  // Keep team totals in sync with placement and backtracking.
  const totals = sizes.map(() => 0);
  const positions = sizes.map(() => new Map<string, number>());
  function adjust(i: number, group: Player[], delta: number) {
    if (!c.balanced) return;
    for (const p of group) {
      totals[i] += delta * (p.skill ?? 3);
      if (p.position) {
        const counts = positions[i];
        counts.set(p.position, (counts.get(p.position) ?? 0) + delta);
      }
    }
  }
  let tries = 0;
  function place(k: number): boolean {
    if (k === groups.length) return true;
    if (++tries > 20000)
      throw Error("Search limit reached. Try fewer restrictions.");
    const g = groups[k];
    const cost = (i: number) =>
      totals[i] / sizes[i] +
      g.reduce(
        (s, p) =>
          s +
          (p.position
            ? (positions[i].get(p.position) ?? 0) * 5
            : 0),
        0,
      );
    const choices = bins
      .map((_, i) => i)
      .filter(
        (i) =>
          bins[i].length + g.length <= sizes[i] &&
          g.every((p) => !p.lock || p.lock === i + 1) &&
          (!apart.size || !conflicts(g, bins[i])),
      );
    if (c.balanced && choices.length > 1) {
      const costs: number[] = [];
      for (const i of choices) costs[i] = cost(i);
      choices.sort((a, b) => costs[a] - costs[b]);
    }
    for (const i of choices) {
      bins[i].push(...g);
      adjust(i, g, 1);
      if (place(k + 1)) return true;
      adjust(i, g, -1);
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

export type Entry = { raw: string; text: string; player?: Player };

export function entries(players: Player[]): Entry[] {
  return players.map((player) => ({
    raw: player.name,
    text: player.name,
    player,
  }));
}

export function cleanEntries(rows: Entry[], strip: boolean): Entry[] {
  return rows.flatMap(({ raw, player }) =>
    parse(raw, false).map((original, index) => ({
      raw: original,
      text: strip ? parse(original, true).join("") : original,
      player: index === 0 ? player : undefined,
    })),
  );
}

// Keep unchanged lines attached to their IDs and original numbering.
// Leave the active line untrimmed while typing spaces or pressing Return.
export function editEntries(rows: Entry[], value: string, strip: boolean) {
  const lines = value.split("\n");
  const visible = rows.filter((row) => row.text || !row.raw);
  let start = 0;
  while (start < lines.length && visible[start]?.text === lines[start]) start++;
  let end = lines.length,
    oldEnd = visible.length;
  while (
    end > start &&
    oldEnd > start &&
    lines[end - 1] === visible[oldEnd - 1].text
  ) {
    end--;
    oldEnd--;
  }
  const changed = lines.slice(start, end).map((text, i) => {
    const old = start + i < oldEnd ? visible[start + i] : undefined;
    const prefix =
      strip && old && old.raw.endsWith(old.text) && old.text
        ? old.raw.slice(0, -old.text.length)
        : "";
    return { raw: text ? prefix + text : "", text, player: old?.player };
  });
  return [
    ...visible.slice(0, start),
    ...(changed.length > 1 && !(changed.length === 2 && changed[1].text === "")
      ? cleanEntries(changed, strip)
      : changed),
    ...visible.slice(oldEnd),
  ];
}
