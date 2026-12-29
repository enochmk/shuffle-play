import test from "node:test";
import assert from "node:assert/strict";
import { cleanEntries, editEntries, entries } from "../src/draw.ts";

test("cleaning a paste keeps numbering available after adding another line", () => {
  const rows = editEntries([], "  1. Sam  \n \n2)   Jo  ", true);
  assert.deepEqual(
    rows.map((r) => r.text),
    ["Sam", "Jo"],
  );
  const edited = editEntries(rows, "Sam\nJo\nPat", true);
  assert.deepEqual(
    cleanEntries(edited, false).map((r) => r.text),
    ["1. Sam", "2) Jo", "Pat"],
  );
});

test("inserting a line keeps same-name players and their attendance distinct", () => {
  const rows = entries([
    { id: "a", name: "Sam" },
    { id: "b", name: "Sam", out: true },
  ]);
  const edited = editEntries(rows, "Sam\nPat\nSam", false);
  assert.deepEqual(
    edited.map((r) => r.player?.id),
    ["a", undefined, "b"],
  );
  assert.equal(edited[2].player.out, true);
});
