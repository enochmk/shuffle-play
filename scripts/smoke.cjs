const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function smoke() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 3,
    });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    const tap = (name) => page.getByText(name, { exact: true }).first().click();
    const close = () =>
      page.getByRole("button", { name: "Close", exact: true }).last().click();
    const wait = (name) =>
      page.getByText(name, { exact: true }).first().waitFor();
    const sameRow = async (...names) => {
      const boxes = await Promise.all(names.map((name) =>
        page.getByRole("button", { name, exact: true }).last().boundingBox(),
      ));
      for (const box of boxes) {
        assert.ok(box && box.x >= 0 && box.x + box.width <= page.viewportSize().width + 1);
        assert.ok(Math.abs(box.y - boxes[0].y) < 1);
      }
    };
    const snap = async (name) => {
      if (process.env.SHOTS) {
        await page.waitForTimeout(700);
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + ".png",
        });
      }
    };
    await page.goto(process.env.APP_URL || "http://localhost:8081");
    await wait("Who’s playing?");
    assert.equal(await page.getByText("Add 32 players").count(), 0);
    await snap("home");
    await page.getByRole("button", { name: "Help" }).click();
    await wait("How to use ShufflePlay");
    await wait("Shuffle and share");
    await close();
    await page.getByText("How to use ShufflePlay").waitFor({ state: "detached" });
    // The roster must be reachable even before the team setup fits.
    const field = page.getByPlaceholder("Enter player names");
    const rowNumber = (n) => page.getByText(String(n), { exact: true });
    await field.fill("Long player name ".repeat(5) + "\nJo");
    const first = await rowNumber(1).boundingBox();
    const second = await rowNumber(2).boundingBox();
    const inputBox = await field.boundingBox();
    assert.ok(first.x + first.width < inputBox.x);
    assert.ok(second.y - first.y > first.height);
    await field.fill("  1. Sam  \n  \n2. Alex  ");
    await page.getByLabel("Remove numbering").click();
    assert.equal(await field.inputValue(), "Sam\nAlex");
    assert.equal(await rowNumber(2).count(), 1);
    assert.equal(await rowNumber(3).count(), 0);
    await page.getByLabel("Remove numbering").click();
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex");
    await page.getByRole("button", { name: "Groups", exact: true }).click();
    await tap("New group");
    await page.getByPlaceholder("Group name").fill("Executive");
    await page.getByPlaceholder("Player names", { exact: true }).fill("Pat\nJo");
    await tap("Save group");
    await tap("Add 2 players");
    await field.waitFor();
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex\nPat\nJo");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Starting players");
    await page.getByLabel("Back to home").click();
    await wait("Add players");
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex\nPat\nJo");
    await page
      .getByPlaceholder("Enter player names")
      .fill(Array.from({ length: 32 }, (_, i) => `${i + 1}. Player ${i + 1}`).join("\n"));
    await page.getByLabel("Remove numbering").click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Starting players");
    await sameRow("Clear roster", "Shuffle teams");
    await snap("roster");
    await tap("Clear roster");
    await wait("Clear roster?");
    await snap("clear-roster");
    await tap("Cancel");
    await page.getByText("Clear roster?").waitFor({ state: "detached" });
    await wait("Starting players");
    await page
      .getByRole("button", { name: "Clear roster", exact: true })
      .last()
      .click();
    await wait("Clear roster?");
    await page
      .getByRole("button", { name: "Clear roster", exact: true })
      .last()
      .click();
    await page.waitForURL((url) => url.pathname === "/");
    await wait("Who’s playing?");
    // Enter 32 names directly on Home and continue with Next.
    await page
      .getByPlaceholder("Enter player names")
      .fill(Array.from({ length: 32 }, (_, i) => "Player " + (i + 1)).join("\n"));
    await snap("home-filled");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Starting players");
    await page.getByText(/32 players · 4 teams/).first().waitFor();
    await page.getByText("Groups", { exact: true }).last().click();
    await tap("Save roster · 32");
    await tap("Save group");
    await wait("Add 32 players");
    console.log("Roster and group saved");
    await tap("Show 26 more");
    await tap("Show fewer");
    await tap("Add 32 players");
    // Home Next (roster already valid) opens the roster preview.
    await page.getByRole("button", { name: "Next", exact: true }).last().click();
    await wait("Starting players");
    await page.getByRole("button", { name: "Modes", exact: true }).last().click();
    await page.getByText("Players per team", { exact: true }).last().waitFor();
    await snap("modes");
    await page.getByRole("button", { name: "Back", exact: true }).last().click();
    await page.getByText(/32 players · 4 teams/).first().waitFor();
    await page.getByRole("button", { name: "Modes" }).first().click();
    await page.getByText("Players per team", { exact: true }).last().waitFor();
    await page.waitForURL("**/modes");
    await page.goBack();
    await page.getByRole("button", { name: "Shuffle teams", exact: true }).last().waitFor();
    await page.getByRole("button", { name: "Modes", exact: true }).last().click();
    await page.getByLabel("Quick Mode").click();
    await page.getByText(/Match date/).click();
    await page.getByLabel("Next month").click();
    await page.getByLabel(/^\d{4}-\d\d-15$/).click();
    await tap("Done");
    // Generate starters only, review full team lists, then accept.
    await page.getByRole("button", { name: "Shuffle teams", exact: true }).last().click();
    await page.getByText(/Match ·/).first().waitFor();
    await page.getByText(/32 players · 4 teams · 0 subs/).first().waitFor();
    await wait("Accept starting teams");
    await sameRow("Clear roster", "Shuffle again", "Accept starting teams");
    assert.equal(await page.getByText("New draw", { exact: true }).count(), 0);
    await page.getByRole("button", { name: "Clear roster", exact: true }).last().click();
    await wait("Clear roster?");
    await tap("Cancel");
    await page.getByText("Clear roster?").waitFor({ state: "detached" });
    await snap("starters");
    await page.getByRole("button", { name: "Edit draw name" }).click();
    await page.getByPlaceholder("Draw name").fill("Saturday league");
    await tap("Rename draw");
    await wait("Saturday league");
    const teams = page.getByRole("button", { name: /^View / });
    for (const index of [0, 1]) {
      await teams.nth(index).click();
      if (index === 0) {
        await page.getByRole("button", { name: "Edit team" }).click();
        await page.getByPlaceholder("Team name").fill("East stars");
        await tap("Save team name and colour");
        await wait("East stars");
      }
      await page.getByRole("button", { name: /^1\s/ }).first().click();
      await tap("Back to all teams");
    }
    await wait("Undo");
    // No substitutes in this draw: accepting finalizes straight to results.
    await tap("Accept starting teams");
    await wait("✓ Teams confirmed");
    assert.equal(await page.getByText("Shuffle again").count(), 0);
    assert.equal(await page.getByText("Accept starting teams").count(), 0);
    await snap("results");
    await tap("Fixtures");
    await tap("Record score");
    await wait("Round 1 · Final 0–0");
    await close();
    console.log("Edit, accept, read-only final and score passed");
    await tap("Share teams");
    await wait("Save PNG");
    await sameRow("Share PNG", "Save PNG");
    await sameRow("Export PDF", "Copy text", "Share text");
    await snap("share");
    const file = page.waitForEvent("download");
    await tap("Save PNG");
    const png = await file;
    assert.equal(png.suggestedFilename(), "teams.png");
    await close();
    await page.reload();
    await wait("✓ Teams confirmed");
    await tap("History");
    await tap("Open draw");
    await wait("✓ Teams confirmed");
    assert.equal(await page.getByText("Clear roster").count(), 0);
    await tap("Settings");
    await tap("Team defaults");
    await wait("Number of teams");
    await page.getByText("Players per team", { exact: true }).last().waitFor();
    await snap("team-defaults");
    await page.getByRole("button", { name: "Back", exact: true }).last().click();
    await tap("Appearance");
    await tap("Dark");
    await snap("dark");
    await page.getByRole("button", { name: "Back", exact: true }).last().click();
    await tap("About");
    await wait("Enoch Klufio");
    await wait("+233500025938");
    await snap("about");
    assert.deepEqual(errors, []);
    console.log("PNG, restart, history and theme passed");
  } finally {
    await browser.close();
  }
}
smoke().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
