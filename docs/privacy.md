# ShufflePlay privacy

Applies to [1.0.2-alpha.1](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.2-alpha.1).

The standalone app stores player names, attendance, optional ratings and roles, groups, scores, draws and preferences on your device. ShufflePlay has no account, advertising SDK, analytics service or developer backend. Your operating system may include app data in device backups.

When shake detection is enabled, the starting teams and substitutes screens use the accelerometer to detect a reshuffle gesture. Detection stops on the confirmed result. Disable it under **Settings → Draw preferences**. The app does not save or transmit those readings.

Pasting names uses your device clipboard. **Copy text** writes the team sheet to it. Photo access is used to save team sheets. Notifications can alert you when a timer expires. Sharing and exported plain-text backups may send personal information to destinations you choose. Only share with intended recipients.

Remove individual groups or history entries, or choose Settings → Data → Reset ShufflePlay to erase the app’s saved records. Delete exported files, photos and external backups separately. The native app uses SQLite and the browser preview uses localStorage. ShufflePlay does not encrypt either store.

## Backups and deletion

Use **Settings → Data → Back up** to save a JSON copy. Anyone with the file can read its contents. **Restore** replaces local records after confirmation. **Clear history** removes saved draws.

<p>
  <a href="screenshots/settings.png"><img width="31%" src="screenshots/settings.png" alt="Settings categories"></a>
  <a href="screenshots/data.png"><img width="31%" src="screenshots/data.png" alt="Backup, restore and reset actions"></a>
</p>

For support, open a [GitHub issue](https://github.com/enochmk/shuffle-play/issues). Issues are public. Please leave out player names and personal information.
