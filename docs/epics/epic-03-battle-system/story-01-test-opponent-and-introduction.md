# Story 1: Temporary Test Opponent and Battle Introduction

## Description

Players enter a matchmade battle through a short opponent reveal and countdown before the battle view appears. Persistent test fighters remain available to support development and seeding.

## Acceptance Criteria

- Persistent test fighters with standard starting stats and class-specific starter loadouts are available for development and test data.
- Pressing Fight opens a battle preview containing the player and the selected matchmade opponent.
- The preview shows each fighter's name, class, level, current HP, Mana, four remaining stats, and four equipped items.
- The two fighters are arranged around a centre divider, with their equipment closest to it.
- Before the preview is revealed, a bright blurred overlay presents the fighters in this order: player name, player class, VS, opponent class, opponent name.
- The overlay runs a 3, 2, 1, Start! countdown, then reveals the battle view.
- A Back action is available while the replay is in progress.

## Notes

- The countdown and preview use the same opponent and pre-battle snapshot stored by the server for the resulting match.
