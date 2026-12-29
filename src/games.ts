export type Score = [number, number];
export type Game = { a: number; b: number; round: number };
export type Competition = { format: string; scores: Record<string, Score> };
export const key = (g: Game) => [g.round, g.a, g.b].join("-");
export function schedule(n: number, { format, scores }: Competition) {
  let ids = Array.from({ length: n }, (_, i) => i),
    round = 1;
  const games: Game[] = [];
  if (format === "Knockout") {
    while (ids.length > 1) {
      const next: number[] = [];
      for (let i = 0; i < ids.length; i += 2) {
        const a = ids[i],
          b = ids[i + 1];
        if (b === undefined) {
          next.push(a);
          continue;
        }
        const g = { a, b, round },
          s = scores[key(g)];
        games.push(g);
        if (s && s[0] !== s[1]) next.push(s[0] > s[1] ? a : b);
      }
      if (next.length !== Math.ceil(ids.length / 2)) return { games };
      round++;
      ids = next;
    }
    return { games, winner: ids[0] };
  }
  if (n % 2) ids.push(-1);
  for (; round < ids.length; round++) {
    for (let i = 0; i < ids.length / 2; i++) {
      let a = ids[i],
        b = ids[ids.length - i - 1];
      if (a !== -1 && b !== -1) games.push({ a, b, round });
    }
    ids.splice(1, 0, ids.pop()!);
  }
  const table = Array.from({ length: n }, (_, i) => ({
    i,
    points: 0,
    gd: 0,
    gf: 0,
    played: 0,
  }));
  for (let g of games) {
    let s = scores[key(g)];
    if (!s) continue;
    for (const [i, f, a] of [
      [g.a, s[0], s[1]],
      [g.b, s[1], s[0]],
    ]) {
      const t = table[i];
      t.points += f > a ? 3 : f === a ? 1 : 0;
      t.gd += f - a;
      t.gf += f;
      t.played++;
    }
  }
  const compare = (x: (typeof table)[number], y: (typeof table)[number]) =>
    y.points - x.points || y.gd - x.gd || y.gf - x.gf;
  table.sort(compare);
  return {
    games,
    table,
    winner:
      games.every((g) => scores[key(g)]) && compare(table[0], table[1]) !== 0
        ? table[0].i
        : undefined,
  };
}
