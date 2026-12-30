# ShufflePlay screen guide

[Android 1.0.4-alpha.3 · build 7](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.4-alpha.3) · [Download APK](https://github.com/enochmk/shuffle-play/releases/download/v1.0.4-alpha.3/ShufflePlay-1.0.4-alpha.3.apk) · [Getting started](../README.md)

These captures use fictional players in the mobile web preview. Select a screen to enlarge it. Native keyboards, permission prompts and sharing menus depend on your device.

## Enter a roster

Use **Help** for a walkthrough. Paste one name per line. Turn on **Remove numbering** for a numbered chat list. Row numbers help you count the players.

<p>
  <a href="screenshots/home.png"><img width="31%" src="screenshots/home.png" alt="Home with an empty player list"></a>
  <a href="screenshots/help.png"><img width="31%" src="screenshots/help.png" alt="Home help walkthrough"></a>
  <a href="screenshots/home-filled.png"><img width="31%" src="screenshots/home-filled.png" alt="Sample names with separate row numbers"></a>
</p>

## Check attendance and capacity

Tap a checkmark to sit someone out. Open **Modes** to set team count, size, extra players and team names. **Clear roster** asks for confirmation and keeps saved groups and history.

<p>
  <a href="screenshots/roster.png"><img width="31%" src="screenshots/roster.png" alt="Player roster and attendance controls"></a>
  <a href="screenshots/modes.png"><img width="31%" src="screenshots/modes.png" alt="Quick Mode with four teams of eight"></a>
  <a href="screenshots/clear-roster.png"><img width="31%" src="screenshots/clear-roster.png" alt="Clear roster confirmation"></a>
</p>

## Review the starters

Tap a team to see its players or change its name and colour. Use **Partial reshuffle** to redraw selected teams. [How team locks work](partial-reshuffle-plan.md).

<p>
  <a href="screenshots/starters.png"><img width="31%" src="screenshots/starters.png" alt="Starting teams before confirmation"></a>
  <a href="screenshots/team.png"><img width="31%" src="screenshots/team.png" alt="Individual team and player actions"></a>
  <a href="screenshots/partial.png"><img width="31%" src="screenshots/partial.png" alt="Partial reshuffle team selection"></a>
</p>

## Assign substitutes

With 33 players and four teams of eight, one player starts on the bench. **Shuffle** changes the substitute assignment and **Undo** reverses it. **Accept** confirms the draw. With 32 players, **Next** skips the substitute step.

<p>
  <a href="screenshots/substitutes.png"><img width="31%" src="screenshots/substitutes.png" alt="Substitute assignments and Undo"></a>
  <a href="screenshots/confirmed.png"><img width="31%" src="screenshots/confirmed.png" alt="Confirmed draw with a substitute"></a>
  <a href="screenshots/results.png"><img width="31%" src="screenshots/results.png" alt="Confirmed Saturday league teams"></a>
</p>

## Play and share

**Fixtures** supports round robin and knockout. Record scores or start the match timer. In **Share teams**, choose a template, add a kick-off time and preview the sheet before sharing. The third image is the [exported PNG](screenshots/sample-pitch.png).

<p>
  <a href="screenshots/fixtures.png"><img width="31%" src="screenshots/fixtures.png" alt="Fixtures and match controls"></a>
  <a href="screenshots/share.png"><img width="31%" src="screenshots/share.png" alt="Football Pitch export preview"></a>
  <a href="screenshots/sample-pitch.png"><img width="31%" src="screenshots/sample-pitch.png" alt="Exported Football Pitch team sheet"></a>
</p>

## Save and reuse

**Done** saves the group and draw. Add members from **Groups**, or use **History → Reuse roster** for a new draw. **Open draw** revisits the confirmed teams and scores. Use **Settings → Data → Back up** before replacing records. [Privacy details](privacy.md).

<p>
  <a href="screenshots/groups.png"><img width="31%" src="screenshots/groups.png" alt="Saved groups and member previews"></a>
  <a href="screenshots/history.png"><img width="31%" src="screenshots/history.png" alt="Saved draws in History"></a>
  <a href="screenshots/data.png"><img width="31%" src="screenshots/data.png" alt="Backup, restore and reset actions"></a>
</p>

## Set defaults

**Team defaults** lets you configure future draws. **Appearance** controls theme and accent. **Draw preferences** includes Quick Mode and shake detection.

<p>
  <a href="screenshots/settings.png"><img width="31%" src="screenshots/settings.png" alt="Settings categories"></a>
  <a href="screenshots/team-defaults.png"><img width="31%" src="screenshots/team-defaults.png" alt="Default team configuration"></a>
  <a href="screenshots/dark.png"><img width="31%" src="screenshots/dark.png" alt="Appearance settings in dark mode"></a>
</p>

## Refresh the gallery

Run the web preview with `npm run web`. In a second terminal, use the following command with Google Chrome installed.

```sh
SHOTS=docs/screenshots npm run smoke
```

The smoke test opens a fresh browser context, fills sample rosters, captures screens and saves an exported PNG. Set `APP_URL` to use a different preview server. For release images, serve the output of `npx expo export --platform web` locally and point `APP_URL` at that server. Check the images before committing. Dates and random assignments can vary.

## Technology

The app uses React Native, Expo and TypeScript. Expo Router handles navigation, Reanimated handles motion, and SQLite stores data on native devices. The web preview uses localStorage. Draws do not require an account or network connection.

## Creator

Enoch Klufio is a software developer based in Accra, Ghana. He builds mobile apps, web apps, USSD services and backend systems — practical software that businesses and communities use every day. His [GitHub profile](https://github.com/enochmk) describes his focus on scalable solutions.

<p>
  <a href="screenshots/about.png"><img width="31%" src="screenshots/about.png" alt="About the creator"></a>
</p>

## Contact

- [WhatsApp](https://wa.me/233500025938) · +233500025938
- [X](https://x.com/enochmk) · @enochmk
- [Snapchat](https://www.snapchat.com/add/enochmk) · enochmk
- [GitHub](https://github.com/enochmk) · enochmk

## Development

See the [README](../README.md) for setup, testing and release information.
