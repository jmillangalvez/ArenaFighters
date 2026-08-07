# Story 5: View and Sell Owned Inventory

## Description

Players can use the Regular Shop's Sell mode to browse all owned gear and sell one eligible item at a time.

## Acceptance Criteria

- Sell mode lists all items owned by the character, including gear for other fighter classes.
- Inventory items use the same preview and details presentation as Buy offers.
- One item is handled at a time; bulk or multi-selection is not available.
- Tapping an eligible item opens its details screen with a Sell action.
- Common, Rare, and Epic items can be sold through the Regular Shop.
- Legendary and Unique items are reserved for the future Online Shop and cannot be sold here.
- An item's sell value is identical to its fixed buy value; no resale reduction is applied.
- Selling requires confirmation and states the item and gold to be received.
- A completed sale removes the item from inventory and adds its full fixed value to the character's gold.
- Equipped items cannot be sold or opened as a Sell action.
- Equipped items remain visible with their value, a grey disabled mask, and a lock icon in the top-right corner.
- The backend rejects items that are not owned, are equipped, or have a rarity unsupported by the Regular Shop.
- After a sale, the item disappears from the list and the player remains in Sell mode with the updated gold balance.
