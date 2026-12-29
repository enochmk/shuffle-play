import test from "node:test";
import assert from "node:assert/strict";
import { finishDraw } from "../src/finish.ts";

const players = ["Sam", "Jo", "Sam"].map((name, i) => ({
  id: String(i),
  name,
}));
const draw = {
  id: "draw",
  title: "Saturday league",
  stage: "finalized",
  teams: [{ players: [players[1]] }, { players: [players[0]] }],
  bench: [players[2]],
  benchTeamOrder: [1, 0],
  competition: { format: "Round robin", scores: { match: [2, 1] } },
};
const data = {
  current: draw,
  history: [],
  groups: [],
  players,
  prefs: { auto: false, defaults: { count: 4 } },
  title: draw.title,
  matchDate: "2026-12-29",
  config: { count: 2 },
};

test("Done saves the ordered roster and full result with autosave off, then resets Home", () => {
  const next = finishDraw(data, draw, "group");
  assert.deepEqual(next.history, [draw]);
  assert.equal(next.groups[0].name, draw.title);
  assert.deepEqual(
    next.groups[0].players.map((p) => p.id),
    ["0", "1", "2"],
  );
  assert.equal(next.current, null);
  assert.deepEqual(next.players, []);
  assert.equal(next.matchDate, "");
  assert.deepEqual(next.config, data.prefs.defaults);
  assert.equal(data.players.length, 3);
  const again = finishDraw({ ...next, current: draw }, draw, "another");
  assert.deepEqual(again.groups, next.groups);
  assert.deepEqual(again.history, next.history);
});

test("Done on a past result leaves a different roster and settings intact", () => {
  const unrelated = [{ id: "other", name: "Sam" }];
  const next = finishDraw({ ...data, players: unrelated }, draw, "group");
  assert.deepEqual(next.players, unrelated);
  assert.deepEqual(next.config, data.config);
  assert.deepEqual(next.groups[0].players.map((p) => p.id).sort(), [
    "0",
    "1",
    "2",
  ]);
});
