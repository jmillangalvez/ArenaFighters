# Story 4: Equip Items from Inventory

## Description

Players can select a profile equipment slot, review the current item, and choose a compatible owned replacement.

## Acceptance Criteria

- Tapping Weapon, Skill, Armor, or Accessory opens that slot's item-selection screen.
- The selection screen shows only inventory items owned by the authenticated player's character.
- It filters items by the selected gear slot and the character's class. Items from other classes remain owned but are not shown.
- Item rows use the shared horizontal preview with a rarity-coloured icon area, name, class, gear type, and fixed gold value.
- Tapping an item opens the shared details screen, where non-Skill stat bonuses or Skill mana cost, cooldown, and effect are displayed.
- Equipping a Skill does not change the character's displayed stats.
- The current equipped item is fixed at the top of the selection screen and excluded from the scrollable alternatives list.
- Tapping the current equipped item opens a read-only details view.
- Tapping an alternative opens its details view with an `Equip Weapon`, `Equip Skill`, `Equip Armor`, or `Equip Accessory` action for the selected slot.
- Confirming the details-screen action equips the item and returns to the selection flow with the current item updated.
- Equipping replaces the previously equipped item in that slot without removing it from inventory.
- Players cannot unequip an item through this screen.
- The backend validates ownership, slot type, and class compatibility. A player cannot equip another player's or an incompatible item.
- A newly created character receives and equips one class-specific starter Weapon, Skill, Armor, and Accessory.
- Loading, empty inventory, network errors, and failed equip requests have clear retryable states.

## Notes

- Inventory acquisition and shop browsing are later stories. Test inventory is seeded for JaimeMG only.
