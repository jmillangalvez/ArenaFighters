# Story 1: Persist Authoritative Game Data

## Description

Core player and game state is stored by the backend so progress survives app restarts and cannot depend on temporary client state.

## Acceptance Criteria

- Users and authentication-provider identities are persisted.
- Each user can own one persisted character with class, level, XP, gold, base stats, stat upgrades, pending stat points, and tutorial state.
- Items persist their class, gear type, rarity, attributes, Skill configuration, description, combat effect, and fixed gold value.
- Character inventory and equipped items are persisted independently.
- Battle results, daily battle allowances, same-day opponents, daily shop offers, and shop transactions are persisted.
- Referential integrity is enforced between users, characters, inventory, equipment, opponents, offers, and transactions.
- Schema evolution preserves existing player data through additive migrations and safe defaults.
- The database uses foreign-key enforcement and write-ahead logging for reliable MVP operation.
- The backend remains the authoritative source for character progression, inventory ownership, gold, and battle rewards.

## Notes

- The MVP uses a server-hosted SQLite database. Migration to managed production infrastructure, backups, monitoring, and horizontal scaling is future operational work.
