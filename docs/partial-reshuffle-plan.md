# Partial reshuffle and team locking

Available in [1.0.2-alpha.1](https://github.com/enochmk/shuffle-play/releases/tag/v1.0.2-alpha.1). Open **Partial reshuffle** on the starters screen. Select two or more unlocked teams, or select one and include available substitutes. Turn off Quick Mode to control captain placement and individual player locks.

<p>
  <a href="screenshots/starters.png"><img width="31%" src="screenshots/starters.png" alt="Starting teams before confirmation"></a>
  <a href="screenshots/partial.png"><img width="31%" src="screenshots/partial.png" alt="Partial reshuffle team selection"></a>
</p>

Check the summary and **View changes** after reshuffling. **Undo** returns to the previous draw. Locking a team excludes it from automatic reshuffles. Manual changes to a locked team prompt for confirmation.

## Implementation

[`src/partial.ts`](../src/partial.ts) handles the draw. [`src/results.tsx`](../src/results.tsx) handles selection, confirmation and manual swaps. [`src/state.tsx`](../src/state.tsx) keeps the previous draw available through the session’s `previousId` and temporary snapshots.

| Function | Behaviour |
| --- | --- |
| `teamId` | Uses the saved team ID or a legacy ID derived from its original index. Player lock numbers keep their meaning. |
| `partialReshuffle` | Validates the selection, preserves capacities and leaves unselected teams intact. It applies the chosen captain and lock options, checks rules and requires a membership change. The new session starts without the previous competition. |
| `reshuffleUnlocked` | Redraws the unlocked teams when the organiser uses Shuffle again or shakes the phone with team locks active. |
| `summarizeReshuffle` | Counts players moved and retained, substitute changes and preserved captains. |

Older sessions can omit `Team.id`, `Session.lockedTeams`, `Session.quick` and `Session.reshuffle`. See the [partial reshuffle tests](../tests/partial.mjs) for examples.
