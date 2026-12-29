import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "../src/draw.ts";

const numbered = "1. Enoch\n2. MK\n3. Andy\n4. Maxwell\n5. Seth\n6. Kagawa";
const clean = ["Enoch", "MK", "Andy", "Maxwell", "Seth", "Kagawa"];

test("remove numbering strips a numbered list", () =>
  assert.deepEqual(parse(numbered, true), clean));

test("mixed numbering formats are stripped", () =>
  assert.deepEqual(
    parse(
      "1. Enoch\n2) MK\n(3) Andy\n04. Maxwell\n5: Seth\n6- Kagawa\n• Jo",
      true,
    ),
    [...clean, "Jo"],
  ));

test("numbering is kept when the toggle is off", () =>
  assert.deepEqual(parse(numbered, false), [
    "1. Enoch",
    "2. MK",
    "3. Andy",
    "4. Maxwell",
    "5. Seth",
    "6. Kagawa",
  ]));

test("toggling is derived from the unchanged pasted text", () => {
  assert.deepEqual(parse(numbered, true), clean);
  assert.equal(parse(numbered, false)[0], "1. Enoch");
  assert.deepEqual(parse(numbered, true), clean);
});

test("unnumbered names pass through either way", () => {
  const names = "Enoch\nMK\nAndy";
  assert.deepEqual(parse(names, true), ["Enoch", "MK", "Andy"]);
  assert.deepEqual(parse(names, false), ["Enoch", "MK", "Andy"]);
});

test("numbers inside a name are preserved", () => {
  assert.deepEqual(parse("Player 7\n1. Player 8\n7 Player", true), [
    "Player 7",
    "Player 8",
    "7 Player",
  ]);
  assert.deepEqual(parse("Player 7", false), ["Player 7"]);
});

test("surrounding whitespace and empty lines are ignored", () =>
  assert.deepEqual(parse("  01.   Enoch  \n\n   \n(2)\n2) MK\n", true), [
    "Enoch",
    "MK",
  ]));

test("inner whitespace is cleaned and multiple lines become multiple players", () =>
  assert.deepEqual(parse("  John   Smith \t\n\n\tMary\u200b Ann  ", false), [
    "John Smith",
    "Mary Ann",
  ]));
test("a single line stays a single player", () =>
  assert.deepEqual(parse("  John   Smith  ", false), ["John Smith"]));

test("parse without the flag keeps the previous stripping behaviour", () =>
  assert.deepEqual(parse("1. Sam\n  2) Alex \n• Jo\n\nAmy, Yaw"), [
    "Sam",
    "Alex",
    "Jo",
    "Amy",
    "Yaw",
  ]));
