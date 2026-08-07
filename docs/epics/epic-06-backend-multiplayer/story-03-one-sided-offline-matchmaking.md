# Story 3: Support One-Sided Offline Matchmaking

## Description

Regular arena battles match the initiating player against a persisted character that can be completely offline.

## Acceptance Criteria

- Matchmaking searches persisted characters and never requires the opponent to be connected.
- The initiating character cannot be selected as its own opponent.
- Matchmaking searches the player's level first, then alternates lower and higher levels until candidates are found.
- Up to 50 randomly positioned eligible characters are considered at a searched level.
- The current provisional power comparison uses effective HP + Strength.
- The closest candidate by provisional power is selected from the sample.
- A snapshot of the opponent's identity, stats, and equipment is used to calculate and display the battle consistently.
- A regular battle creates a record only for the player who pressed Fight.
- The opponent receives no battle record, notification, reward, loss, daily-attempt change, or character-state mutation.
- When no eligible opponent exists, no battle attempt is consumed.

## Notes

- Friendly matches and any experience requiring acknowledgement from both players are outside the MVP.
- The final matchmaking power formula remains deferred.
