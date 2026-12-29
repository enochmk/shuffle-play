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
    await tap("Paste list");
    await page
      .getByPlaceholder("One name per line")
      .fill("1. A\n2. B\n3. C\n4. D");
    await tap("Append");
    await wait("Players · 4");
    await tap("Clear");
    await page.getByPlaceholder("Enter player names").fill("Player 1");
    await page.getByRole("button", { name: "Add player", exact: true }).click();
    await wait("Players · 1");
    await tap("Paste list");
    await page.getByPlaceholder("One name per line").fill(
      Array.from({ length: 31 }, (_, i) => "Player " + (i + 2)).join("\n"),
    );
    await tap("Append");
    await wait("Players · 32");
    await snap("roster");
    await tap("Groups");
    await tap("Save roster · 32");
    await tap("Save group");
    await wait("Load 32 players");
    console.log("Roster and group saved");
    await tap("Show 26 more");
    await tap("Show fewer");
    await tap("Load 32 players");
    await tap("Modes");
    await tap("Both");
    await wait("Players per team");
    await snap("modes");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await wait("Shuffle teams");
    await page.getByRole("button", { name: "Modes" }).first().click();
    await wait("Players per team");
    await tap("Teams");
    await page.waitForURL("**/modes");
    await page.goBack();
    await wait("Shuffle teams");
    await tap("Modes");
    await page.getByLabel("Quick Mode").click();
    await page.getByText(/Match date/).click();
    await page.getByLabel("Next month").click();
    await page.getByLabel(/^\d{4}-\d\d-15$/).click();
    await tap("Done");
    await tap("Shuffle teams");
    await page.getByText(/Match ·/).first().waitFor();
    await wait("32 players · 4 teams · 0 subs");
    await snap("results");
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
    await tap("Fixtures");
    await tap("Record score");
    await wait("Round 1 · Final 0–0");
    await close();
    await tap("Undo");
    await tap("Fixtures");
    await wait("Round 1 · Final 0–0");
    await close();
    console.log("Swap, score and undo passed");
    await tap("Share");
    await wait("Save PNG");
    await snap("share");
    const file = page.waitForEvent("download");
    await tap("Save PNG");
    const png = await file;
    assert.equal(png.suggestedFilename(), "teams.png");
    await close();
    await page.reload();
    await wait("Shuffle again");
    await tap("History");
    await tap("Open draw");
    await wait("Fixtures");
    await tap("Settings");
    await tap("Team defaults");
    await tap("Both");
    await wait("Number of teams");
    await wait("Players per team");
    await snap("team-defaults");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await tap("Appearance");
    await tap("Dark");
    await snap("dark");
    await page.getByRole("button", { name: "Back", exact: true }).click();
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
