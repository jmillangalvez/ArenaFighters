# Story 3: Spend Stat Points

## Description

When a fighter gains a level, the player chooses one eligible stat to upgrade before continuing.

## Acceptance Criteria

- A character with a pending stat point is shown the level-up screen before returning to the normal game flow.
- The screen shows the character name, class, and the subtitle `Upgrade one of your stats.`
- HP, Strength, Speed, Agility, Mana, and Intelligence each show their current value and a plus control.
- Before a choice is made, every eligible stat can be selected, displays its increase value, and the Level up action is disabled.
- Selecting a stat visually highlights it with a red border and dims the other choices while keeping them selectable.
- Tapping any other available stat switches the selection before confirmation.
- The Level up action is enabled only with a selected stat; it stores the upgrade on the authenticated character and consumes one pending stat point.
- Each character persists an independent upgrade counter for every stat.
- Upgrades add HP +10, Strength +2, Speed +5, Agility +1, Mana +10, or Intelligence +2.
- Agility cannot be upgraded above 30 and Intelligence cannot be upgraded above 50. A maxed stat is clearly marked and cannot be selected.
- Upgrade counters are not shown to players.
- The backend validates the stat, pending point, and cap; a player cannot upgrade another character or spend a point twice.
