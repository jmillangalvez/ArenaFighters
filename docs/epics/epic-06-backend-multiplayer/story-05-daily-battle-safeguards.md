# Story 5: Persist Daily Battle Safeguards

## Description

Daily battle usage and recent-opponent exclusions are enforced consistently by the backend across devices and app restarts.

## Acceptance Criteria

- Each player receives three regular battle attempts per allowance period.
- Allowance usage is stored by authenticated user on the backend.
- The allowance period resets at 12:00 PM in the valid time zone reported by the device.
- Invalid time-zone values safely fall back to UTC.
- Reopening or reloading the app returns the backend's remaining-attempt value.
- The Fight action is unavailable after all three attempts are consumed.
- An attempt is consumed only when an eligible match can be created and settled successfully.
- Opponent character IDs fought during the current allowance period are stored for the initiating user.
- Matchmaking excludes those opponent IDs until the next allowance reset.
- Old opponent-exclusion periods are cleaned up as new battles are created.
