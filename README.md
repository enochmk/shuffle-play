# ShufflePlay

Split a roster into teams, send the team sheet to your group and keep score. Built for Android and iOS with React Native, Expo SDK 58 and TypeScript. No account or network needed for a draw.

Offline-first team generator for Android and iOS — draw squads, share team sheets, and run fixtures and tournaments, with no account or network needed.

by [Enoch Klufio](https://github.com/enochmk) ([@enochmk](https://github.com/enochmk)) · Current release: [v1.0.0](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.0) — see [Releases](https://github.com/enochmk/shuffle-play/releases) for downloads.

<p>
<img width="31%" src="docs/screenshots/results.png" alt="Four teams of eight">
<img width="31%" src="docs/screenshots/share.png" alt="Team sheet preview">
<img width="31%" src="docs/screenshots/dark.png" alt="Settings in dark mode">
</p>

The [1.0.2 alpha 1 Android APK](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.2-alpha.1) is available for testing. Check the installed version under **Settings → About**.

## Your first draw

Tap **Help** in the top-right corner of Home for a quick walkthrough.

1. Enter or paste names on **Home**, one per line. Row numbers beside the input count nonempty lines and stay separate from player names. Blank lines and extra spaces are trimmed. Toggle **Remove numbering** to hide or restore list numbers while editing. **Groups** appends saved members, skipping IDs already present. Use **Reset** to clear the list after confirmation. Tap **Next** with at least one name to preview the roster. Return to Home to add more players.
2. Open **Modes** beside **Search players** to see availability and set the number of teams and players per team. **Bench** is on by default. The first available players start (green) and extras become substitutes (red). **Distribute** spreads extras evenly and can exceed the target size. Back on the roster, search, edit, remove or mark players absent. The earliest substitute fills an open spot. **Clear roster** keeps saved groups and history.
3. Use **Shuffle starters** or **Shuffle teams** beside **Clear roster** in the fixed roster footer. Only the starting players are drawn; every team card shows its full list. Tap a team card to edit its name and colour or swap players between starting teams, use the pencil in the header to rename the draw, and **Shuffle again** to redraw. Manual edits can override the draw rules. A new draw's title carries the match date automatically — the default becomes e.g. **Wednesday Match day - 30/12** (today when no date is set), and a custom event name gains ` - 30/12`; renaming the draw replaces it. The Match Day footer keeps **Clear roster**, **Shuffle again**, and **Next** together. Clearing requires confirmation.
4. Tap **Next** to distribute substitutes evenly across teams. With nine substitutes and four teams, a randomly chosen team gets three and the others get two each. Tap **Shuffle** or shake to reassign only substitutes. **Undo** restores the previous assignments. Tap **Accept** to see starters in green and substitutes in red under each team. With no substitutes, **Next** goes straight to the final result. Older saved draws keep their shared bench. Use **Fixtures** and **Share teams** in the final footer. **Done** saves the roster in Groups and the result in History, even with automatic saving off, then returns to Home for a fresh draw. Opening a past draw and tapping **Done** preserves an unrelated Home roster. **Share teams** defaults to **Football Pitch** and remembers your last template. **Share PNG** and **Save PNG** stay visible as you customize the sheet. Keep fixtures open while timing. Background alerts depend on device permissions.

**Groups** keeps full membership between games. Expand a group preview to see everyone. **History** stores independent draws, including edits and scores. **Settings** controls appearance, feedback, defaults, exports and JSON backup. Restoring replaces local records after confirmation.

Confirmations and notices follow the app theme. In **Share teams**, use **Add kick-off time** to enter a 24-hour time and preview it before saving. Device permissions, file selection, sharing and printing use system controls.

## Reshuffling

Shake your phone on the starting-teams screen or tap **Shuffle again** to redraw only the starters; on the substitute screen it reassigns only substitutes. Shake is disabled on the final result and in History. Tap **Previous shuffle** to return to the exact earlier teams, edits and scores. Android Back also steps through these draws. Once there are no earlier shuffles, Back returns to the screen you opened the draw from. Unfinished draws resume from Home after a restart without entering History; with automatic saving off, up to 50 unsaved previous draws remain in memory until you leave the roster or close the app.

Shake detection starts enabled on Android and iOS. Turn it off under **Settings → Draw preferences**. It pauses when a player is selected, during the reveal, while a sheet is open or when results lose focus. Rebuild an existing custom native client to include expo-sensors.

**Partial reshuffle** tap **Partial reshuffle** beside **Teams** on Matchday, tick two or more teams and confirm: only those teams' players are redistributed, into their original capacities (uneven sizes included); every other team, its players, order and captain stay exactly as they were. Options cover including substitutes, keeping captains in place and respecting individual player locks (advanced mode). A summary shows how many players moved and **View changes** lists each move; **Undo**/**Previous shuffle** restore the exact earlier draw. The lock icon on a team card excludes it from partial reshuffles, **Shuffle again** and shake — with every team locked those actions explain that at least two teams must be unlocked. Manually swapping into or out of a locked team asks for confirmation first. New draws carry stable team IDs; older saved draws are migrated by position so existing player locks keep their meaning.

**Quick Mode** (on by default for new installs, toggle at the top of Modes or under **Settings → Draw preferences**) keeps the path above deliberately simple: manual entry, bulk paste, saved groups, manual team count and size, substitutes, reshuffle with previous-shuffle restore, and sharing all work as before, but draws are standard random only — balancing, captains, locks, together/apart rules, profiles and matchday confirmation are not applied, and quick draws never contribute to Fair Play history. Switching it off reveals the advanced controls with previously saved settings intact. The choice is remembered across restarts; existing installs keep their current mode until changed.

## Draw rules

The default uses Fisher–Yates with random 32-bit values and rejection sampling. Identical names have independent IDs. Under **Modes → Balancing, captains and rules**, set skill from 1 to 5, position, a one-based team lock, or a relationship between two players. Zero unlocks a player. With Bench extras, a locked or paired player beyond the starting places fails loudly instead of being silently benched — move them earlier in the list or remove the lock or rule. The optional balancing heuristic favours teams with lower combined skill per slot and fewer matching positions. It does not guarantee optimal skill parity. A bounded search reports conflicts or search exhaustion.

Round robin awards 3 points for a win, 1 for a draw and 0 for a loss. Goal difference and goals scored break ties. Knockout requires a decisive score including penalties. A team without an opponent advances.

## Development

Use Node 24 or newer and npm. From a clean checkout run the following.

```sh
npm ci
npm start
```

Open in compatible Expo Go or use a native development build. Run the browser preview with `npm run web`. Native storage uses SQLite. The preview uses localStorage. Neither is encrypted by ShufflePlay. Use sample data for screenshots.

```sh
npm test
npm run typecheck
npm run lint
npm run smoke
```

The smoke test needs Google Chrome and the running web preview on port 8081. Override the address with APP_URL and optionally set SHOTS to an existing screenshot directory.

Run `npx expo export --platform android --platform ios` to check production JS bundles. EAS preview and store profiles are in [eas.json](eas.json). Signing and submission are separate release steps.

## Author

**Enoch Klufio** — [github.com/enochmk](https://github.com/enochmk) · enochmk94@gmail.com

Software developer based in Accra, Ghana, building mobile apps, web apps, USSD services and backend systems — practical software businesses and communities use every day. Creator of ShufflePlay, an offline-first Expo / React Native app (`com.enochmk.shuffler`); state stays on-device, with no account, backend, ads, or analytics.

[Product plan](PLAN.md) · [Release checklist and listing](docs/release.md) · [Privacy](docs/privacy.md) · [Releases](https://github.com/enochmk/shuffle-play/releases)
