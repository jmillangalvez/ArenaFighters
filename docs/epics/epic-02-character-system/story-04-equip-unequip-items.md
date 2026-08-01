# Story 4: Equip / Unequip Items from Inventory

## Description
Players can select a profile equipment slot, browse only compatible owned items, equip one item to that slot, or unequip the current item.

## Acceptance Criteria
- Tapping Weapon, Secondary, Armor, or Accessory opens that slot's item-selection screen.
- The selection screen shows only inventory items owned by the authenticated player's character.
- It filters items by the selected gear slot and the character's class; items from other classes remain owned but are not shown.
- Each item displays its name, class, gear type, rarity, and its base-stat bonuses.
- Selecting a compatible item equips it to the chosen slot and returns to the profile with the slot updated.
- Equipping replaces the previously equipped item in that same slot without removing it from inventory.
- An equipped slot can be explicitly unequipped, returning it to the empty state.
- Equipped-item bonuses are included in the character's displayed effective stats and are removed when the item is unequipped.
- The backend validates ownership, slot type, and class compatibility; a player cannot equip another player's or incompatible item.
- Loading, empty inventory, network errors, and failed equip/unequip requests have clear retryable states.

## Notes
- Inventory acquisition and shop browsing are later stories. This story includes seeded test items for JaimeMG only.
