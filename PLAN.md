# ShufflePlay — mobile app plan

*Everyone plays. Let chance decide.*

Give a pitch-side organiser a fair way to paste 32 names, pick four teams of eight, draw and share in under 30 seconds. Support sports, classrooms, competitions and social groups. No login, network or server required. Preserve a quick default path even when advanced features are enabled.

## Experience

Open directly on Shuffle. Four bottom tabs lead to Shuffle, Groups, History and Settings. Keep configuration and draw reachable while scrolling. Use bold typography, generous touch targets, rounded surfaces, a shuffle icon with player dots, green accents and distinct labelled team colours. Support system, light and dark appearances. Base light colours are #F6F8F7, #FFFFFF, #087F56 and #101816. Dark equivalents are #0C1110, #161D1B, #34D399 and #F4F7F5.

### From roster to result

1. Enter names individually, load a group or previous session, try samples or paste a numbered WhatsApp list. Trim whitespace, bullets, numbering and empty lines. Preview and count before appending or replacing. Confirm duplicate names, distinguish people by ID, search, edit, remove, confirm clearing and toggle attendance.
2. Open team settings. Enter team count, team size or both using steppers. Show live required, available and remaining counts. For 32 players, either four teams or eight per team yields 4 × 8. Reject fewer than two players, empty teams and invalid counts. Offer adjustments when short.
3. Distribute as evenly as possible or draw a bench. With 30 players and four teams use 8/8/7/7. With 33 or 35 at 4 × 8 offer one or three substitutes. With 28 suggest 4 × 7. With 17 use 9/8. Account for everyone exactly once.
4. Validate, then run Fisher–Yates with unbiased random indices. Assign names by colours, letters, numbers, animals or custom edits. Offer a skippable one to two second reveal with haptics, respecting reduced motion.
5. Show totals, grid, list or individual teams and substitutes. Support rename, recolour, swap, bench moves, undo, save, share and reshuffle. Retain previous draws.
6. Preview and share a full PNG independent of viewport, save to gallery, copy or share WhatsApp-friendly text. Support classic, pitch, dark, minimal and individual designs. Include configurable event title, date and branding. Keep long lists legible.

### Repeat sessions

Save reusable groups, duplicate, rename, edit membership, delete and select attendees without losing absent members. Save dated session snapshots with title, configuration, counts, team names, colours, players and substitutes. Search, favourite, reopen, rename, share, reuse, reshuffle or delete. Editing a group never rewrites history. Restore unfinished drafts.

Settings cover theme, accent, default configuration and naming, animation, haptics, sound, automatic history, export preferences, backup, restore, clear history, reset, version, contact, privacy and credits.

## Engineering

Use Expo, React Native, TypeScript and Expo Router for Android and iOS. Separate routes from reusable components, feature screens, theme, persistence, export and pure draw logic. Proposed tools include Zustand, SQLite, Reanimated, Gesture Handler, Haptics, Crypto, View Shot, Sharing, Media Library, Clipboard, Lucide, Jest and Maestro. Choose equivalents where simpler. Model players by ID and name, groups with membership, sessions as immutable roster snapshots plus editable results and settings as preferences. Keep data local.

## Delivery sequence

| Phase | Deliverable | Initial estimate |
| --- | --- | --- |
| 1 | Foundation, branding, theme, navigation, controls, storage and test tooling | 1–2 days |
| 2 | Manual and bulk entry, validation, configuration, fair draw, substitutes, results and redraw | 2–3 days |
| 3 | Motion, feedback, custom teams, swaps, undo, drafts and empty states | 2–3 days |
| 4 | Groups, attendance, favourites, searchable history and reuse | 2–3 days |
| 5 | Image templates, previews, gallery, text and native sharing | 2–3 days |
| 6 | Preferences, backup, privacy, accessibility, device checks, production builds and store assets | 2–4 days |
| 7 | Captains, locks, skill and position balancing including keepers, together/apart rules, fixtures, timer with pause, resume and end alert, round robin and knockout scores, tables and winners | Separate estimate |

Initial estimate of 11–18 working days excludes advanced features and store review. Include phase 7 in this implementation. Keep random mode the default. Launch free without ads. Possible later one-time upgrade for branding, templates, advanced tools and cloud sync is outside this build.

## Verification

Check uniqueness, conservation including substitutes, exact sizes, uneven spread, invalid input, repeated draws, duplicate labels, constraint conflicts and tournament progression. Exercise numbered paste, 32 into four, absence, history across restart, themes, sharing, denied permissions, offline use, large groups, long names and Android/iOS layouts. Verify before publication.
