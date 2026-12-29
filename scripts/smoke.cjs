const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function smoke() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 402, height: 874 },
      deviceScaleFactor: 2,
    });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => {
      errors.push("Unexpected browser dialog: " + d.type() + ": " + d.message());
      return d.dismiss();
    });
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
    await snap("help");
    await close();
    await page.getByText("How to use ShufflePlay").waitFor({ state: "detached" });
    // The roster must be reachable even before the team setup fits.
    const field = page.getByPlaceholder("Enter player names");
    const names = [
      "Ama", "Kofi", "Abena", "Kwame", "Esi", "Ato", "Nana", "Adwoa",
      "Kweku", "Yaw", "Akosua", "Kojo", "Efua", "Kwaku", "Aba", "Kwesi",
      "Efe", "Kobby", "Sena", "Yaa", "Elorm", "Afia", "Fiifi", "Dede",
      "Nii", "Amina", "Akua", "Ekow", "Ayo", "Edem", "Afi", "Kafui", "Selasi",
    ];
    const rowNumber = (n) => page.getByText(String(n), { exact: true });
    await field.fill("Long player name ".repeat(5) + "\nJo");
    const first = await rowNumber(1).boundingBox();
    const second = await rowNumber(2).boundingBox();
    const inputBox = await field.boundingBox();
    assert.ok(first.x + first.width < inputBox.x);
    assert.ok(second.y - first.y > first.height);
    await tap("Reset");
    await wait("Clear entered names?");
    await tap("Cancel");
    assert.ok((await field.inputValue()).endsWith("Jo"));
    await tap("Reset");
    await tap("Clear names");
    assert.equal(await field.inputValue(), "");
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
    const members = page.getByPlaceholder("Player names", { exact: true });
    await members.fill("Pat\nPat");
    await tap("Save group");
    await wait("Keep duplicate names?");
    await tap("Cancel");
    assert.equal(await members.inputValue(), "Pat\nPat");
    await tap("Save group");
    await wait("Keep duplicate names?");
    await tap("Keep both");
    await wait("Pat · Pat");
    await tap("Add 2 players");
    await field.waitFor();
    await page.waitForFunction(() => document.querySelector("textarea")?.value.endsWith("Pat\nPat"));
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex\nPat\nPat");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Starting players");
    await page.getByLabel("Back to home").click();
    await wait("Add players");
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex\nPat\nPat");
    // Home duplicate confirmation: Cancel keeps the typed lines, Keep both
    // saves the duplicate Js as separate players and opens the roster.
    await field.fill("1. Sam\n2. Alex\nPat\nPat\nJo\nJo");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Keep duplicate names as separate players?");
    await tap("Cancel");
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex\nPat\nPat\nJo\nJo");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Keep duplicate names as separate players?");
    await tap("Keep both");
    await wait("Starting players");
    await page.getByLabel("Back to home").click();
    await wait("Add players");
    assert.equal(await field.inputValue(), "1. Sam\n2. Alex\nPat\nPat\nJo\nJo");
    await page
      .getByPlaceholder("Enter player names")
      .fill(names.slice(0, 32).map((name, i) => `${i + 1}. ${name}`).join("\n"));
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
    // A remainder exercises the separate substitutes route. Back should
    // pop exactly one draw, and Done should also remove the roster.
    const press = (name) =>
      page.getByRole("button", { name, exact: true }).last().click();
    await field.fill(names.join("\n"));
    await press("Next");
    for (const exit of ["Back", "Done"]) {
      await press("Shuffle starters");
      await page.waitForURL("**/starters");
      await press("Next");
      if (exit === "Back") {
        await press("Shuffle substitutes");
        await snap("substitutes");
        await press("Undo substitute shuffle");
        await press("Back to starting teams");
        await page.waitForURL("**/starters");
        await press("Next");
      }
      await press("Accept substitutes");
      await page.waitForURL("**/results");
      await wait("✓ Teams confirmed");
      if (exit === "Back") await snap("confirmed");
      await press(exit);
      if (exit === "Back") {
        await page.waitForURL("**/roster");
        await wait("Starting players");
      }
    }
    await page.waitForURL((url) => url.pathname === "/");
    await wait("Who’s playing?");
    assert.equal(await field.inputValue(), "");
    console.log("Substitutes, Back and Done passed");
    // Enter 32 names directly on Home and continue with Next.
    await page
      .getByPlaceholder("Enter player names")
      .fill(names.slice(0, 32).join("\n"));
    await snap("home-filled");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await wait("Starting players");
    await page.getByText(/32 players · 4 teams/).first().waitFor();
    await page.getByText("Groups", { exact: true }).last().click();
    await tap("Save roster · 32");
    await tap("Save group");
    await wait("Add 32 players");
    console.log("Roster and group saved");
    await snap("groups");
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
    // Default title gained the picked date automatically.
    await page.getByText(/Match day - \d{2}\/\d{2}$/).first().waitFor();
    await page.getByText(/32 players · 4 teams · 0 subs/).first().waitFor();
    await page.getByRole("button", { name: "Next", exact: true }).last().waitFor();
    await sameRow("Clear roster", "Shuffle again", "Next");
    assert.equal(await page.getByText("New draw", { exact: true }).count(), 0);
    await page.getByRole("button", { name: "Clear roster", exact: true }).last().click();
    await wait("Clear roster?");
    await tap("Cancel");
    await page.getByText("Clear roster?").waitFor({ state: "detached" });
    await snap("starters");
    if (process.env.SHOTS) {
      await press("Partial reshuffle");
      await press("Select all");
      await snap("partial");
      await close();
    }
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
        await snap("team");
      }
      await page.getByRole("button", { name: /^1\s/ }).first().click();
      await tap("Back to all teams");
    }
    await wait("Undo");
    // No substitutes in this draw: accepting finalizes straight to results.
    await page.getByRole("button", { name: "Next", exact: true }).last().click();
    await wait("✓ Teams confirmed");
    assert.equal(await page.getByText("Shuffle again").count(), 0);
    assert.equal(await page.getByText("Accept starting teams").count(), 0);
    await sameRow("Fixtures", "Share teams", "Done");
    await snap("results");
    await tap("Fixtures");
    await snap("fixtures");
    await tap("Record score");
    await wait("Round 1 · Final 0–0");
    await close();
    console.log("Edit, accept, read-only final and score passed");
    await tap("Share teams");
    await wait("Save PNG");
    assert.ok(await page.getByRole("radio", { name: "Football Pitch" }).isChecked());
    await sameRow("Share PNG", "Save PNG");
    await sameRow("Export PDF", "Copy text", "Share text");
    await snap("share");
    await tap("Add kick-off time");
    await wait("Kick-off time");
    await page.getByLabel("Kick-off hour", { exact: true }).fill("25");
    assert.ok(await page.getByRole("button", { name: "Set time" }).isDisabled());
    await page.getByLabel("Kick-off hour", { exact: true }).fill("16");
    await page.getByLabel("Kick-off minute", { exact: true }).fill("30");
    await tap("Set time");
    await wait("Kick-off · 4:30PM");
    const file = page.waitForEvent("download");
    await tap("Save PNG");
    const png = await file;
    assert.equal(png.suggestedFilename(), "teams.png");
    if (process.env.SHOTS) await png.saveAs(process.env.SHOTS + "/sample-pitch.png");
    await wait("Saved 1 page to your downloads.");
    await tap("Got it");
    await close();
    await page.getByRole("button", { name: "Done", exact: true }).last().click();
    await page.waitForURL((url) => url.pathname === "/");
    await wait("Who’s playing?");
    assert.equal(await field.inputValue(), "");
    await page.reload();
    await wait("Who’s playing?");
    await page.getByText("Groups", { exact: true }).last().click();
    await wait("Add 32 players");
    assert.equal(await page.getByText("Add 32 players", { exact: true }).count(), 1);
    await tap("History");
    await snap("history");
    await tap("Open draw");
    await wait("✓ Teams confirmed");
    assert.equal(await page.getByText("Clear roster").count(), 0);
    await tap("Settings");
    await snap("settings");
    if (process.env.SHOTS) {
      await tap("Data");
      await snap("data");
      await press("Back");
    }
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
