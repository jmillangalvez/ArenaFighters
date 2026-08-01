# Story 2: Level Up with XP

## Description

Players can see their current progress toward the next level, using a backend-defined exponential XP curve with a maximum level of 100.

## Acceptance Criteria

- The character profile shows a visual progress bar below the current level number, with no numeric XP text.
- The bar displays the authenticated character's progress to the next level as a value from 0% to 100%.
- Level 1 requires 100 XP to reach Level 2.
- The XP required for each following level increases by 10% over the previous level's requirement, rounded up.
- The maximum character level is 100; a Level 100 character displays a complete progress bar and has no further XP requirement.
- XP progress is calculated by the backend and returned with the authenticated character profile, rather than being calculated from client-only state.
- New characters begin at Level 1 with 0 XP.
- Awarding XP from fights, performing a level-up, and granting stat points are outside this display-focused slice and will be added with the battle and stat-allocation stories.

## Curve examples

| Current level | XP needed for the next level |
| --- | ---: |
| 1 | 100 |
| 2 | 110 |
| 10 | 236 |
| 50 | 10,672 |
| 99 | 1,138,894 |
