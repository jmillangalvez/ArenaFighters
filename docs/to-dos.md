# To-Dos

## Matchmaking power formula

The current matchmaking power score is intentionally provisional:

```
Power = HP + Strength
```

Before matchmaking is considered final, define and test a complete power formula that accounts for all relevant combat factors, including Speed, Agility, Mana, Intelligence, skills, cooldowns, equipped-item effects, and class differences. The goal is a match that feels fair in actual battle results, not only on a numerical score.

## Historical battle replay

Battle history now stores and presents outcomes, opponents, dates, and rewards. Add the ability to reopen a historical battle and replay its saved action timeline from the Account section.

## Production backend infrastructure

Before production launch, move the MVP's server-hosted SQLite persistence to infrastructure designed for deployment scale. Define managed database hosting, automated migrations, encrypted backups, recovery testing, connection and concurrency limits, rate limiting, structured logging, monitoring, and a safe path to horizontal API scaling.

## Shop rarity probabilities by level

Define and test the daily Regular Shop rarity probabilities by character-level band. Early fighters (Levels 1-5) should receive no Epic items and only one or two Rare items. Higher bands should progressively increase the chance of Rare and Epic offers while keeping Common gear the most frequent outcome. The final rules must still exclude Legendary and Unique gear from the Regular Shop.

## Frontend project reorganization

Refactor the frontend before further feature growth. `App.js` currently contains application state, routing decisions, screens, shared UI, and styles in one file. Split it into clear, feature-oriented modules while preserving the current player experience.

The reorganization should include:

- A small application root and navigation/state composition layer.
- Separate screen files for authentication, onboarding, home, equipment selection, level-up, battle, and battle summary.
- Shared components for repeated UI such as stat displays, equipment slots, resource bars, buttons, and loading/error states.
- Shared theme, constants, formatting helpers, and API-facing types or data helpers.
- Feature folders where appropriate, so battle logic and UI can evolve independently from character, inventory, and authentication work.
- Focused tests for pure game, progression, and presentation helpers.

## Production error handling

Replace the development-oriented inline error plus Retry text pattern with a consistent player-facing error system.

Define how the product handles network failures, expired sessions, unavailable matchmaking, failed reward sync, server errors, and recoverable actions. The final experience should use clear human language, preserve safe retry actions where useful, avoid exposing technical details, and prevent duplicate actions or rewards. It should also include structured logging and monitoring so production failures can be diagnosed without relying on player reports.

## Dark mode

On the Account page, you can turn on and off the dark mode
