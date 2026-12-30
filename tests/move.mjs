import test from "node:test";
import assert from "node:assert/strict";
import { applyMoveToTeams } from "../src/resultsModel.ts";

const p = (id) => ({ id, name: "P" + id });
const team = (ids, captain) => ({
  name: "T",
  color: "#000000",
  players: ids.map(p),
  ...(captain ? { captain } : {}),
});

test("moving a player appends them and keeps both captains", () => {
  const [a, b] = [team(["0", "1"], "0"), team(["2"], "2")];
  const next = applyMoveToTeams([a, b], 1, a.players[1]);
  assert.deepEqual(next.map((t) => t.players.map((x) => x.id)), [["0"], ["2", "1"]]);
  assert.equal(next[0].captain, "0");
  assert.equal(next[1].captain, "2");
});

test("swapping replaces in place by identity, not name", () => {
  const dup = { id: "9", name: "P0" };
  const a = { ...team(["0", "1"], "0"), players: [p("0"), dup] };
  const b = team(["2"], "2");
  const next = applyMoveToTeams([a, b], 1, a.players[0], b.players[0]);
  assert.deepEqual(next.map((t) => t.players.map((x) => x.id)), [["2", "9"], ["0"]]);
});

test("a departing captain is replaced by the first remaining player", () => {
  const a = team(["0", "1", "2"], "0");
  const next = applyMoveToTeams([a, team(["3"], "3")], 1, a.players[0]);
  assert.equal(next[0].captain, "1");
  assert.equal(next[1].captain, "3");
});
