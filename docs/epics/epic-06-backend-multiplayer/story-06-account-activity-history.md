# Story 6: View Battle and Shop History

## Description

Players can review their own persisted battle outcomes and shop activity from the Account section.

## Acceptance Criteria

- Account contains separate Battles and Shop history tabs.
- Battle history lists only battles initiated by the authenticated user.
- Each new battle-history entry shows outcome, opponent name and class, opponent level, XP awarded, gold awarded, and date.
- Existing legacy results without opponent snapshots remain visible with a safe generic opponent label.
- Shop history is divided into Regular and Online tabs.
- Each shop-history entry records whether an item was bought or sold, the item snapshot, gold value, and date.
- Purchases and sales are written to the shop ledger in the same transaction as their gold and inventory mutations.
- Shop transaction snapshots remain readable even if item definitions change later.
- Existing Regular Shop purchases are backfilled when the previous sold-offer record contains enough information.
- Sales completed before the ledger existed are not fabricated and cannot be reconstructed.
- Online history displays an empty state until Online Shop transactions are implemented.
- History endpoints enforce authentication and user ownership.
- Loading, empty, and failed history requests have clear visual states and a retry action.
