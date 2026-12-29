# AGENTS.md — ShufflePlay

Rules for humans and AI agents working in this repo. Read `README.md` for the
user-facing description and `PLAN.md` for product intent; this file is the
working contract.

## Project

ShufflePlay splits a roster into teams, shares a team sheet, and tracks
fixtures/scores. Offline-first Expo / React Native app for Android, iOS, and a
web preview. No account, no network, no ads, no analytics, no backend.

- Stack: Expo SDK 58, React Native 0.88, React 19, TypeScript (strict,
  `expo/tsconfig.base`), Expo Router (`main: expo-router/entry`).
- Requires Node 24+ and npm (`npm ci` from a clean checkout).
- State lives only on-device: native via `expo-sqlite/kv-store`, web via
  `localStorage`, both under the key `shuffler-v1` and neither encrypted.

## Commands

```sh
npm start          # Expo dev server (also: npm run android / ios / web)
npm test           # node --experimental-strip-types --test tests/*.mjs
npm run typecheck  # tsc --noEmit
npm run lint       # expo lint (eslint-config-expo, flat config)
npm run smoke      # scripts/smoke.cjs — needs Chrome + web preview on :8081
                   # (override with APP_URL; SHOTS for screenshot dir)
npx expo export --platform android --platform ios   # production bundle check
```

Run `test`, `typecheck`, and `lint` before finishing any change. Pure logic
(`src/draw.ts`, `src/games.ts`, `src/reshuffle.ts`, `src/shareCore.ts`,
`src/backup.ts`) is tested directly from `tests/*.mjs` by importing the `.ts`
sources — add cases there when you change pure logic; do not introduce a new
test runner. Smoke needs a running web preview and Chrome, so say so rather
than claiming it passed when it was not run.

## Architecture

- `src/app/` — Expo Router routes only. The `(shuffle)` stack contains Home,
  roster, modes, starters, substitutes and results. Settings has its own stack.
  Groups, History and About are top-level routes. Keep routes thin and put
  logic in `src/`.
- `src/draw.ts` — pure draw logic: `parse`, `plan`, `draw`, `mix`,
  `randomIndex`, plus `Player` / `Config` / `Session` / `Team` types.
- `src/games.ts` — pure fixtures: round-robin and knockout `schedule`, scoring.
- `src/partial.ts` — partial reshuffles, team locks and change summaries.
- `src/finish.ts` — save the roster and result when Done is pressed.
- `src/reshuffle.ts`, `src/use-shake.ts` — previous-draw and shake handling.
- `src/state.tsx` — app state (`Provider`, `useApp`, `initial`/`Data` shape),
  persistence wiring, dialogs/notices.
- `src/storage.ts` / `src/storage.web.ts` — `read`/`write` under `shuffler-v1`.
- `src/files.ts` / `src/files.web.ts` — capture/share/backup/restore platform
  implementations. **Any signature change must be mirrored in both files** and
  both must keep compiling for web and native.
- `src/backup.ts` — zod schema for exported/restored JSON.
- `src/shareCore.ts`, `src/teamSheet.tsx`, `src/export.tsx` — share text,
  layout/pagination, and PNG sheet rendering.
- `src/ui.tsx` — theme (`light`/`night`), shared controls. `src/kit.tsx`,
  `src/home.tsx`, `src/results.tsx`, `src/matches.tsx`, `src/library.tsx`,
  `src/rules.tsx`, `src/preferences.tsx`, `src/calendar.tsx`,
  `src/brandIcons.tsx` — feature screens/components.

## Invariants — do not break these

- **Conservation:** every attendee appears exactly once across teams + bench;
  absent players (`out: true`) never enter a draw. Team sizes come from
  `plan()` and are spread as evenly as possible (30 players / 4 teams →
  8/8/7/7; bench takes the remainder only when `bench` is on).
- **Identity by ID:** players are distinguished by `id`, never by name —
  duplicate names are legal and common in tests. Never look players up,
  dedupe, or persist by name alone.
- **Unbiased randomness:** Fisher–Yates via `mix`/`randomIndex` with rejection
  sampling on 32-bit values. Do not replace with `Math.random()`, modulo
  without rejection, or sorting by random keys. The picker is injected
  (`draw(roster, config, pick)`); production uses a crypto source.
- **Draw rules:** a one-based `lock` (0 = unlocked), together/apart `rules`,
  and captains/skill/position balancing are constraints, not guarantees —
  impossible or conflicting combinations must fail loudly with an error, never
  silently produce an invalid draw. Locked and rule-paired players are
  protected from the bench. The balancing heuristic does not promise optimal
  skill parity; don't claim otherwise in UI or docs.
- **Manual edits override:** swap/move/rename/recolour after a draw may violate
  draw rules; that is intended. Don't re-validate finished results against
  `plan()`/rules.
- **History vs groups:** editing a group never rewrites saved history
  sessions; history entries are independent snapshots (a session keeps its
  own roster, config, teams, bench, and scores). Restoring a backup replaces
  local records only after confirmation.
- **Persistence shape:** changing the `Data` shape in `state.tsx` or the
  backup schema in `backup.ts` is a migration — old installs and old backups
  must still load. Keep `shuffler-v1` readable or migrate it explicitly.
- **Reshuffle:** previous draws are retained exactly (teams, edits, scores);
  Android Back and "Previous shuffle" step through them. Respect the shake
  gating (paused while a player is selected, during reveal, while a sheet is
  open, or when results are unfocused).

## Product / UX constraints

- Keep the fast default path: paste/import names → set teams/size → shuffle →
  share, reachable in under 30 seconds. Advanced features (rules, balancing,
  fixtures) must not complicate the default draw. Random mode stays default.
- Four bottom tabs: Home, Groups, History, Settings. System/light/dark
  themes; use the `ui.tsx` tokens (light `#F6F8F7`/`#FFFFFF`/`#087F56`/
  `#101816`, dark `#0C1110`/`#161D1B`/`#34D399`/`#F4F7F5`). Support reduced
  motion, larger text, generous touch targets, and long names/large rosters.
- Fixtures: round robin awards 3/1/0, ties broken by goal difference then
  goals scored; knockout requires a decisive score (penalties allowed) and a
  team without an opponent advances. Keep the match timer usable while the
  fixtures screen is open; background alerts depend on OS permission.

## Platform, permissions, release

- Native config lives in `app.json` (plugins, permissions, bundle id /
  package `com.enochmk.shuffler`). Adding a native module or permission means
  updating `app.json`, possibly `docs/privacy.md`, and rebuilding the native
  client — Expo Go won't include it. Don't loosen `blockedPermissions` or add
  permissions, SDKs, or network calls casually: there is no backend, ads, or
  analytics by design.
- `eas.json` has only `preview` (internal APK) and `production` (store
  bundle) profiles. Signing, credentials, and store submission are separate
  manual steps — never commit `.env*`, `credentials.json`, keystores, or any
  signing material (see `.gitignore`).
- Do not edit generated output: `dist/`, `.expo/`, `node_modules/`,
  `android/`, `ios/`.

## Style

- Match the surrounding file: TypeScript strict, double quotes, semicolons,
  existing component/hook patterns (`useApp`, `useTheme`, `Kit`, `Btn`,
  `Card`, `Sheet`, `Choices`, `Step` from `ui.tsx`). Small, focused diffs;
  don't reformat or refactor unrelated code.
- Prefer fixing pure logic in `draw.ts`/`games.ts`/`shareCore.ts` (tested)
  over burying rules in screens.

## Docs

- Update `README.md` when user-facing behaviour, commands, or draw rules
  change. Update `docs/privacy.md` when data handling, permissions, or sensor
  use changes. Follow `docs/release.md` before any store submission; it is a
  checklist, not something to silently tick off.
