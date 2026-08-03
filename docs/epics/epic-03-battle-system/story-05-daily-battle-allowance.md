# Story 5: Daily Battle Allowance

## Description

Players have a limited number of arena entries each day, stored and enforced by the backend.

## Acceptance Criteria

- Each player has three battle attempts in every allowance period.
- The allowance period resets at 12:00 PM in the player device time zone supplied to the backend.
- The home screen displays the authoritative remaining and maximum attempts, such as `2/3 battles`.
- Starting a match consumes exactly one attempt in the backend transaction that creates the battle.
- The client immediately receives and displays the updated backend allowance after a match starts.
- Fight is disabled when no attempts remain and becomes available after the next reset.
- Reloading, returning from a battle, or reopening the app fetches the current backend allowance; client state alone cannot create extra attempts.
- A failed or unavailable match does not consume an attempt.
