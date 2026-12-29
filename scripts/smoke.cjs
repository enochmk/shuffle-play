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
    const snap = async (name) => {
      if (process.env.SHOTS) {
        await page.waitForTimeout(700);
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + ".png",
        });
      }
    };
    await page.goto(process.env.APP_URL || "http://localhost:8081");
    await wait("Paste list");
    assert.equal(await page.getByText("Load 32 players").count(), 0);
    await snap("home");
    // Paste on Home lands on the roster preview.
    await tap("Paste list");
    await page
      .getByPlaceholder("One name per line")
      .fill("1. A\n2. B\n3. C\n4. D");
    await tap("Append");
    await wait("Starting players");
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
    // Single entry also lands on the roster preview.
    await page.getByPlaceholder("Enter player names").fill("Player 1");
    await page.getByRole("button", { name: "Add player", exact: true }).click();
    await wait("Starting players");
    // Add the rest through the roster add-players popup.
    await page.getByRole("button", { name: "Add players", exact: true }).click();
    await page
      .getByPlaceholder("Enter player names — one per line")
      .fill(Array.from({ length: 31 }, (_, i) => "Player " + (i + 2)).join("\n"));
    await wait("31 players detected");
    await snap("add-players");
    await page.getByRole("button", { name: "Add players", exact: true }).last().click();
    await page.getByText(/32 players · 4 teams/).first().waitFor();
    await page.getByText("Groups", { exact: true }).last().click();
    await tap("Save roster · 32");
    await tap("Save group");
    await wait("Load 32 players");
    console.log("Roster and group saved");
    await tap("Show 26 more");
    await tap("Show fewer");
    await tap("Load 32 players");
    // Home Shuffle teams opens the roster preview (no generation yet).
    await page.getByRole("button", { name: "Shuffle teams", exact: true }).last().click();
    await wait("Starting players");
    await page.getByRole("button", { name: "Modes", exact: true }).last().click();
    await page.getByRole("button", { name: "Both", exact: true }).last().click();
    await page.getByText("Players per team", { exact: true }).last().waitFor();
    await snap("modes");
    await page.getByRole("button", { name: "Back", exact: true }).last().click();
    await page.getByText(/32 players · 4 teams/).first().waitFor();
    await page.getByRole("button", { name: "Modes" }).first().click();
    await page.getByText("Players per team", { exact: true }).last().waitFor();
    await page.getByRole("button", { name: "Teams", exact: true }).last().click();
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
    await page.getByRole("button", { name: "Both", exact: true }).last().click();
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
