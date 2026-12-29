import type { Config, Player, Session, Team } from "./draw";

// Same Fisher–Yates as draw.mix, kept local so the pure module stays
// importable by the node test runner without a bundler.
function shuffled<T>(list: T[], pick: (n: number) => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type PartialOptions = {
  includeSubstitutes?: boolean;
  preserveCaptains?: boolean;
  respectPlayerLocks?: boolean;
  // Generation preferences to apply (callers pass the Quick Mode config
  // in Quick Mode so rules/balancing/captains stay off there).
  config?: Config;
};

export type ReshuffleMeta = {
  type: "partial" | "unlocked";
  teamIds: string[];
  includeSubstitutes: boolean;
  preserveCaptains: boolean;
};

// Stable identity for a team within its session. Legacy teams minted
// before team ids existed keep their position in the full list, so
// 1-based player locks keep their original meaning.
export function teamId(team: Team, index: number): string {
  return team.id ?? `legacy-${index}`;
}

export function teamIds(session: Session): string[] {
  return session.teams.map((t, i) => teamId(t, i));
}

export function lockedTeamIds(session: Session): string[] {
  return session.lockedTeams ?? [];
}

const SUBS = -1;
type Loc = number; // team index, or SUBS for the bench

function locations(session: Session): Map<string, Loc> {
  const loc = new Map<string, Loc>();
  session.teams.forEach((t, i) => t.players.forEach((p) => loc.set(p.id, i)));
  session.bench.forEach((p) => loc.set(p.id, SUBS));
  return loc;
}

export function summarizeReshuffle(before: Session, after: Session) {
  const a = locations(before),
    b = locations(after),
    name = (s: Session, id: string, loc: Loc) =>
      loc === SUBS ? "Substitutes" : s.teams[loc]?.name ?? "Team";
  const moved: { id: string; name: string; from: string; to: string }[] = [];
  let substitutesChanged = 0,
    captainsPreserved = 0;
  const beforeIds = teamIds(before),
    afterIds = teamIds(after);
  before.teams.forEach((t, i) => {
    const at = after.teams.find((nt, j) => afterIds[j] === beforeIds[i]);
    if (at && t.captain && at.captain === t.captain) captainsPreserved++;
  });
  for (const [id, from] of a) {
    const to = b.get(id);
    if (to === undefined || to === from) continue;
    const player =
      before.teams[from]?.players.find((p) => p.id === id) ??
      before.bench.find((p) => p.id === id);
    moved.push({
      id,
      name: player?.name ?? id,
      from: name(before, id, from),
      to: name(after, id, to),
    });
    if (from === SUBS || to === SUBS) substitutesChanged++;
  }
  const reshuffled = after.reshuffle?.teamIds.length ?? 0;
  return {
    teamsReshuffled: reshuffled,
    teamsUnchanged: before.teams.length - reshuffled,
    moved,
    playersMoved: moved.length,
    playersRetained: [...a.keys()].filter((id) => a.get(id) === b.get(id))
      .length,
    captainsPreserved,
    substitutesChanged,
  };
}

export type ReshuffleSummary = ReturnType<typeof summarizeReshuffle>;

// Redistribute only the selected teams' movable players into their original
// capacities. Unselected and locked teams are returned exactly as they were;
// the input session is never mutated.
export function partialReshuffle(
  session: Session,
  selectedIds: string[],
  options: PartialOptions,
  pick: (n: number) => number,
  type: "partial" | "unlocked" = "partial",
): Session {
  const config = options.config ?? session.config,
    includeSubs = !!options.includeSubstitutes,
    preserveCaptains = !!options.preserveCaptains,
    respectLocks = options.respectPlayerLocks ?? true,
    ids = teamIds(session),
    locked = lockedTeamIds(session);
  if (!selectedIds.length) throw Error("Select at least two teams to reshuffle.");
  const selected = selectedIds.map((id) => {
    const i = ids.indexOf(id);
    if (i < 0) throw Error("Unknown team. Reopen the draw and try again.");
    if (locked.includes(id))
      throw Error(`"${session.teams[i].name}" is locked. Unlock it to reshuffle it.`);
    return i;
  });
  if (selected.length < 2 && !(includeSubs && session.bench.length))
    throw Error(
      selected.length === 1 && !session.bench.length
        ? "One team cannot reshuffle on its own and there are no substitutes to exchange with."
        : "Select at least two teams to reshuffle.",
    );

  const fixedHere = (p: Player, team: Team) =>
    (respectLocks && !!p.lock) ||
    (preserveCaptains && team.captain === p.id);
  const fixed = new Map<number, Player[]>(); // team index -> fixed players
  const pool: Player[] = [];
  for (const i of selected) {
    const team = session.teams[i];
    fixed.set(i, team.players.filter((p) => fixedHere(p, team)));
    pool.push(...team.players.filter((p) => !fixedHere(p, team)));
  }
  const fixedBench: Player[] = [];
  if (includeSubs) {
    for (const p of session.bench) {
      if (respectLocks && p.lock) fixedBench.push(p);
      else pool.push(p);
    }
  }
  const slots = selected.map(
    (i) => session.teams[i].players.length - (fixed.get(i)?.length ?? 0),
  );
  const benchSlots = includeSubs ? session.bench.length - fixedBench.length : 0;
  if (slots.reduce((a, b) => a + b, 0) + benchSlots !== pool.length)
    throw Error("Selected teams cannot be reshuffled with the current locks.");

  const finalLoc = (assign: Map<string, Loc>) => {
    const loc = locations(session);
    for (const [id, l] of assign) loc.set(id, l);
    return loc;
  };
  const rulesOk = (assign: Map<string, Loc>) => {
    const loc = finalLoc(assign);
    for (const r of config.rules) {
      const la = loc.get(r.a),
        lb = loc.get(r.b);
      if (la === undefined || lb === undefined) continue;
      const inScope = (id: string) =>
        pool.some((p) => p.id === id) ||
        selected.some((i) => fixed.get(i)?.some((p) => p.id === id));
      if (!inScope(r.a) && !inScope(r.b)) continue; // untouched by this reshuffle
      if (r.together ? !(la === lb && la >= 0) : la === lb && la >= 0)
        return false;
    }
    return true;
  };
  const beforeLoc = locations(session);
  const balancedScore = (assign: Map<string, Loc>) => {
    const byTeam = new Map<number, Player[]>();
    for (const [id, l] of assign) {
      const p = pool.find((q) => q.id === id);
      if (p && l >= 0) byTeam.set(l, [...(byTeam.get(l) ?? []), p]);
    }
    const skill = (i: number) =>
      [...(fixed.get(i) ?? []), ...(byTeam.get(i) ?? [])].reduce(
        (s, p) => s + (p.skill ?? 3),
        0,
      );
    const sizes = selected.map((i) => session.teams[i].players.length);
    const total = selected.reduce((s, i) => s + skill(i), 0);
    const expected = selected.map(
      (i) => (total * session.teams[i].players.length) /
        Math.max(1, sizes.reduce((x, y) => x + y, 0)),
    );
    let score = selected.reduce(
      (s, i, k) => s + (skill(i) - expected[k]) ** 2,
      0,
    );
    for (const i of selected) {
      const ps = [...(fixed.get(i) ?? []), ...(byTeam.get(i) ?? [])]
        .map((p) => p.position)
        .filter((x): x is string => !!x);
      const seen = new Set<string>();
      for (const x of ps) {
        if (seen.has(x)) score += 10;
        seen.add(x);
      }
    }
    return score;
  };

  const attempts = config.balanced ? 40 : 60;
  let best: Map<string, Loc> | null = null,
    bestScore = Infinity,
    sawValid = false;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const shuffledPool = shuffled(pool, pick),
      assign = new Map<string, Loc>();
    let at = 0;
    selected.forEach((teamIdx, k) => {
      for (let j = 0; j < slots[k]; j++) assign.set(shuffledPool[at++].id, teamIdx);
    });
    for (let j = 0; j < benchSlots; j++) assign.set(shuffledPool[at++].id, SUBS);
    if (!rulesOk(assign)) continue;
    sawValid = true;
    const changed = shuffledPool.some(
      (p) => assign.get(p.id) !== beforeLoc.get(p.id),
    );
    if (!changed) continue;
    if (!config.balanced) {
      best = assign;
      break;
    }
    const score = balancedScore(assign);
    if (score < bestScore) {
      bestScore = score;
      best = assign;
    }
  }
  if (!sawValid)
    throw Error(
      "This reshuffle cannot satisfy the current player rules. Select another team or adjust the conflicting rules.",
    );
  if (!best)
    throw Error(
      pool.length <= 1
        ? "No alternative team combination is available with the current locks and player rules."
        : "Could not find a different valid combination with the current locks and player rules.",
    );

  const assign = best;
  const teams: Team[] = session.teams.map((team, i) => {
    if (!selected.includes(i)) return team.id ? team : { ...team, id: ids[i] };
    const players = [
      ...(fixed.get(i) ?? []),
      ...pool.filter((p) => assign.get(p.id) === i),
    ];
    const captain = preserveCaptains
      ? team.captain
      : config.captains && players.length
        ? players[pick(players.length)].id
        : undefined;
    return { ...team, id: ids[i], players, captain };
  });
  const bench = includeSubs
    ? [...fixedBench, ...pool.filter((p) => assign.get(p.id) === SUBS)]
    : session.bench;
  const out: Session = {
    ...session,
    teams,
    bench,
    lockedTeams: locked.length ? [...locked] : undefined,
    competition: undefined,
    reshuffle: {
      type,
      teamIds: selectedIds,
      includeSubstitutes: includeSubs,
      preserveCaptains,
    },
  };
  validate(session, out, selected, ids, locked, assign, pool, fixed);
  return out;
}

function validate(
  before: Session,
  after: Session,
  selected: number[],
  ids: string[],
  locked: string[],
  assign: Map<string, Loc>,
  pool: Player[],
  fixed: Map<number, Player[]>,
) {
  const fail = () => {
    throw Error("Reshuffle validation failed. Your teams were left unchanged.");
  };
  const seen = new Map<string, number>();
  after.teams.forEach((t, i) => {
    for (const p of t.players) {
      if (seen.has(p.id)) fail();
      seen.set(p.id, i);
    }
    if (t.captain && !t.players.some((p) => p.id === t.captain)) fail();
    if (!selected.includes(i)) {
      const b = before.teams[i];
      if (
        t.name !== b.name ||
        t.color !== b.color ||
        t.captain !== b.captain ||
        t.players.length !== b.players.length ||
        t.players.some((p, j) => p.id !== b.players[j].id)
      )
        fail();
      if (locked.includes(ids[i]) && t.players.some((p, j) => p !== b.players[j]))
        fail();
    } else {
      if (t.players.length !== before.teams[i].players.length) fail();
      for (const p of fixed.get(i) ?? [])
        if (!t.players.some((q) => q.id === p.id)) fail();
    }
  });
  for (const p of after.bench) {
    if (seen.has(p.id)) fail();
    seen.set(p.id, SUBS);
  }
  const expected = locations(before);
  if (seen.size !== expected.size) fail();
  for (const id of expected.keys()) if (!seen.has(id)) fail();
  for (const p of pool) if (!assign.has(p.id)) fail();
}

// Shuffle again / shake with team locks: redistribute every unlocked team.
export function reshuffleUnlocked(
  session: Session,
  options: PartialOptions,
  pick: (n: number) => number,
): Session {
  const ids = teamIds(session),
    locked = lockedTeamIds(session),
    unlocked = ids.filter((id) => !locked.includes(id));
  if (!unlocked.length)
    throw Error("All teams are locked. Unlock at least two teams to reshuffle.");
  if (unlocked.length === 1 && !options.includeSubstitutes)
    throw Error(
      "Only one team is unlocked, so its players have nowhere to move. Unlock another team or reshuffle substitutes.",
    );
  return partialReshuffle(session, unlocked, options, pick, "unlocked");
}
