import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../src/draw.ts";
import {
  partialReshuffle,
  reshuffleUnlocked,
  summarizeReshuffle,
  teamIds,
} from "../src/partial.ts";

// Deterministic seeded randomness (mulberry32) for reproducible draws.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const pickFrom = (seed) => {
  const r = rng(seed);
  return (n) => Math.floor(r() * n);
};

let seq = 0;
function player(extra = {}) {
  const id = "p" + seq++;
  return { id, name: "Alex " + id, ...extra }; // duplicate names, unique ids
}
function session(sizes, { bench = 0, config = {}, captains = false } = {}) {
  const teams = sizes.map((size, i) => {
    const players = Array.from({ length: size }, () => player());
    return {
      id: "team-" + (i + 1),
      name: "Team " + (i + 1),
      color: "#123456",
      players,
      ...(captains ? { captain: players[0].id } : {}),
    };
  });
  return {
    id: "s1",
    title: "Matchday",
    date: 1,
    config: { ...defaults, ...config },
    teams,
    bench: Array.from({ length: bench }, () => player()),
  };
}
const idsOf = (t) => t.players.map((p) => p.id);
const allIds = (s) =>
  [...s.teams.flatMap(idsOf), ...s.bench.map((p) => p.id)].sort();

test("standard partial reshuffle redistributes only selected teams", () => {
  const s = session([8, 8, 8, 8]);
  const before = JSON.stringify(s);
  const out = partialReshuffle(s, ["team-1", "team-2"], {}, pickFrom(7));
  assert.deepEqual(out.teams.map((t) => t.players.length), [8, 8, 8, 8]);
  assert.deepEqual(out.teams[2], s.teams[2]);
  assert.deepEqual(out.teams[3], s.teams[3]);
  assert.deepEqual(allIds(out), allIds(s));
  assert.deepEqual(
    [...idsOf(out.teams[0]), ...idsOf(out.teams[1])].sort(),
    [...idsOf(s.teams[0]), ...idsOf(s.teams[1])].sort(),
  );
  assert.notEqual(JSON.stringify(s), before === JSON.stringify(s) ? "" : "");
  assert.equal(JSON.stringify(s), before); // input untouched
  const moved = summarizeReshuffle(s, out);
  assert.equal(moved.teamsReshuffled, 2);
  assert.equal(moved.teamsUnchanged, 2);
  assert.ok(moved.playersMoved > 0);
  assert.ok(moved.moved.every((m) => ["Team 1", "Team 2"].includes(m.from)));
});

test("multiple and non-contiguous teams, uneven capacities preserved", () => {
  const s = session([5, 5, 5, 5, 5, 5, 5, 5]);
  const out = partialReshuffle(
    s,
    ["team-2", "team-4", "team-6", "team-8"],
    {},
    pickFrom(3),
  );
  for (const i of [0, 2, 4, 6]) assert.deepEqual(out.teams[i], s.teams[i]);
  assert.deepEqual(allIds(out), allIds(s));

  const uneven = session([9, 9, 8, 8]);
  const out2 = partialReshuffle(uneven, ["team-1", "team-3"], {}, pickFrom(9));
  assert.deepEqual(out2.teams.map((t) => t.players.length), [9, 9, 8, 8]);
  assert.deepEqual(
    [...idsOf(out2.teams[0]), ...idsOf(out2.teams[2])].sort(),
    [...idsOf(uneven.teams[0]), ...idsOf(uneven.teams[2])].sort(),
  );
});

test("team locks: locked teams cannot be selected and reshuffleUnlocked skips them", () => {
  const s = session([8, 8, 8, 8]);
  s.lockedTeams = ["team-3"];
  assert.throws(
    () => partialReshuffle(s, ["team-1", "team-3"], {}, pickFrom(1)),
    /locked/,
  );
  const out = reshuffleUnlocked(s, {}, pickFrom(2));
  assert.deepEqual(out.teams[2], s.teams[2]);
  assert.deepEqual(out.lockedTeams, ["team-3"]);
  assert.equal(out.reshuffle.type, "unlocked");

  const all = session([4, 4]);
  all.lockedTeams = teamIds(all);
  assert.throws(
    () => reshuffleUnlocked(all, {}, pickFrom(1)),
    /All teams are locked\. Unlock at least two teams to reshuffle\./,
  );
  const one = session([4, 4]);
  one.lockedTeams = ["team-2"];
  assert.throws(() => reshuffleUnlocked(one, {}, pickFrom(1)), /Only one team/);
});

test("player locks stay put, including non-contiguous team numbers", () => {
  const s = session([4, 4, 4, 4]);
  const lockedPlayer = s.teams[7 - 4].players[0]; // team 4 below
  s.teams[3].players[1].lock = 4;
  const keeper = s.teams[3].players[1].id;
  void lockedPlayer;
  const out = partialReshuffle(s, ["team-2", "team-4"], {}, pickFrom(5));
  assert.ok(idsOf(out.teams[3]).includes(keeper));
  assert.equal(out.teams[3].players.length, 4);

  const allLocked = session([2, 2]);
  allLocked.teams.forEach((t) =>
    t.players.forEach((p, i) => (p.lock = allLocked.teams.indexOf(t) + 1)),
  );
  void allLocked;
  const s2 = session([2, 2]);
  s2.teams.forEach((t, ti) => t.players.forEach((p) => (p.lock = ti + 1)));
  assert.throws(
    () => partialReshuffle(s2, ["team-1", "team-2"], {}, pickFrom(1)),
    /No alternative/,
  );
});

test("protected captains stay; dropping preservation reassigns per config", () => {
  const s = session([4, 4, 4], {
    captains: true,
    config: { captains: true, mode: "Both", count: 3, size: 4 },
  });
  const cap1 = s.teams[0].captain,
    cap3 = s.teams[2].captain;
  const kept = partialReshuffle(
    s,
    ["team-1", "team-2"],
    { preserveCaptains: true },
    pickFrom(4),
  );
  assert.ok(idsOf(kept.teams[0]).includes(cap1));
  assert.equal(kept.teams[0].captain, cap1);
  assert.equal(kept.teams[2].captain, cap3);

  const redrawn = partialReshuffle(
    s,
    ["team-1", "team-2"],
    { preserveCaptains: false },
    pickFrom(4),
  );
  assert.ok(redrawn.teams[0].players.some((p) => p.id === redrawn.teams[0].captain));
  assert.equal(redrawn.teams[2].captain, cap3);
});

test("substitutes: untouched by default, exchangeable when included", () => {
  const s = session([8, 8, 8, 8], { bench: 3 });
  const out = partialReshuffle(s, ["team-1", "team-2"], {}, pickFrom(6));
  assert.deepEqual(out.bench, s.bench);

  const withSubs = partialReshuffle(
    s,
    ["team-1", "team-2"],
    { includeSubstitutes: true },
    pickFrom(6),
  );
  assert.deepEqual(withSubs.teams.map((t) => t.players.length), [8, 8, 8, 8]);
  assert.equal(withSubs.bench.length, 3);
  assert.deepEqual(allIds(withSubs), allIds(s));
  assert.deepEqual(withSubs.teams[2], s.teams[2]);
  assert.deepEqual(withSubs.teams[3], s.teams[3]);

  const one = partialReshuffle(
    s,
    ["team-1"],
    { includeSubstitutes: true },
    pickFrom(6),
  );
  assert.equal(one.teams[0].players.length, 8);
  assert.equal(one.bench.length, 3);
  assert.throws(
    () => partialReshuffle(s, ["team-1"], {}, pickFrom(6)),
    /at least two teams/,
  );
  assert.throws(() => partialReshuffle(s, [], {}, pickFrom(6)));
});

test("together/apart rules are honoured within the reshuffled scope", () => {
  const s = session([4, 4, 4]);
  const [a, b, c] = [
    s.teams[0].players[0].id,
    s.teams[0].players[1].id,
    s.teams[1].players[0].id,
  ];
  s.config = {
    ...s.config,
    rules: [
      { a, b, together: true },
      { a, b: c, together: false },
    ],
  };
  const out = partialReshuffle(s, ["team-1", "team-2"], {}, pickFrom(11));
  const loc = new Map();
  out.teams.forEach((t, i) => t.players.forEach((p) => loc.set(p.id, i)));
  assert.equal(loc.get(a), loc.get(b));
  assert.notEqual(loc.get(a), loc.get(c));
  assert.deepEqual(out.teams[2], s.teams[2]);

  s.config = {
    ...s.config,
    rules: [
      { a, b, together: true },
      { a, b, together: false },
    ],
  };
  assert.throws(
    () => partialReshuffle(s, ["team-1", "team-2"], {}, pickFrom(11)),
    /cannot satisfy/,
  );
});

test("selection validation, unknown and locked ids", () => {
  const s = session([4, 4]);
  assert.throws(() => partialReshuffle(s, ["nope", "team-2"], {}, pickFrom(1)), /Unknown/);
  const locked = session([4, 4]);
  locked.lockedTeams = ["team-1"];
  assert.throws(
    () => partialReshuffle(locked, ["team-1", "team-2"], {}, pickFrom(1)),
    /locked/,
  );
});

test("legacy teams without ids get stable positional ids", () => {
  const s = session([4, 4, 4]);
  s.teams.forEach((t) => delete t.id);
  const out = partialReshuffle(s, ["legacy-0", "legacy-2"], {}, pickFrom(8));
  assert.deepEqual(teamIds(out), ["legacy-0", "legacy-1", "legacy-2"]);
  assert.deepEqual(idsOf(out.teams[1]), idsOf(s.teams[1]));
  assert.equal(out.teams[1].name, s.teams[1].name);
});

test("large roster stays conserved under repeated partial reshuffles", () => {
  const s = session(Array(25).fill(8), { bench: 0 }); // 200 players
  let cur = s;
  for (let seed = 1; seed <= 25; seed++) {
    const ids = teamIds(cur);
    const sel = [ids[seed % 25], ids[(seed + 7) % 25], ids[(seed + 13) % 25]];
    cur = partialReshuffle(cur, [...new Set(sel)], {}, pickFrom(seed));
    assert.deepEqual(allIds(cur), allIds(s));
    assert.equal(new Set(allIds(cur)).size, 200);
  }
});

test("unchanged reshuffle is never returned when an alternative exists", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = session([3, 3]);
    const out = partialReshuffle(s, ["team-1", "team-2"], {}, pickFrom(seed));
    const summary = summarizeReshuffle(s, out);
    assert.ok(summary.playersMoved > 0, `seed ${seed}`);
  }
});
