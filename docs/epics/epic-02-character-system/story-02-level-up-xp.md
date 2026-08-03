# Story 2: Display Level Progress with XP

## Description

Players can see their current progress toward the next level through a backend-defined exponential XP curve with a maximum level of 100.

## Acceptance Criteria

- The character profile shows a visual progress bar below the current level number, with no numeric XP text.
- The bar displays the authenticated character's progress to the next level as a value from 0% to 100%.
- Level 1 requires 100 XP to reach Level 2.
- The XP required for each following level increases by 10% over the previous level's requirement, rounded up.
- The maximum character level is 100. A Level 100 character displays a complete progress bar and has no further XP requirement.
- XP progress is calculated by the backend and returned with the authenticated character profile, rather than calculated from client-only state.
- New characters begin at Level 1 with 0 XP.
- When XP is awarded by a future completed fight and causes a level increase, the character receives a pending stat point for Story 3's level-up flow.

## Curve examples

| Current level | XP needed for the next level |
| --- | ---: |
| 1 | 100 |
| 2 | 110 |
| 10 | 236 |
| 50 | 10,672 |
| 99 | 1,138,894 |
