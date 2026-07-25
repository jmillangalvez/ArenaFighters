# Backlog

Each story has acceptance criteria defined before coding.

---

## Epic 1: Authentication & Onboarding
1. Create account (email / google / apple)
2. Login
3. Character creation flow (name + appearance)
4. Tutorial / first-time experience
5. Logout & account settings

## Epic 2: Character System
1. Display character profile (stats, level, equipment)
2. Level up with XP — award stat points
3. Spend stat points on HP, Strength, Speed, Agility, Mana, Intelligence
4. Equip / unequip items from inventory
5. Calculate derived stats from base stats + equipment bonuses
6. Learn & equip skills / spells (passive & active)

## Epic 3: Battle System
1. Random opponent matchmaking — auto-assign a random player's character
2. Auto-battle engine — turn-based combat resolved server-side
3. Battle animation & replay on client
4. Battle results screen (XP earned, gold earned, loot drops)
5. Daily battle limit (3) with reset counter
6. Win/loss tracking on player record

## Epic 4: Progression (XP & Stats)
1. Earn XP from battles — scale XP needed per level
2. Level up grants stat points to distribute
3. Define stat formulas (damage = Strength * multiplier, etc.)
4. Gold earned from battles — scale with level/opponent

## Epic 5: Shop & Inventory
1. Shop UI listing items by category (weapons, shields, boots, etc.)
2. Purchase item with gold
3. Inventory screen — view all owned items
4. Equip / unequip from inventory
5. Item stats affect character derived stats

## Epic 6: Backend & Multiplayer
1. Set up custom Node.js backend (Express + PostgreSQL or MongoDB)
2. User data storage (profile, stats, inventory)
3. API endpoints (auth, battles, shop, profile)
4. Random opponent assignment logic
5. Battle result sync & persistence
6. Daily reset logic for battle limit