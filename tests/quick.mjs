import test from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { defaults, draw } from "../src/draw.ts";
import { quickConfig, quickRoster } from "../src/quick.ts";

const advanced = {
  ...defaults,
  mode: "Both",
  count: 4,
  size: 8,
  bench: true,
  naming: "Animals",
  balanced: true,
  captains: true,
  rules: [{ a: "0", b: "1", together: true }],
};

test("quick config keeps manual team setup, drops advanced constraints", () => {
  assert.deepEqual(quickConfig(advanced), {
    ...advanced,
    balanced: false,
    captains: false,
    rules: [],
  });
  // The stored advanced config is untouched.
  assert.equal(advanced.rules.length, 1);
  assert.equal(advanced.balanced, true);
});

test("quick roster clears locks without mutating the stored roster", () => {
  const roster = [{ id: "0", name: "Alex", lock: 2 }];
  assert.deepEqual(quickRoster(roster), [{ id: "0", name: "Alex", lock: 0 }]);
  assert.equal(roster[0].lock, 2);
});

test("quick draw ignores rules and locks that would fail an advanced draw", () => {
  const roster = Array.from({ length: 8 }, (_, i) => ({
    id: String(i),
    name: "Alex",
    lock: 1,
  }));
  const config = {
    ...defaults,
    count: 2,
    mode: "Both",
    size: 4,
    balanced: true,
    captains: true,
    rules: [
      { a: "0", b: "1", together: true },
      { a: "0", b: "1", together: false },
    ],
  };
  assert.throws(() => draw(roster, config, randomInt));
  const result = draw(
    quickRoster(roster),
    quickConfig(config),
    randomInt,
  );
  assert.deepEqual(
    result.teams.map((t) => t.players.length),
    [4, 4],
  );
  assert.ok(result.teams.every((t) => !t.captain));
  assert.deepEqual(
    result.teams.flatMap((t) => t.players.map((p) => p.id)).sort(),
    roster.map((p) => p.id).sort(),
  );
});

test("quick draw keeps substitute distribution for manual sizes", () => {
  const roster = Array.from({ length: 35 }, (_, i) => ({
    id: String(i),
    name: "Alex " + i,
  }));
  const result = draw(roster, quickConfig(advanced), randomInt);
  assert.deepEqual(
    result.teams.map((t) => t.players.length),
    [8, 8, 8, 8],
  );
  assert.equal(result.bench.length, 3);
  assert.equal(
    new Set(
      [...result.teams.flatMap((t) => t.players), ...result.bench].map(
        (p) => p.id,
      ),
    ).size,
    35,
  );
});
