# Backlog

Stories capture the agreed player experience and completed scope. In this small-team phase, they may be refined during implementation and updated to reflect the final product decision.

---

## Epic 1: Authentication & Onboarding

1. Create account (email / Google / Apple)
2. Login
3. Character creation flow (name + class)
4. Tutorial / first-time experience
5. Logout & account settings

## Epic 2: Character System

_Completed_

1. Display character profile (stats, level, equipment)
2. Display level progress with XP
3. Spend stat points on HP, Strength, Speed, Agility, Mana, and Intelligence
4. Equip compatible items from inventory
5. Calculate displayed stats from base stats, upgrades, and equipment bonuses
6. Equip class skills

## Epic 3: Battle System

_Completed scope_

1. Battle preview and introduction countdown
2. Server-side turn-based battle engine
3. Battle action replay on the client
4. Persisted battle results, rewards, and recovery
5. Daily battle limit (3) with a local-noon reset
6. Level-aware matchmaking with same-day opponent exclusion

## Epic 4: Progression (XP & Stats)

_Completed scope_

1. Award XP from completed battles using the existing level curve
2. Define the MVP combat stat formulas
3. Award gold from battles with level and opponent-difficulty scaling

## Epic 5: Shop & Inventory

_Completed Regular Shop MVP scope. Online Shop deferred._

1. Navigate to the Shop and switch between shop and trade modes
2. Receive six class-compatible Regular Shop offers each day
3. Browse consistent item previews and shared item details
4. Purchase Regular Shop items with gold
5. View owned inventory and sell eligible items

## Epic 6: Backend & Multiplayer

_Completed MVP backend and asynchronous online-play scope._

1. Persist authoritative player, character, battle, inventory, and shop data
2. Expose authenticated battle, shop, and history APIs
3. Match players against eligible offline character snapshots
4. Settle and recover one-sided battle results safely
5. Persist daily battle limits and same-day opponent exclusion
6. Display battle and Regular/Online shop history in Account
