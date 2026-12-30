# ShufflePlay — mobile app plan

*Everyone plays. Let chance decide.*

Give a pitch-side organiser a fair way to paste 32 names, pick four teams of eight, draw and share in under 30 seconds. Support sports, classrooms, competitions and social groups. No login, network or server required. Preserve a quick default path even when advanced features are enabled.

## Current experience

[Android 1.0.4-alpha.3](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.4-alpha.3) · [Screen guide](docs/project-overview.md) · [Release checks](docs/release.md)

Home, Groups, History and Settings are the four bottom tabs. The shuffle stack contains Home, player roster, Modes, starters, substitutes and results. Use shared theme tokens, allow larger text and respect reduced motion.

<p>
  <a href="docs/screenshots/home-filled.png"><img width="31%" src="docs/screenshots/home-filled.png" alt="Sample names with separate row numbers"></a>
  <a href="docs/screenshots/roster.png"><img width="31%" src="docs/screenshots/roster.png" alt="Player roster and attendance controls"></a>
  <a href="docs/screenshots/modes.png"><img width="31%" src="docs/screenshots/modes.png" alt="Quick Mode with four teams of eight"></a>
</p>

### From roster to result

1. Enter or paste names, optionally strip numbering, or append group members. Confirm duplicates and preserve each player’s ID. Check attendance and capacity before drawing.
2. Keep Quick Mode and Bench on by default for new installs. Four teams of eight use 32 starters. With 35 attendees, three become substitutes. Distribute uses all 35 across teams of 9, 9, 9 and 8. Every attendee appears exactly once.
3. Offer random draws by default. When Quick Mode is off, show advanced rules, captains and balancing. Report conflicting constraints. Allow manual edits after drawing.
4. Review starters and allow reshuffling, team locks and [partial reshuffles](docs/partial-reshuffle-plan.md). Next opens substitutes when needed. Accept confirms the teams. Skip that step if the bench is empty.
5. Provide fixtures, scores and a timer on the confirmed draw. Preview the team sheet, save or share PNGs, export PDF or copy text. Done saves the roster and result and returns Home.

<p>
  <a href="docs/screenshots/starters.png"><img width="31%" src="docs/screenshots/starters.png" alt="Starting teams before confirmation"></a>
  <a href="docs/screenshots/substitutes.png"><img width="31%" src="docs/screenshots/substitutes.png" alt="Substitute assignments and Undo"></a>
  <a href="docs/screenshots/results.png"><img width="31%" src="docs/screenshots/results.png" alt="Confirmed Saturday league teams"></a>
</p>

### Repeat sessions

Keep full group membership when marking absences. Allow users to resume unfinished draws from Home. History holds independent snapshots with team edits and scores. Reuse roster starts a new draw, while Open draw returns to a confirmed result. Settings manages appearance, feedback, team defaults, sheet preferences and data.

## Engineering

Expo SDK 58, React Native, TypeScript and Expo Router support Android, iOS and a web preview. The provider in `src/state.tsx` persists data locally through SQLite on native devices and localStorage on web. The Node test runner exercises pure logic. The Chrome smoke suite covers navigation and generates the [screen gallery](docs/project-overview.md#refresh-the-gallery).

## Original delivery estimates

These estimates record the initial plan. See the [changelog](CHANGELOG.md) for shipped features.

| Phase | Deliverable | Initial estimate |
| --- | --- | --- |
| 1 | Foundation, branding, theme, navigation, controls, storage and test tooling | 1–2 days |
| 2 | Manual and bulk entry, validation, configuration, fair draw, substitutes, results and redraw | 2–3 days |
| 3 | Motion, feedback, custom teams, swaps, undo, drafts and empty states | 2–3 days |
| 4 | Groups, attendance, favourites, searchable history and reuse | 2–3 days |
| 5 | Image templates, previews, gallery, text and native sharing | 2–3 days |
| 6 | Preferences, backup, privacy, accessibility, device checks, production builds and store assets | 2–4 days |
| 7 | Captains, locks, skill and position balancing including keepers, together/apart rules, fixtures, timer with pause, resume and end alert, round robin and knockout scores, tables and winners | Separate estimate |

Initial estimate of 11–18 working days excludes advanced features and store review. The alpha includes the phase 7 draw and fixture tools. Random mode remains the default. Possible later one-time upgrade for branding, templates, advanced tools and cloud sync is outside this build.

## Verification

Check uniqueness, conservation including substitutes, exact sizes, uneven spread, invalid input, repeated draws, duplicate labels, constraint conflicts and tournament progression. Exercise numbered paste, 32 into four, absence, history across restart, themes, sharing, denied permissions, offline use, large groups, long names and Android/iOS layouts. Verify before publication.
