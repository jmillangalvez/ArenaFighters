# Story 4: Purchase Items with Gold

## Description

Players can inspect a Regular Shop offer and spend gold to add that item to their inventory.

## Acceptance Criteria

- Tapping an available Buy offer opens its shared details screen.
- The offer preview and details screen display the item's real fixed gold value.
- The Buy action is disabled when the player does not have enough gold.
- The details screen clearly communicates insufficient gold.
- Confirming a valid purchase deducts the exact item value from the character's gold.
- The purchased item is added to the authenticated character's inventory.
- The corresponding daily offer is marked sold and cannot be purchased twice.
- Sold offers remain visible in the current daily shop with a disabled treatment and `Sold` status.
- The backend validates ownership of the offer, the current daily reset period, class compatibility, availability, and sufficient gold.
- Failed purchases preserve a clear error message and do not deduct gold or grant the item.
