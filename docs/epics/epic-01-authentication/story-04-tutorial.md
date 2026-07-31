# Story 4: Tutorial / First-Time Experience

## Description
Players who have just created their first fighter receive a short, one-time introduction that welcomes them, confirms their fighter is ready, and guides them to the arena. The tutorial prepares the player for the core game loop without resolving a battle, awarding rewards, or changing progression.

## Acceptance Criteria
- A player is routed to the tutorial immediately after successfully creating their first character.
- The tutorial clearly welcomes the player and identifies their newly created character by name.
- The tutorial explains, in concise player-facing language, the core first action: enter the arena, choose an opponent, and watch an auto-battle.
- The tutorial presents the player with one clear primary action to continue to the arena or main game experience.
- The primary action has an accessible label and a visible pressed/loading state where navigation is asynchronous.
- The tutorial layout is usable on supported phone screen sizes, respects safe areas, and can be read without content being hidden behind device chrome.
- If the tutorial state cannot be loaded or completed because of a network or unexpected error, the player sees a clear retryable error message and is not left on a blank or blocked screen.
- Completing or dismissing the tutorial records completion for the authenticated character on the backend.
- A character that has completed the tutorial is routed to the main game experience after app relaunch, session restoration, and later logins; the tutorial is not shown again automatically.
- A character that has not completed the tutorial is routed to the tutorial after app relaunch, session restoration, and later logins.
- The completion request is authenticated and a player cannot mark another player’s character tutorial as complete.
- Repeating the completion request is safe and does not create duplicate state, rewards, characters, or progression changes.
- The tutorial does not start a battle, consume one of the daily battle attempts, award XP or gold, alter stats, or grant equipment.
- The tutorial does not require matchmaking, battle animation, or battle-result functionality; those capabilities belong to later epics.

## Notes
- Keep the first-time experience short and skippable only through an explicit “continue” action; no multi-screen walkthrough is required for the MVP.
- The Story 3 temporary tutorial destination should be replaced by this persisted flow.
- The destination after completion may be the existing main game home while the arena and battle stories are still under development.
