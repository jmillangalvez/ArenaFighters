# Story 4: Persisted Battle Results and Rewards

## Description

Each accepted match is settled safely on the backend before playback. Players then receive a result summary and cannot lose earned progression by closing the app.

## Acceptance Criteria

- Creating a match calculates its battle, consumes its battle attempt, awards its outcome rewards, and saves the battle and summary in one backend transaction.
- A victory awards 75 XP and 25 gold; a defeat awards 20 XP and 5 gold; a draw awards 10 XP and 3 gold.
- Awarded XP uses the existing level curve and grants pending stat points for every level gained.
- The result screen clearly displays Victory or Defeat, fighter identity, current level, awarded XP, awarded gold, and current XP progress.
- When an award causes at least one level-up, the result screen displays `Level up!` and Continue opens the level-up screen.
- Otherwise, Continue returns the player to the fighter home screen.
- Closing the app before, during, or after replay does not remove or duplicate rewards.
- On launch, the app checks for the oldest unseen saved result and displays it before the player returns to the arena.
- A summary is marked viewed only after the player continues from it.
- Legacy unresolved battle records remain safely resolvable without duplicate rewards.

## Notes

- Player-facing outcome history is delivered in Epic 6. Reopening a historical action replay and battle loot drops remain deferred.
