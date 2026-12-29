import { z } from "zod";
const str = z.string(),
  flag = z.boolean(),
  number = z.number().int().nonnegative(),
  count = number.min(1).max(999);
const player = z.object({
  id: str,
  name: str,
  out: flag.optional(),
  skill: number.max(5).optional(),
  lock: number.optional(),
  position: str.optional(),
});
const players = z
  .array(player)
  .refine((v) => new Set(v.map((p) => p.id)).size === v.length);
const config = z.object({
  mode: z.enum(["Teams", "Size", "Both"]),
  count: count.min(2),
  size: count,
  bench: flag,
  naming: str,
  balanced: flag,
  captains: flag,
  rules: z.array(z.object({ a: str, b: str, together: flag })),
});
const team = z.object({
  id: str.optional(),
  name: str,
  color: str.regex(/^#[0-9a-f]{6}$/i),
  players,
  captain: str.optional(),
});
const session = z.object({
  id: str,
  title: str,
  date: number,
  matchDate: z.iso.date().optional(),
  config,
  teams: z.array(team).min(2),
  bench: players,
  previousId: str.optional(),
  stage: z.enum(["starters", "substitutes", "finalized"]).optional(),
  startersAccepted: flag.optional(),
  substitutesAccepted: flag.optional(),
  previousBenchIds: z.array(str).optional(),
  benchTeamOrder: z.array(number).optional(),
  previousBenchTeamOrder: z.array(number).optional(),
  quick: flag.optional(),
  lockedTeams: z.array(str).optional(),
  reshuffle: z
    .object({
      type: z.enum(["partial", "unlocked"]),
      teamIds: z.array(str),
      includeSubstitutes: flag,
      preserveCaptains: flag,
    })
    .optional(),
  star: flag.optional(),
  competition: z
    .object({
      format: z.enum(["Round robin", "Knockout"]),
      scores: z.record(str, z.tuple([number, number])),
    })
    .optional(),
}).refine((s) => {
  for (const order of [s.benchTeamOrder, s.previousBenchTeamOrder]) {
    if (!order) continue;
    if (order.length !== s.teams.length || new Set(order).size !== order.length ||
        order.some((i) => i >= s.teams.length)) return false;
  }
  if (!s.previousBenchTeamOrder) return true;
  const ids = new Set(s.previousBenchIds);
  return s.previousBenchIds?.length === s.bench.length &&
    ids.size === s.bench.length && s.bench.every((p) => ids.has(p.id));
});
export const schema = z.object({
  // v1 backups predate the Bench default migration; both still restore.
  version: z.union([z.literal(1), z.literal(2)]),
  players,
  config,
  title: str,
  matchDate: z.union([z.literal(""), z.iso.date()]).default(""),
  groups: z.array(z.object({ id: str, name: str, players })),
  history: z.array(session),
  current: session.nullable(),
  prefs: z.object({
    theme: str,
    accent: str,
    shake: flag.default(true),
    motion: flag,
    haptics: flag,
    sound: flag,
    auto: flag,
    date: flag,
    branding: flag,
    template: str,
    exportSize: str.default("Adaptive"),
    fontScale: z.number().min(0.5).max(2).default(1),
    numbering: flag.default(true),
    captains: flag.default(true),
    subs: flag.default(true),
    arrangement: str.default("Grid"),
    background: str.default(""),
    venue: str.default(""),
    footer: str.default(""),
    matchTime: str.default(""),
    defaults: config,
    // Backups predating Quick Mode restore with advanced mode on.
    quick: flag.default(false),
  }),
});
