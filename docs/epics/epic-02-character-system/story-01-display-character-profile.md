# Story 1: Display Character Profile

## Description

Authenticated players who have completed onboarding arrive at their fighter's home profile. It provides the essentials at a glance: identity, class, level, gold, current stats, equipment, and the arena entry point.

## Acceptance Criteria

- A player who has completed character creation and the first-time tutorial is routed to the character profile as the main game home.
- The profile displays the persisted character name, selected fighter class, current level, and current gold amount for the signed-in player.
- Long character names are truncated safely so they do not collide with level or gold.
- The profile displays the six current character stats: HP, Strength, Speed, Agility, Mana, and Intelligence.
- The Level area includes a visual XP progress bar without numeric XP text.
- The profile displays four equipment slots: Weapon, Skill, Armor, and Accessory, with the equipped item represented in every populated slot.
- Tapping an equipment slot opens the compatible-item selection experience defined in Story 4.
- The primary Fight action and remaining daily battle count are visible, but this epic does not start matchmaking or consume a battle attempt.
- Profile data is loaded through authenticated backend endpoints and only returns the signed-in player's character data.
- Loading and network failures have clear, retryable states without signing the player out or losing their session.
- The profile refreshes after app relaunch or session restoration, so it does not rely on stale client-only data.
- The layout follows the approved minimal black, white, and grey visual system with restrained #940000 accents and remains usable on supported phone screen sizes.

## Notes

- The profile shows effective stats. Story 5 defines how upgrades and equipment bonuses contribute to those values.
- All newly created fighters receive a class-specific starter Weapon, Skill, Armor, and Accessory.
