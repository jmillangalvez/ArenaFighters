# Epic 6: Backend and Asynchronous Multiplayer

## Overview

Arena Fighters uses a server-authoritative backend for player progression, inventory, shops, matchmaking, and battles. Regular arena battles are asynchronous and one-sided: the initiating player fights a stored snapshot of another character, while that opponent may be offline and receives no battle record or state change.

**Status: Completed MVP scope.** Persistent game data, authenticated APIs, transactional battle settlement, daily safeguards, and player-facing activity history are implemented. Friendly matches, live multiplayer, Online Shop transactions, and production-scale managed infrastructure remain future work.

## Stories

1. [Persist authoritative game data](./story-01-persist-authoritative-game-data.md)
2. [Expose authenticated game APIs](./story-02-authenticated-game-apis.md)
3. [Support one-sided offline matchmaking](./story-03-one-sided-offline-matchmaking.md)
4. [Settle and recover battles safely](./story-04-transactional-battle-settlement.md)
5. [Persist daily battle safeguards](./story-05-daily-battle-safeguards.md)
6. [View battle and shop history](./story-06-account-activity-history.md)
