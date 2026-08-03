# Story 6: Level-Aware Matchmaking

## Description

When a player enters the arena, the backend selects an eligible stored fighter whose level and provisional combat power are close to the player.

## Acceptance Criteria

- Matchmaking searches player characters rather than relying on a single fixed opponent.
- The search considers up to 50 randomly positioned eligible candidates at each level.
- The player level is searched first, then lower and higher levels alternately until at least one candidate is available.
- The initiating fighter is never eligible as their own opponent.
- Opponents already fought by the player in the current allowance period are excluded.
- Candidates are compared using the current provisional power score: HP + Strength.
- The eligible candidate with the smallest power difference is selected.
- The selected opponent's pre-battle stats and equipment are stored with the created battle and used consistently throughout replay.
- When no eligible opponent exists, the player receives a clear unavailable-match response and no battle attempt is consumed.

## Notes

- The final matchmaking formula is intentionally deferred. It must eventually account for all stats, items, Skills, cooldowns, classes, and real battle outcomes.
