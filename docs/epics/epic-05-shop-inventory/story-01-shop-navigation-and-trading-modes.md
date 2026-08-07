# Story 1: Shop Navigation and Trading Modes

## Description

Players can reach the Shop from the persistent main navigation and move between the available shop and transaction modes without losing their current context.

## Acceptance Criteria

- The main navigation contains Social, Shop, Home, Tournament, and Account destinations.
- Home is the central and visually larger navigation action.
- The active destination has a subtle visual indicator.
- Opening Shop displays the player's current gold balance.
- The Shop contains a two-row control for Regular Shop / Online Shop and Buy / Sell.
- The two rows are presented as one visually consistent module with matching internal spacing.
- Switching between Buy and Sell keeps the player inside the selected shop.
- Completing a sale returns the player to the Sell mode rather than resetting to Buy.
- Online Shop is unavailable below Level 5 and communicates the Level 5 requirement.
- Online Shop currently displays a placeholder; no player-to-player transactions are available in this epic.
