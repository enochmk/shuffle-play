import test from "node:test";
import assert from "node:assert/strict";
import { previousDraw, shakeDetector } from "../src/reshuffle.ts";
import { schema } from "../src/backup.ts";

test("back follows this draw's chain, including unsaved edits and scores", () => {
  const original = {
    id: "a",
    teams: [{ name: "Falcons" }],
    competition: { scores: { "1-0-1": [2, 1] } },
  };
  const second = { id: "b", previousId: "a", bench: [{ name: "Jo" }] };
  const third = { id: "c", previousId: "b" };
  const history = [third, { id: "other" }, original];
  assert.equal(previousDraw(third, history, [second]), second);
  assert.equal(previousDraw(second, history, []), original);
  assert.equal(previousDraw(original, history, []), undefined);
  assert.equal(previousDraw(third, history, []), undefined);
});
test("a sustained shake triggers once until the phone settles", () => {
  const detect = shakeDetector(0);
  const sample = (time, x) => detect({ x, y: 0, z: 1 }, time);
  assert.equal(sample(500, 0), false);
  assert.equal(sample(600, 2.8), false);
  assert.equal(sample(710, -2.6), true);
  for (let i = 8; i < 22; i++)
    assert.equal(sample(i * 100, i % 2 ? 3 : -3), false);
  sample(2700, 0);
  sample(2850, 3);
  assert.equal(sample(3000, -3), true);
});
test("isolated impacts, ordinary handling and same-direction peaks are ignored", () => {
  const detect = shakeDetector(0);
  for (const [time, x] of [
    [500, 0],
    [600, 0.4],
    [700, 2.8],
    [740, -3],
    [900, 2.6],
    [1600, -3],
  ])
    assert.equal(detect({ x, y: 0, z: 1 }, time), false);
});
test("old backups enable shaking by default and new ones preserve opt-out", () => {
  const shake = schema.shape.prefs.shape.shake;
  assert.equal(shake.parse(undefined), true);
  assert.equal(shake.parse(false), false);
});
