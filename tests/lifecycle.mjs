import test from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import {
  defaults,
  allocation,
  drawStarters,
  shuffleSubstitutes,
  reorderByIds,
  validateFinal,
  finalizeSession,
  isFinalized,
} from "../src/draw.ts";

const roster = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: String(i + 1), name: "P" + (i + 1) }));
const both = { ...defaults, mode: "Both", count: 4, size: 8, bench: true };

test("allocation table: bench mode", () => {
  const cases = [
    [32, 32, 0],
    [33, 32, 1],
    [35, 32, 3],
    [40, 32, 8],
  ];
  for (const [n, starters, subs] of cases) {
    const a = allocation(roster(n), both);
    assert.equal(a.plan.error, "");
    assert.equal(a.starters.length, starters, n + " starters");
    assert.equal(a.substitutes.length, subs, n + " subs");
    // First come, first served: substitutes are the tail in roster order.
    assert.deepEqual(
      a.substitutes.map((p) => p.id),
      roster(n).slice(starters).map((p) => p.id),
    );
  }
  assert.ok(allocation(roster(28), both).plan.error);
  assert.ok(allocation([], both).plan.error);
});

test("allocation table: distribute spreads evenly", () => {
  const dist = { ...defaults, mode: "Teams", bench: false };
  assert.deepEqual(allocation(roster(30), { ...dist, count: 4 }).plan.sizes, [8, 8, 7, 7]);
  const r = drawStarters(roster(35), { ...dist, count: 4 }, randomInt);
  assert.deepEqual(r.teams.map((t) => t.players.length), [9, 9, 9, 8]);
  assert.equal(r.bench.length, 0);
  const small = drawStarters(roster(17), { ...dist, count: 2 }, randomInt);
  assert.deepEqual(small.teams.map((t) => t.players.length), [9, 8]);
  const tiny = drawStarters(roster(2), { ...dist, count: 2 }, randomInt);
  assert.deepEqual(tiny.teams.map((t) => t.players.length), [1, 1]);
});

test("extras are substitutes by default", () => {
  assert.equal(defaults.bench, true);
  const a = allocation(roster(35), { ...defaults, mode: "Both", size: 8 });
  assert.equal(a.substitutes.length, 3);
});

test("absent players are excluded first and the earliest sub is promoted", () => {
  const players = roster(35).map((p, i) => (i === 4 ? { ...p, out: true } : p));
  const a = allocation(players, both);
  assert.equal(a.absent.length, 1);
  assert.equal(a.starters.length, 32);
  assert.ok(a.starters.some((p) => p.id === "33"));
  assert.deepEqual(a.substitutes.map((p) => p.id), ["34", "35"]);
});

test("starter generation leaves substitutes in roster order", () => {
  const r = drawStarters(roster(35), both, randomInt);
  assert.deepEqual(r.teams.map((t) => t.players.length), [8, 8, 8, 8]);
  assert.deepEqual(r.bench.map((p) => p.id), ["33", "34", "35"]);
  assert.deepEqual(
    r.teams.flatMap((t) => t.players).map((p) => p.id).sort((x, y) => x - y),
    roster(32).map((p) => p.id),
  );
});

test("shuffling substitutes 100 times never changes starting teams", () => {
  const r = drawStarters(roster(40), both, randomInt);
  const teamsBefore = JSON.stringify(r.teams);
  let bench = r.bench;
  for (let i = 0; i < 100; i++) bench = shuffleSubstitutes(bench, randomInt);
  assert.equal(JSON.stringify(r.teams), teamsBefore);
  assert.deepEqual(
    bench.map((p) => p.id).sort((x, y) => x - y),
    roster(40).slice(32).map((p) => p.id),
  );
  // Single substitute: order is stable, no shuffle needed.
  assert.deepEqual(shuffleSubstitutes(roster(1), randomInt).map((p) => p.id), ["1"]);
  // Restore previous order by ID.
  const prev = bench.map((p) => p.id);
  const shuffled = shuffleSubstitutes(bench, randomInt);
  assert.deepEqual(reorderByIds(shuffled, prev).map((p) => p.id), prev);
});

test("duplicate names stay distinct by id through allocation and shuffle", () => {
  const players = Array.from({ length: 35 }, (_, i) => ({ id: "id" + i, name: "Alex" }));
  const a = allocation(players, both);
  const all = [...a.starters, ...a.substitutes];
  assert.equal(new Set(all.map((p) => p.id)).size, 35);
  assert.equal(shuffleSubstitutes(a.substitutes, randomInt).length, 3);
});

test("finalization validation: conservation, duplicates, absent, captains", () => {
  const r = drawStarters(roster(35), both, randomInt);
  assert.equal(validateFinal(r), "");
  const dup = {
    teams: r.teams,
    bench: [...r.bench, r.teams[0].players[0]],
  };
  assert.match(validateFinal(dup), /more than once/);
  const absent = {
    teams: r.teams.map((t, i) => (i === 0 ? { ...t, players: [{ ...t.players[0], out: true }, ...t.players.slice(1)] } : t)),
    bench: r.bench,
  };
  assert.match(validateFinal(absent), /absent/);
  assert.throws(() => finalizeSession({ ...r, id: "x", bench: dup.bench }));
  const fin = finalizeSession({
    id: "x",
    title: "Matchday",
    date: 1,
    config: both,
    bench: shuffleSubstitutes(r.bench, randomInt),
    teams: r.teams,
  });
  assert.equal(fin.stage, "finalized");
  assert.ok(isFinalized(fin));
  // Legacy sessions without a stage count as finalized history.
  assert.ok(isFinalized({ id: "old", teams: r.teams, bench: r.bench }));
  assert.ok(!isFinalized({ ...fin, stage: "starters" }));
});
