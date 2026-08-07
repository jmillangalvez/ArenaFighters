# Story 2: Expose Authenticated Game APIs

## Description

The mobile app accesses character, battle, shop, and history data through authenticated backend endpoints.

## Acceptance Criteria

- Protected endpoints require a valid authenticated user token.
- Character profile endpoints return persisted identity, equipment, effective stats, XP progress, and level-up options.
- Equipment endpoints validate inventory ownership, fighter class, and gear-slot compatibility.
- Battle endpoints expose allowance, matchmaking, pending summaries, viewed-result acknowledgement, and player history.
- Shop endpoints expose daily Regular Shop offers, purchases, owned inventory, sales, and transaction history.
- Every protected read and mutation is scoped to the authenticated user rather than accepting a client-supplied user identifier.
- Invalid, expired, or missing authentication is rejected without exposing another player's data.
- Failed requests return a player-facing error and do not partially mutate game state.
- Client authentication tokens remain stored in secure device storage.
