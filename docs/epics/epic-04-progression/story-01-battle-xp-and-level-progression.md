# Story 1: Battle XP and Level Progression

## Description

Completed arena battles award XP through the existing exponential level curve and create a stat-point choice whenever a player levels up.

## Acceptance Criteria

- Battle settlement awards 75 XP for a victory, 20 XP for a defeat, and 10 XP for a draw.
- XP is persisted with the same transaction that stores the settled battle result.
- Level 1 requires 100 XP to reach Level 2; each next level requires 10% more XP, rounded up.
- XP carries over correctly when a player gains one or more levels from a single reward.
- The maximum level is 100; a Level 100 fighter cannot gain further levels.
- Each level gained adds one pending stat point.
- A settled level-up result routes the player to the existing stat-choice screen after the summary.
- The home and result screens receive backend-calculated level progress rather than calculating it from client-only state.
