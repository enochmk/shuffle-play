# ShufflePlay

Paste a roster, split it into teams and share the line-up. Run fixtures and keep scores offline on Android and iOS. No sign-in, ads or analytics.

**Android ARM64 testing build · 1.0.4-alpha.3 · build 7**

[Download the signed APK](https://github.com/enochmk/shuffle-play/releases/download/v1.0.4-alpha.3/ShufflePlay-1.0.4-alpha.3.apk) · [Release notes](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.4-alpha.3) · [Screen gallery](docs/project-overview.md)

<p>
  <a href="docs/screenshots/home-filled.png"><img width="31%" src="docs/screenshots/home-filled.png" alt="Sample names with separate row numbers"></a>
  <a href="docs/screenshots/results.png"><img width="31%" src="docs/screenshots/results.png" alt="Confirmed Saturday league teams"></a>
  <a href="docs/screenshots/share.png"><img width="31%" src="docs/screenshots/share.png" alt="Football Pitch export preview"></a>
</p>

These are mobile web previews with sample players. Select any image to see it at full size. Check your installed version under **Settings → About**.

## Install on Android

1. [Download ShufflePlay 1.0.4-alpha.3](https://github.com/enochmk/shuffle-play/releases/download/v1.0.4-alpha.3/ShufflePlay-1.0.4-alpha.3.apk) on your phone.
2. Open the downloaded APK. If Android asks, allow your browser or file manager to install unknown apps, then tap **Install**.
3. Open ShufflePlay. It works offline after installation.

This testing APK supports 64-bit ARM Android devices. The release does not include an iOS installer.

## Quick start for a match

For 22 players, paste the names on **Home**, one per line. Tap **Next**, check attendance and open **Modes** to set two teams of 11. Shuffle the teams, confirm them and tap **Share teams** to send the line-up to your group chat. Use **Fixtures** to keep scores and time matches.

## Run a draw

1. **Enter names on Home.** Paste one name per line or add a saved group. **Remove numbering** strips copied list numbers. The row numbers stay outside the names. The player count and **Next** stay at the bottom as you scroll. On mobile, drag to scroll while typing. Forms scroll to keep the cursor above the keyboard, including when adding another line to a long roster. Confirm duplicates to keep both players. Tap **Next** to review attendance.
2. **Set up the roster.** Mark absent players, search or edit names. **Modes** sets the team count and size. With four teams of eight and 33 players, **Bench** leaves one substitute. **Distribute** makes teams of 9, 8, 8 and 8. With Bench, the first available players start and the earliest substitute fills a vacancy.
3. **Shuffle and review.** Choose **Shuffle starters** when there are substitutes or **Shuffle teams** otherwise. Tap a team to edit its colour, rename it or swap players. The pencil edits the dated draw title. Manual changes can override draw rules.
4. **Confirm the teams.** Tap **Next**. If there are substitutes, review their assignments, use **Shuffle** or **Undo** if needed, then tap **Accept**. With no substitutes, Next opens the confirmed teams directly.
5. **Share or play.** Use **Share teams** for PNG, PDF or text. Football Pitch is the initial template. You can add kick-off time and the app remembers your template. **Fixtures** opens match scheduling, scores and the timer.
6. **Finish.** **Done** saves the roster in Groups and the result in History, even with automatic saving off. It returns to Home and clears the matching roster. Finishing a past draw leaves an unrelated roster intact.

<p>
  <a href="docs/screenshots/roster.png"><img width="31%" src="docs/screenshots/roster.png" alt="Player roster and attendance controls"></a>
  <a href="docs/screenshots/modes.png"><img width="31%" src="docs/screenshots/modes.png" alt="Quick Mode with four teams of eight"></a>
  <a href="docs/screenshots/substitutes.png"><img width="31%" src="docs/screenshots/substitutes.png" alt="Substitute assignments and Undo"></a>
</p>

## Change a draw

- **Shuffle again** or shake a supported phone to redraw starters. On the substitutes screen, shaking only changes substitute assignments. Disable shake under **Settings → Draw preferences**. Selection, reveal, open sheets and loss of focus pause shake detection.
- **Previous shuffle** restores an earlier draw, including edits and scores. Android Back steps through earlier shuffles before leaving the draw. Resume an unfinished draw from Home. With automatic saving off, up to 50 unsaved previous draws stay in memory until you leave the roster or close the app.
- **[Partial reshuffle](docs/partial-reshuffle-plan.md)** changes selected teams while preserving the others. Lock a team to exclude it from reshuffles. Manual edits to a locked team require confirmation.

## Rules and scoring

Quick Mode is on for new installations. Turn it off in **Modes** to access **Balancing, captains and rules**. Quick draws ignore advanced player constraints and do not contribute to Fair Play history.

Players have independent IDs, even with identical names. Random draws use Fisher–Yates with rejection sampling. In advanced mode, set skills from 1 to 5, positions, team locks or together/apart rules. Move locked or paired players into starting places before drawing. Conflicts and exhausted searches produce an error. Balancing favours lower skill per slot and fewer matching positions without guaranteeing optimal parity.

Round robin awards 3 points for a win, 1 for a draw and 0 for a loss. Goal difference breaks ties, then goals scored. Knockout requires a decisive result, including penalties if needed. A team without an opponent advances. Keep Fixtures open for the timer. Background alerts depend on notification permission.

## Keep your records

**Groups** stores reusable rosters. Editing a group leaves saved draws unchanged. In **History**, choose **Open draw** to revisit scores or **Reuse roster** to start again. **Settings → Data** provides JSON backup and restore. Restoring replaces local records after confirmation. [Privacy and storage](docs/privacy.md)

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

The smoke test needs Google Chrome and the running web preview on port 8081. Override the address with `APP_URL`. To regenerate the gallery, follow the [capture instructions](docs/project-overview.md#refresh-the-gallery).

Run `npx expo export --platform android --platform ios` to check production JS bundles. EAS preview and store profiles are in [eas.json](eas.json). Signing and submission are separate release steps.

## Author

**Enoch Klufio** — [github.com/enochmk](https://github.com/enochmk) · enochmk94@gmail.com

Software developer based in Accra, Ghana, building mobile apps, web apps, USSD services and backend systems — practical software businesses and communities use every day. Creator of ShufflePlay, an offline-first Expo / React Native app (`com.enochmk.shuffler`); state stays on-device, with no account, backend, ads, or analytics.

[Product plan](PLAN.md) · [Release checklist and listing](docs/release.md) · [Privacy](docs/privacy.md) · [Releases](https://github.com/enochmk/shuffle-play/releases)
