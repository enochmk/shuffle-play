# Release checklist

## Android alpha 1.0.3-alpha.1

[GitHub prerelease](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.3-alpha.1) · [Signed APK](https://github.com/enochmk/shuffle-play/releases/download/v1.0.3-alpha.1/ShufflePlay-1.0.3-alpha.1.apk)

- Package `com.enochmk.shuffler` · version code `4` · commit `c0b79e1`
- APK SHA-256 `ee0f2f453f5c0ef701b897151382f710cf354a91d0315dfce26fe9873abb4e44`
- Rebuild of 1.0.2-alpha.1 with no app-code changes. Repeat the navigation check below for this build; physical-device and iOS checks remain open.

## Android alpha 1.0.2-alpha.1

[GitHub prerelease](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.2-alpha.1) · [Signed APK](https://github.com/enochmk/shuffle-play/releases/download/v1.0.2-alpha.1/ShufflePlay-1.0.2-alpha.1.apk) · [Screen guide](project-overview.md)

- Package `com.enochmk.shuffler` · version code `3` · commit `320f03c`
- APK SHA-256 `8c907ee32f14d3899504e38261bcd3101be2b3f8f50b321718c46d0d38b7c9d2`
- The signed APK installed over 1.0.1 on the Android emulator. The 33-player check reached Results after Accept, returned to the roster with Back and returned Home with Done after a second draw. Physical-device and iOS checks remain open.

### Repeat the navigation check

Set four teams of eight with Bench enabled. Enter 33 players and choose **Shuffle starters → Next**. Shuffle substitutes, undo, go back to starters, then press **Next → Accept**. Check that the confirmed teams appear. Use Back, repeat the draw and choose Done. Reopen the saved result in History. Repeat with 32 players and expect Next to skip substitute review.

<p>
  <a href="screenshots/substitutes.png"><img width="31%" src="screenshots/substitutes.png" alt="Substitute assignments and Undo"></a>
  <a href="screenshots/confirmed.png"><img width="31%" src="screenshots/confirmed.png" alt="Confirmed draw with a substitute"></a>
  <a href="screenshots/history.png"><img width="31%" src="screenshots/history.png" alt="Saved draws in History"></a>
</p>

## Listing draft

**ShufflePlay**

Random teams and match fixtures

Paste the squad list, set your team sizes and draw in seconds. Keep regular groups, mark attendance and send a clean team sheet to your chat. Draw captains, spread goalkeepers across sides or keep friends together. Run a league or knockout, time each match and track the winner. Works offline without an account.

Category candidate — Sports. Keywords — football, teams, random, groups, fixtures, match timer, tournament.

[Icon](../assets/icon.png) · [Mobile web screenshots](project-overview.md) · [Privacy](privacy.md)

## Before store submission

- Verify availability of the app name and com.enochmk.shuffler identifiers in the developer accounts.
- Run unit, type, lint and browser smoke checks. Test cold launch in airplane mode on physical Android and iOS devices.
- Check 32 into four, substitutes, a large roster, long names, increased text size, reduced motion, light and dark mode, duplicate labels and low storage.
- Check share destinations, gallery permissions denied and allowed, exported image completeness, timer notification permission and backup round trip. Reinstall only on a disposable test device.
- Review platform privacy declarations and support details. The example screenshots are mobile web captures with sample names. Replace with final device captures in the sizes requested by each store.
- Configure the Expo project, build credentials and store records. Use EAS build profile preview for testers and production for signed store binaries. Verify signing, version numbers, permission manifests and release-mode behaviour before submission.
