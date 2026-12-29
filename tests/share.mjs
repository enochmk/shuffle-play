import test from "node:test";
import assert from "node:assert/strict";
import {
  APP_LINKS,
  competitionBlocks,
  formatMatchDate,
  formatMatchDateTime,
  formatMatchTime,
  datedMatchTitle,
  formatText,
  isDarkHex,
  ordinal,
  layout,
  paginate,
  playerLine,
  sizes,
  telegramLink,
  templateByName,
  templates,
  whatsAppAppLink,
  whatsAppTextLink,
  xLink,
} from "../src/shareCore.ts";

const teams = (count, per, make = (t, p) => `Player ${t + 1}-${p + 1}`) =>
  Array.from({ length: count }, (_, t) => ({
    name: `Team ${t + 1}`,
    color: "#d64550",
    lines: Array.from({ length: per }, (_, p) => make(t, p)),
  }));

const allLines = (pages) => pages.flatMap((p) => p.blocks.flatMap((b) => b.lines));

test("eight templates, legacy names mapped", () => {
  assert.equal(templates.length, 8);
  assert.equal(new Set(templates).size, 8);
  assert.equal(templateByName("Pitch"), "Football Pitch");
  assert.equal(templateByName("Dark"), "Dark Mode");
  assert.equal(templateByName("Neon"), "Neon");
  assert.equal(templateByName("whatever"), "Football Pitch");
  assert.equal(templateByName(undefined), "Football Pitch");
  assert.equal(templateByName("Classic"), "Classic");
});

test("export sizes are exact", () => {
  assert.deepEqual(
    sizes.map((s) => [s.id, s.w, s.h]),
    [
      ["Square", 1080, 1080],
      ["Portrait", 1080, 1350],
      ["Story", 1080, 1920],
      ["Landscape", 1920, 1080],
      ["Adaptive", 1080, 0],
    ],
  );
});

test("no player is lost or duplicated at any size (2x5, 4x8, 8x11)", () => {
  for (const [count, per] of [
    [2, 5],
    [4, 8],
    [8, 11],
  ])
    for (const size of sizes) {
      const blocks = teams(count, per);
      const { pages } = layout(blocks, size.id, 1, "Grid");
      assert.deepEqual(allLines(pages).sort(), blocks.flatMap((b) => b.lines).sort(), `${count}x${per} ${size.id}`);
      for (const p of pages) {
        assert.equal(p.width, size.w);
        if (size.id !== "Adaptive") assert.equal(p.height, size.h);
        if (size.id === "Adaptive") assert.ok(p.height <= 4096 && size.w > 0);
      }
    }
});

test("100+ players and a single oversized team paginate without loss", () => {
  const many = teams(10, 12);
  const a = layout(many, "Adaptive", 1, "Grid");
  assert.deepEqual(allLines(a.pages).sort(), many.flatMap((b) => b.lines).sort());
  assert.ok(a.pages.length >= 1);

  const huge = teams(1, 105);
  const pages = paginate(huge, 1080, 1080, 28, "List");
  assert.ok(pages.length > 1);
  assert.deepEqual(allLines(pages), huge[0].lines);
  assert.ok(pages.flatMap((p) => p.blocks).some((b) => b.continued));
});

test("long and duplicate names survive verbatim", () => {
  const blocks = [
    { name: "Team A Very Long Name Indeed", color: "#000000", lines: ["Alex", "Alex", "Alexandrina Featherstonehaugh the Third"] },
    { name: "Team B", color: "#111111", lines: ["Alex", "Alex"] },
  ];
  const { pages } = layout(blocks, "Square", 1.3, "List");
  assert.deepEqual(allLines(pages).sort(), blocks.flatMap((b) => b.lines).sort());
  assert.equal(allLines(pages).filter((l) => l === "Alex").length, 4);
});

test("larger font scale never loses lines", () => {
  const blocks = teams(8, 11);
  for (const scale of [0.85, 1, 1.15, 1.3]) {
    const { pages, font } = layout(blocks, "Square", scale, "Grid");
    assert.deepEqual(allLines(pages).sort(), blocks.flatMap((b) => b.lines).sort());
    assert.ok(font >= 14);
  }
});

test("WhatsApp text format: bold headers, numbering and captain toggles, footer", () => {
  const blocks = [{ name: "Reds", color: "#f00", lines: [playerLine("Sam", 1, { numbering: true, captain: true }), playerLine("Jo", 2, { numbering: true, captain: false })] }];
  const text = formatText(blocks, { title: "Friday Game", meta: ["29 Dec 2026", "Kick-off 15:00", "Main Pitch"], footer: "Made with ShufflePlay" });
  assert.equal(text, "Friday Game\n29 Dec 2026\nKick-off 15:00\nMain Pitch\n\n*Reds*\n1. Sam (C)\n2. Jo\n\nMade with ShufflePlay");
  assert.equal(playerLine("Sam", 1, { numbering: false, captain: false }), "Sam");
});

test("competition blocks: fixtures, results, standings, winners", () => {
  const comp = {
    names: ["Reds", "Blues"],
    games: [
      { a: 0, b: 1, round: 1, score: [2, 1] },
      { a: 1, b: 0, round: 2, score: undefined },
    ],
    table: [
      { i: 0, played: 1, gd: 1, points: 3 },
      { i: 1, played: 1, gd: -1, points: 0 },
    ],
    winner: 0,
  };
  assert.deepEqual(competitionBlocks("Fixtures", comp)[0].lines, ["R1: Reds vs Blues", "R2: Blues vs Reds"]);
  assert.deepEqual(competitionBlocks("Results", comp)[0].lines, ["R1: Reds 2–1 Blues"]);
  assert.match(competitionBlocks("Standings", comp)[0].lines[0], /^1\. Reds · P1 · GD\+1 · 3 pts$/);
  assert.match(competitionBlocks("Winners", comp)[0].lines[0], /Reds/);
  const undecided = competitionBlocks("Winners", { ...comp, winner: undefined, games: [] });
  assert.deepEqual(undecided[0].lines, ["Not decided yet."]);
  const joint = competitionBlocks("Winners", { ...comp, winner: undefined, jointWinners: ["Reds", "Blues"] });
  assert.deepEqual(joint[0].lines, ["Joint first: Reds, Blues"]);
});

test("social deep links are encoded", () => {
  assert.equal(whatsAppTextLink("a b&c"), "https://api.whatsapp.com/send?text=a%20b%26c");
  assert.ok(whatsAppAppLink("a b").startsWith("whatsapp://send?text="));
  assert.ok(telegramLink("hi there").includes("text=hi%20there"));
  assert.ok(xLink("hi").startsWith("https://twitter.com/intent/tweet?text="));
  assert.equal(APP_LINKS.instagram, "instagram://app");
  assert.equal(APP_LINKS.snapchat, "snapchat://");
});

test("match date/time display format", () => {
  assert.equal(formatMatchDate("2026-05-27"), "Wed, 27th May 2026");
  assert.equal(formatMatchDateTime("2026-05-27", "19:30"), "Wed, 27th May 2026 7:30PM");
  assert.equal(formatMatchDateTime("2029-05-27", "19:30"), "Sun, 27th May 2029 7:30PM");
  assert.equal(formatMatchDateTime("", "19:30"), "7:30PM");
  assert.equal(formatMatchDateTime("2026-05-27", ""), "Wed, 27th May 2026");
  assert.equal(formatMatchTime("00:00"), "12:00AM");
  assert.equal(formatMatchTime("12:00"), "12:00PM");
  assert.equal(formatMatchTime("13:05"), "1:05PM");
  assert.equal(formatMatchTime("9:05"), "9:05AM");
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(ordinal), [
    "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "31st",
  ]);
});

test("new draws get a dated title by default", () => {
  assert.equal(datedMatchTitle("Matchday", "2026-12-27"), "Sunday Match day - 27/12");
  assert.equal(datedMatchTitle("Matchday", "2026-12-30"), "Wednesday Match day - 30/12");
  assert.equal(datedMatchTitle("", "2026-12-30"), "Wednesday Match day - 30/12");
  assert.equal(datedMatchTitle("Saturday league", "2026-12-30"), "Saturday league - 30/12");
  assert.equal(
    datedMatchTitle("Wednesday Match day - 30/12", "2026-12-30"),
    "Wednesday Match day - 30/12",
  );
  // Legacy DD/MM/YYYY titles are already dated too.
  assert.equal(
    datedMatchTitle("Wednesday Match day - 30/12/2026", "2026-12-30"),
    "Wednesday Match day - 30/12/2026",
  );
  // No match date set: today is used.
  assert.equal(
    datedMatchTitle("Matchday", "", new Date(2026, 11, 30, 12)),
    "Wednesday Match day - 30/12",
  );
});

test("dark background detection", () => {
  assert.equal(isDarkHex("#073c31"), true);
  assert.equal(isDarkHex("#ffffff"), false);
  assert.equal(isDarkHex("#f1e6cf"), false);
  assert.equal(isDarkHex("not-a-color"), false);
});
