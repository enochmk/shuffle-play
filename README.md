# Shuffler

Split a roster into teams, send the team sheet to your group and keep score. Built for Android and iOS with React Native, Expo SDK 58 and TypeScript. No account or network needed for a draw.

<p>
<img width="31%" src="docs/screenshots/home.png" alt="Add players or try a practice draw">
<img width="31%" src="docs/screenshots/results.png" alt="Four teams of eight">
<img width="31%" src="docs/screenshots/share.png" alt="Team sheet preview">
</p>

## Your first draw

1. Choose **Paste list** and paste names from a chat, or tap **Load 32 players**. Tap a name on the roster to mark that person absent.
2. Open **Setup**. Choose **Teams** to fix the team count, **Size** to calculate how many teams fit, or **Both** to set both numbers. Choose **Bench** to reserve extras. **Distribute** spreads them as evenly as possible and can exceed a target size.
3. Tap **Shuffle teams**. Select two players to swap, or select one and choose **Move here**. Manual edits can override the draw rules.
4. Use **Share** for a PNG or plain text. Use **Fixtures** for matches, scores and a countdown. Keep fixtures open while timing. Background alerts depend on device permissions.

**Groups** keeps full membership between games. **History** stores independent draws, including edits and scores. **Settings** controls appearance, feedback, defaults, exports and JSON backup. Restoring replaces local records after confirmation.

## Reshuffling

Shake your phone on the results screen or tap **Shuffle again**. Tap **Previous shuffle** to return to the exact earlier teams, edits and scores. Android Back also steps through these draws. **Roster** goes straight to attendance. Saved draws retain their links across restarts. With automatic saving off, up to 50 unsaved previous draws remain in memory until you leave the roster or close the app.

Shake detection starts enabled on Android and iOS. Turn it off under **Settings → Draw preferences**. It pauses when a player is selected, during the reveal, while a sheet is open or when results lose focus. Rebuild an existing custom native client to include expo-sensors.

## Draw rules

The default uses Fisher–Yates with random 32-bit values and rejection sampling. Identical names have independent IDs. Under **Setup → Balancing, captains and rules**, set skill from 1 to 5, position, a one-based team lock, or a relationship between two players. Zero unlocks a player. Locked and paired players are protected from the bench. The optional balancing heuristic favours teams with lower combined skill per slot and fewer matching positions. It does not guarantee optimal skill parity. A bounded search reports conflicts or search exhaustion.

Round robin awards 3 points for a win, 1 for a draw and 0 for a loss. Goal difference and goals scored break ties. Knockout requires a decisive score including penalties. A team without an opponent advances.

## Development

Use Node 24 or newer and npm. From a clean checkout run the following.

```sh
npm ci
npm start
```

Open in compatible Expo Go or use a native development build. Run the browser preview with `npm run web`. Native storage uses SQLite. The preview uses localStorage. Neither is encrypted by Shuffler. Use sample data for screenshots.

```sh
npm test
npm run typecheck
npm run lint
npm run smoke
```

The smoke test needs Google Chrome and the running web preview on port 8081. Override the address with APP_URL and optionally set SHOTS to an existing screenshot directory.

Run `npx expo export --platform android --platform ios` to check production JS bundles. EAS preview and store profiles are in [eas.json](eas.json). Signing and submission are separate release steps.

[Product plan](PLAN.md) · [Release checklist and listing](docs/release.md) · [Privacy](docs/privacy.md)
