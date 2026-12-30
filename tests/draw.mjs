import test from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { parse, plan, defaults, draw, randomIndex } from "../src/draw.ts";
const players = Array.from({ length: 120 }, (_, i) => ({
  name: "Alex",
  id: String(i),
}));
test("WhatsApp paste", () =>
  assert.deepEqual(parse("1. Sam\n  2) Alex \n• Jo\n\nAmy, Yaw"), [
    "Sam",
    "Alex",
    "Jo",
    "Amy",
    "Yaw",
  ]));
test("rejection sampling discards tail", () => {
  let a = [2 ** 32 - 1, 7];
  assert.equal(
    randomIndex(3, () => a.shift()),
    1,
  );
});
test("roster minimum matches the first valid draw in every mode", () => {
  for (const mode of ["Teams", "Size", "Both"]) {
    for (const bench of [true, false]) {
      for (const size of [1, 3, 8]) {
        const config = { ...defaults, mode, bench, size };
        const { minimum } = plan(0, config);
        assert.ok(plan(minimum - 1, config).error);
        assert.equal(plan(minimum, config).error, "");
      }
    }
  }
});
test("examples", () => {
  assert.deepEqual(plan(32, defaults).sizes, [8, 8, 8, 8]);
  assert.deepEqual(plan(30, { ...defaults, mode: "Teams", bench: false }).sizes, [8, 8, 7, 7]);
  assert.equal(plan(35, { ...defaults, mode: "Both", bench: true }).bench, 3);
  assert.ok(plan(28, { ...defaults, mode: "Both" }).error);
  assert.throws(() => draw([], defaults, randomInt));
});
test("fourth colour team is Grey, not Gold", () => {
  const { teams } = draw(players.slice(0, 32), defaults, randomInt);
  assert.equal(teams[3].name, "Grey");
  assert.equal(teams[3].color, "#6b7280");
  assert.ok(!teams.some((t) => t.name === "Gold"));
});
test("every attendee once, sizes respected", () => {
  for (let n = 2; n <= 120; n++)
    for (let mode of ["Teams", "Size", "Both"])
      for (let bench of [true, false]) {
        let c = { ...defaults, mode, bench },
          p = plan(n, c);
        if (p.error) continue;
        let roster = players.slice(0, n),
          r = draw(
            [...roster, { id: "away", name: "Test", out: true }],
            c,
            randomInt,
          );
        assert.deepEqual(
          r.teams.map((t) => t.players.length),
          p.sizes,
        );
        assert.deepEqual(
          [...r.teams.flatMap((t) => t.players), ...r.bench]
            .map((p) => p.id)
            .sort(),
          roster.map((p) => p.id).sort(),
        );
        assert.equal(r.bench.length, p.bench);
      }
});
test("locks, grouped players, opponents, captains and skill balance", () => {
  let roster = players
    .slice(0, 8)
    .map((p, i) => ({ ...p, skill: i < 4 ? 5 : 1, lock: i === 0 ? 2 : 0 }));
  let config = {
    ...defaults,
    mode: "Teams",
    count: 2,
    balanced: true,
    captains: true,
    rules: [
      { a: "0", b: "4", together: true },
      { a: "0", b: "1", together: false },
    ],
  };
  const { teams } = draw(roster, config, randomInt);
  assert.ok(teams[1].players.some((p) => p.id === "0"));
  assert.ok(teams[1].players.some((p) => p.id === "4"));
  assert.ok(teams[0].players.some((p) => p.id === "1"));
  assert.ok(teams.every((t) => t.players.some((p) => t.captain === p.id)));
  assert.throws(() =>
    draw(
      roster,
      {
        ...config,
        rules: [...config.rules, { a: "0", b: "4", together: false }],
      },
      randomInt,
    ),
  );
});
import { schedule, key } from "../src/games.ts";
test("round robin has each pairing once including odd counts", () => {
  for (let n = 2; n <= 17; n++) {
    const c = { format: "League", scores: {} },
      r = schedule(n, c);
    assert.equal(
      new Set(r.games.map((g) => [g.a, g.b].sort().join("-"))).size,
      (n * (n - 1)) / 2,
    );
    for (const g of r.games) c.scores[key(g)] = g.a === 0 ? [1, 0] : [0, 1];
    assert.equal(schedule(n, c).winner, 0);
  }
});
test("knockout byes and advancement", () => {
  let c = { format: "Knockout", scores: {} };
  for (let i = 0; i < 3; i++)
    for (let g of schedule(5, c).games) c.scores[key(g)] = [2, 1];
  assert.equal(schedule(5, c).winner, 0);
  assert.equal(schedule(5, c).games.length, 4);
});

test("every permutation of three players occurs once across valid index paths", () => {
  const paths = new Set();
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 2; b++) {
      let picks = [a, b];
      const result = draw(players.slice(0, 3), { ...defaults, mode: "Teams", count: 2, bench: false }, () =>
        picks.shift(),
      );
      paths.add(
        result.teams
          .flatMap((t) => t.players)
          .map((p) => p.id)
          .join(""),
      );
    }
  assert.equal(paths.size, 6);
});
test("balancing spreads keepers and respects skill levels", () => {
  const roster = players
    .slice(0, 16)
    .map((p, i) => ({
      ...p,
      skill: i < 4 ? 5 : 1,
      position: i < 4 ? "Keeper" : "",
    }));
  const result = draw(roster, { ...defaults, mode: "Teams", balanced: true }, randomInt);
  for (const t of result.teams) {
    assert.equal(t.players.filter((p) => p.position === "Keeper").length, 1);
    assert.equal(
      t.players.reduce((n, p) => p.skill + n, 0),
      8,
    );
  }
});
test("substitutes are first come, first served: overflow in list order", () => {
  const roster = players.slice(0, 41),
    config = { ...defaults, mode: "Both", count: 4, size: 8, bench: true },
    r = draw([...roster, { id: "away", name: "Test", out: true }], config, randomInt);
  assert.deepEqual(r.teams.map((t) => t.players.length), [8, 8, 8, 8]);
  assert.deepEqual(
    r.teams.flatMap((t) => t.players).map((p) => p.id).sort((a, b) => a - b),
    roster.slice(0, 32).map((p) => p.id),
  );
  assert.deepEqual(r.bench.map((p) => p.id), roster.slice(32).map((p) => p.id));
  // A locked player beyond the starting places fails loudly, never silently benched.
  assert.throws(() =>
    draw(
      roster.map((p, i) => (i === 40 ? { ...p, lock: 1 } : p)),
      config,
      randomInt,
    ),
  );
});
test("protected players stay off the bench and impossible locks fail", () => {
  const roster = players
    .slice(0, 9)
    .map((p, i) => ({ ...p, lock: i === 0 ? 2 : 0 }));
  const config = {
    ...defaults,
    count: 2,
    mode: "Both",
    size: 4,
    bench: true,
    rules: [{ a: "1", b: "2", together: true }],
  };
  assert.ok(
    !["0", "1", "2"].includes(draw(roster, config, randomInt).bench[0].id),
  );
  assert.throws(() =>
    draw(
      roster.map((p) => ({ ...p, lock: 1 })),
      config,
      randomInt,
    ),
  );
});

test("balanced placement backtracks when two players need the same opponent", () => {
  const roster = players.slice(0, 6).map((p, i) => ({
    ...p,
    skill: 5 - Math.min(i, 4),
    position: i < 2 ? "Keeper" : "Forward",
  }));
  const { teams } = draw(roster, {
    ...defaults,
    mode: "Teams",
    count: 2,
    balanced: true,
    rules: ["0", "1"].map((a) => ({ a, b: "2", together: false })),
  }, (n) => n - 1);
  assert.deepEqual(teams.map((team) => team.players.map((p) => p.id)), [
    ["0", "1", "3"],
    ["2", "4", "5"],
  ]);
});
