# Story 3: Scaled Battle Gold Rewards

## Description

Arena gold rewards grow with player progression and vary modestly with opponent difficulty, without making easier matches more valuable than suitable harder ones.

## Acceptance Criteria

- The base gold reward is 25 for a victory, 5 for a defeat, and 3 for a draw.
- Every player level after Level 1 adds 5% to gold rewards, capped at a 100% total level bonus.
- Opponent difficulty considers level difference and the current provisional power score, HP + Strength.
- The opponent difficulty multiplier is bounded between 0.7x and 1.5x, preventing extreme payouts.
- Gold rewards are rounded to a whole number and never fall below 1.
- The player receives the final scaled amount on the result screen and in the persisted character gold balance.
- The calculation is performed on the backend during settlement; the client does not calculate or alter rewards.

## Notes

- XP reward amounts remain outcome-based and fixed in this MVP.
- The gold economy requires balancing once real items, shops, and a larger player population exist.
