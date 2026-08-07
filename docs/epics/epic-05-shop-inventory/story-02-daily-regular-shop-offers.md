# Story 2: Daily Regular Shop Offers

## Description

The Regular Shop provides a small daily selection of gear suitable for the player's fighter class.

## Acceptance Criteria

- The Regular Shop contains exactly six offers per player and allowance period.
- The daily selection contains three Common, two Rare, and one Epic item.
- Legendary and Unique items never appear in the Regular Shop.
- Only items compatible with the character's class are offered.
- Offers can include Weapons, Skills, Armor, and Accessories.
- The offer selection refreshes at 12:00 PM in the player's reported time zone.
- A player's generated selection remains stable until the next refresh.
- The available catalogue remains larger than the daily selection so different items can be sampled on later days.
- Rarity is represented by the item icon background: Common grey, Rare blue, Epic purple, Legendary yellow, and Unique dark red.
- Loading and failed shop requests have clear progress and retry states.

## Notes

- Level-based rarity probabilities are deferred. The current fixed 3/2/1 distribution is the MVP rule.
