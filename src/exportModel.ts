import { teamSubstitutes, type Session, type Team } from "./draw";
import { schedule, key } from "./games";
import {
  competitionBlocks,
  playerLine,
  type Block,
  type ContentMode,
} from "./shareCore";

export type ExportTeam = {
  name: string;
  color: string;
  players: Team["players"];
  captain?: string;
};

/** Teams plus a trailing substitutes entry when there is a bench. */
export function teamsWithBench(s: Session): ExportTeam[] {
  return [
    ...s.teams,
    ...(s.bench.length
      ? [{ name: s.benchTeamOrder ? "Substitutes" : "Substitutes — playing order", color: "#64748b", players: s.bench, captain: undefined as string | undefined }]
      : []),
  ];
}

export function competitionFor(s: Session) {
  const competition = s.competition ?? { format: "Round robin" as const, scores: {} };
  const r = schedule(s.teams.length, competition);
  const games = r.games.map((g) => ({ ...g, score: competition.scores[key(g)] as [number, number] | undefined }));
  let jointWinners: string[] | undefined;
  if (r.table && r.winner === undefined && games.length && games.every((g) => g.score)) {
    const top = r.table[0];
    jointWinners = r.table
      .filter((t) => t.points === top.points && t.gd === top.gd && t.gf === top.gf)
      .map((t) => s.teams[t.i].name);
    if (jointWinners.length < 2) jointWinners = undefined;
  }
  return { names: s.teams.map((t) => t.name), games, table: r.table, winner: r.winner, jointWinners };
}
export type Competition = ReturnType<typeof competitionFor>;

export type TeamEdit = { name: string; color: string };

export function blocksFor(args: {
  s: Session;
  mode: ContentMode;
  comp: Competition;
  allTeams: ExportTeam[];
  selected: number[];
  subsIndex: number;
  teamEdits: Record<number, TeamEdit>;
  numbering: boolean;
  captains: boolean;
  lockedExport: boolean;
}): Block[] {
  const { s, mode, comp, allTeams, selected, subsIndex, teamEdits, numbering, captains, lockedExport } = args;
  if (mode !== "Teams") return competitionBlocks(mode, comp);
  const assigned = s.benchTeamOrder && selected.includes(subsIndex)
    ? teamSubstitutes(s) : null;
  if (assigned && selected.length === 1) {
    return assigned.flatMap((group, i) => group.length ? [{
      name: s.teams[i].name + " · Substitutes",
      color: s.teams[i].color,
      lines: group.map((p, j) => playerLine(p.name, j + 1, { numbering, captain: false })),
    }] : []);
  }
  return allTeams
    .map((t, i) => ({ t, i }))
    .filter(({ i }) => selected.includes(i) && !(assigned && i === subsIndex))
    .map(({ t, i }) => {
      const edit = lockedExport ? undefined : teamEdits[i];
      return {
        name: edit?.name ?? t.name,
        color: edit?.color ?? t.color,
        lines: t.players.map((p, j) =>
          playerLine(p.name, j + 1, {
            // Substitute order stays numbered even if numbering is off.
            numbering: i === subsIndex ? true : numbering,
            captain: captains && p.id === t.captain,
          }),
        ).concat((assigned?.[i] ?? []).map((p, j) =>
          "Sub · " + playerLine(p.name, j + 1, { numbering, captain: false }),
        )),
      };
    });
}
