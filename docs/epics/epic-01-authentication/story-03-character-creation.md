# Story 3: Character Creation Flow

## Description
Authenticated players without a character can create their first arena fighter by choosing a name and a starter appearance.

## Acceptance Criteria
- An authenticated player with no character is automatically routed to character creation after account creation, login, or session restoration.
- A player can enter a character name and choose from the available starter appearance options.
- The selected appearance is shown in a clear preview before the player confirms creation.
- Character name is required, trimmed, and must be between 3 and 20 characters after trimming.
- Character name may contain letters, numbers, spaces, underscores, and hyphens only.
- A name that is already in use is rejected with a clear, actionable error message.
- Invalid names show inline validation feedback and cannot be submitted.
- Starter appearance selection is required; a valid default may be preselected.
- A loading state is shown while the character is created and prevents duplicate submissions or changes to the selected options.
- Network and unexpected server errors show a clear retryable error message without discarding the entered name or selected appearance.
- On success, the backend creates exactly one character linked to the authenticated user and persists the name and appearance choices.
- The new character receives only the initial/default progression values; stat distribution, equipment, skills, XP, and gold are out of scope for this story.
- On success, the player is routed to the first-time tutorial.
- After character creation, app relaunch and future logins skip character creation and route the player to the main game experience.
- A player cannot create a second character through this flow.

## Notes
- Starter appearance is represented by predefined option identifiers, not uploaded user images.
- Character-name moderation and name changes are out of scope for this story.
- The tutorial destination is implemented in Story 4.
