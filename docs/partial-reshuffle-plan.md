# Partial Reshuffle and Team Locking — plan

Reuse: existing draw engine (`draw`/`mix`/`plan`), session snapshot chain
(`previousId` + temporary unsaved draws in `state.tsx`), Quick Mode gating
(`quickConfig`), Results manual edits, backup schema.

New pure module `src/partial.ts`:
- `teamId(team, index)` — stable team identity; legacy teams without `id`
  get `legacy-<index>` (index in the full teams list, so player-lock numbers
  keep their original meaning).
- `partialReshuffle(session, selectedIds, options, pick)` — validates
  selection (exists, unlocked, ≥2 teams unless substitutes included),
  fixes player-locked players and protected captains in place, redistributes
  only the selected teams' movable players (plus bench when requested) into
  their original capacities, applies together/apart rules within scope and
  optional skill/position balancing over bounded candidate attempts, requires
  an actual membership change, validates conservation/capacities/unselected
  teams, and returns a new session (original untouched, competition dropped).
- `reshuffleUnlocked(...)` — all unlocked teams; used by Shuffle again/shake
  when team locks exist.
- `summarizeReshuffle(before, after)` — moved/retained/substitute/captain counts.

Data model (all optional, backward compatible): `Team.id`,
`Session.lockedTeams`, `Session.quick` (existing), `Session.reshuffle`
metadata. New draws mint team ids in `state.generate`.

UI (`src/results.tsx`): lock/unlock icon per team card, Partial reshuffle
bottom sheet (multi-select, include substitutes, keep captains / respect
player locks in advanced mode only), post-reshuffle summary with moved list,
locked-team guard on manual swaps. Tests in `tests/partial.mjs`.
