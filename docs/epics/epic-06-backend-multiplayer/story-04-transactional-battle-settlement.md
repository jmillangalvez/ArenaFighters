# Story 4: Settle and Recover Battles Safely

## Description

A regular battle is fully calculated and settled by the backend before the client replays it, ensuring rewards survive interruptions and cannot be granted twice.

## Acceptance Criteria

- The backend calculates the complete battle timeline immediately after matchmaking.
- Battle-attempt consumption, battle calculation, XP and gold rewards, character progression, opponent exclusion, and result persistence occur in one transaction.
- If settlement fails, the transaction rolls back without consuming an attempt or partially awarding rewards.
- The persisted result belongs only to the initiating user.
- A result stores the battle timeline, reward summary, resolution state, and opponent identity snapshot.
- The mobile battle is a visual replay of the already settled result.
- Closing the app during the countdown, replay, or summary does not lose or duplicate rewards.
- On the next authenticated launch, the oldest unseen result is returned before normal play continues.
- A result is marked viewed only after the player continues from its summary.
- Player history exposes settled results without exposing other users' private records.
