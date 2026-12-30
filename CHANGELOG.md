# Changelog

All notable changes to ShufflePlay are documented here, following
[Keep a Changelog](https://keepachangelog.com/) and
[Semantic Versioning](https://semver.org/).

## [1.0.4-alpha.2] — 2026-12-30

Android ARM64 build 6 supports scrolling without dismissing the keyboard and keeps the cursor above the keyboard when adding names to a long roster or editing forms. Footer actions move with the keyboard.

## [1.0.3-alpha.1] — 2026-12-29

Android alpha rebuild, version code 4. No app-code changes since
1.0.2-alpha.1; repackaged for tester sideloading, signed with the local
alpha key.

## [1.0.2-alpha.1] — 2026-12-29

[Android testing release](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.2-alpha.1), version code 3. [View the screen guide](docs/project-overview.md) or [download the APK](https://github.com/enochmk/shuffle-play/releases/download/v1.0.2-alpha.1/ShufflePlay-1.0.2-alpha.1.apk).

<p>
  <a href="docs/screenshots/substitutes.png"><img width="31%" src="docs/screenshots/substitutes.png" alt="Substitute assignments and Undo"></a>
  <a href="docs/screenshots/results.png"><img width="31%" src="docs/screenshots/results.png" alt="Confirmed Saturday league teams"></a>
  <a href="docs/screenshots/share.png"><img width="31%" src="docs/screenshots/share.png" alt="Football Pitch export preview"></a>
</p>

- Simplified navigation between starters, substitutes and results. Back reuses
  the previous screen and Done returns to Home after saving.
- Shortened substitute shuffle feedback and kept the assignments visible on entry.
- Improved header spacing, keyboard dismissal, dark screen backgrounds and
  reduced-motion support. Settings → About now shows the installed version.
- Added browser coverage for reviewing starters, undoing a substitute shuffle,
  accepting teams and leaving results.

## [1.0.0-alpha.1] — 2026-12-29

First alpha APK (`shuffleplay-alpha-1.0.0.apk`) for tester sideloading,
signed with a dedicated local alpha key. Not for store submission.

### Added

- **Quick Mode** toggle on the Shuffle screen (also in Settings): simplified
  standard-random draws with manual entry, bulk paste, saved groups,
  substitutes, reshuffle/previous-shuffle and sharing; advanced rules,
  balancing and captains are hidden and not applied. On by default for new
  installs; existing installs keep their previous mode. Remembered across
  restarts.
- **Partial reshuffle**: redistribute only selected teams into their original
  capacities (uneven sizes preserved), with optional substitute inclusion,
  captain preservation and player-lock respect. Post-reshuffle summary lists
  moved players; Undo/Previous shuffle restore the exact earlier draw.
- **Team locking**: lock/unlock individual teams (or all) to exclude them
  from partial reshuffles, Shuffle again and shake-to-reshuffle. Manual swaps
  involving a locked team ask for confirmation first.
- **Remove numbering** toggle in the paste-list sheet.
- Stable team IDs on new draws; older saved draws migrate by position so
  existing player locks keep their meaning.

### Changed

- Match dates and kick-off times now display in one consistent format
  (e.g. “Wed, 27th May 2026 7:30PM”) across results, history, calendar and
  exported team sheets.

## [1.0.0]

### Added

- Premium share and export studio with team-sheet templates, sizes and
  font scaling.
- Core experience: roster entry and bulk paste, saved groups, manual team
  count/size configuration, random draws with locks and together/apart
  rules, skill/position balancing, captains, substitutes, shake to
  reshuffle with previous-shuffle restoration, fixtures and scoring,
  history, themes, and offline backup/restore.
