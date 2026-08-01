# Story 1: Display Character Profile

## Description
Authenticated players who have completed onboarding can view their fighter's home profile: identity, class, level, gold, core stats, and current equipment slots.

## Acceptance Criteria
- A player who has completed character creation and the first-time tutorial is routed to the character profile as the main game home.
- The profile displays the character name, selected fighter class, current level, and current gold amount from the authenticated player's persisted character.
- The profile displays the six persisted base stats: Health, Strength, Speed, Agility, Mana, and Intelligence.
- Stats are presented as a compact, readable summary appropriate for a minimal mobile layout.
- The profile displays the four equipment slots shown in the approved home mockup: Weapon, Secondary, Armor, and Accessory.
- An empty equipment slot has a clear neutral empty state; no placeholder item is represented as equipped.
- Equipped-item names, icons, stat bonuses, slot selection, and equipment changes are out of scope until the equipment and inventory stories.
- The profile data is loaded through an authenticated backend endpoint and only returns the signed-in player's character data.
- Loading profile data shows a non-blocking loading state.
- A network or server error shows a clear retry action without signing the player out or losing the current session.
- The profile refreshes after app relaunch or session restoration, so level, gold, stats, and equipment state do not rely on stale client-only values.
- The primary Fight action is visible with the remaining daily battles count in the approved visual layout, but does not start matchmaking or consume a battle attempt in this story.
- The layout follows the approved minimal black, white, and grey visual system, with restrained `#940000` accents, and remains usable on supported phone screen sizes.

## Notes
- Initial character values are Level 1, 0 gold, HP 100, Strength 20, Speed 50, Agility 10, Mana 100, and Intelligence 20. Their progression behavior is defined in later stories.
- Equipment slots are intentionally empty in this story because inventory and equipping have not been implemented yet.
- The mockup uses “Username”; the product uses the persisted character name in that location.
