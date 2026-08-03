# Story 4: Equip Items from Inventory

## Description

Players can select a profile equipment slot, review the current item, and choose a compatible owned replacement.

## Acceptance Criteria

- Tapping Weapon, Skill, Armor, or Accessory opens that slot's item-selection screen.
- The selection screen shows only inventory items owned by the authenticated player's character.
- It filters items by the selected gear slot and the character's class. Items from other classes remain owned but are not shown.
- Each non-Skill item displays its name, class, gear type, rarity, and base-stat bonuses.
- Skills display their mana cost, cooldown, and effect text instead of base-stat bonuses. Equipping a Skill does not change the character's displayed stats.
- The current equipped item is fixed at the top of the selection screen and excluded from the scrollable alternatives list.
- Tapping an alternative marks it with a red selection border but does not immediately change equipment.
- The bottom action is disabled until an alternative is selected. It then reads `Equip Weapon`, `Equip Skill`, `Equip Armor`, or `Equip Accessory` for the selected slot.
- Confirming the action equips the selected item and returns to the profile with the slot and effective stats updated.
- Equipping replaces the previously equipped item in that slot without removing it from inventory.
- Players cannot unequip an item through this screen.
- The backend validates ownership, slot type, and class compatibility. A player cannot equip another player's or an incompatible item.
- A newly created character receives and equips one class-specific starter Weapon, Skill, Armor, and Accessory.
- Loading, empty inventory, network errors, and failed equip requests have clear retryable states.

## Notes

- Inventory acquisition and shop browsing are later stories. Test inventory is seeded for JaimeMG only.
