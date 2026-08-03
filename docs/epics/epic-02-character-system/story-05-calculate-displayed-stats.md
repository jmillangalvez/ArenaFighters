# Story 5: Calculate Displayed Stats

## Description

The character profile shows the fighter's current effective stats by combining base values, permanent level-up choices, and equipped item bonuses.

## Acceptance Criteria

- Every fighter begins with HP 100, Strength 20, Speed 50, Agility 10, Mana 100, and Intelligence 20.
- The profile shows the current effective value for all six stats.
- Effective stats include the character's base stats, completed level-up upgrades, and bonuses from equipped Weapon, Armor, and Accessory items.
- Equipped Skills do not add to the six displayed stats.
- Item bonuses are visible while browsing compatible items, so players can understand an item's contribution before equipping it.
- Equipping a compatible item updates the profile's displayed stats after the equipment change is confirmed.
- Replacing an equipped item removes its bonuses and applies the replacement item's bonuses.
- Effective stat calculations are performed by the backend for the authenticated character. Players cannot alter another character's stats.
- Agility and Intelligence remain capped at 30 and 50 respectively after all applicable upgrades and bonuses are calculated.

## Notes

- Special item properties and combat-only effects are future work.
