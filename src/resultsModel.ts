import type { Player, Session, Team } from "./draw";
import type { PresentationEntry } from "./presentation";

/** All teams plus a trailing substitutes entry. */
export function teamsWithSubs(s: Session, subsColor: string): Team[] {
  return [...s.teams, { name: "Substitutes", color: subsColor, players: s.bench }];
}

/**
 * Move/swap `moving` into team `to` (swapping with `target` when given).
 * Pure: returns new teams, preserving captains where possible — a captain
 * who leaves is replaced by the team's first remaining player.
 */
export function applyMoveToTeams(
  all: Team[],
  to: number,
  moving: Player,
  target?: Player,
): Team[] {
  return all.map((t, j) => {
    let players = t.players.flatMap((p) =>
      p === moving ? (target ? [target] : []) : p === target ? [moving] : [p],
    );
    if (j === to && !target) players.push(moving);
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
}

export function presentationEntries(args: {
  s: Session;
  ids: string[];
  locked: string[];
  assigned: { id: string; name: string }[][] | null;
  subsColor: string;
}): PresentationEntry[] {
  const { s, ids, locked, assigned, subsColor } = args;
  const all = teamsWithSubs(s, subsColor);
  return (assigned ? s.teams : all).map((t, i) => ({
    key: i < s.teams.length ? ids[i] : "subs",
    name: t.name,
    color: t.color,
    count: t.players.length,
    substitutes: assigned?.[i],
    captainName: t.players.find((x) => x.id === t.captain)?.name,
    locked: i < s.teams.length ? locked.includes(ids[i]) : undefined,
    isSubs: i >= s.teams.length,
    players: t.players.map((p) => ({
      id: p.id,
      name: p.name,
      captain: p.id === t.captain,
    })),
  }));
}
