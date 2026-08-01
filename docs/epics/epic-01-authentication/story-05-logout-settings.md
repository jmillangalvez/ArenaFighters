# Story 5: Logout & Account Settings

## Description
Authenticated players can view basic account information and securely sign out of Arena Fighters from a simple account settings screen.

## Acceptance Criteria
- An authenticated player can open account settings from the main game experience.
- Account settings show the signed-in email address and the current character name when one exists.
- The account settings screen provides one clear, accessible action to sign out.
- Signing out removes the stored session token from secure device storage and returns the player to the sign-in screen.
- After sign-out, closing and reopening the app does not restore the prior authenticated session.
- Sign-out does not delete or modify the user account, character, tutorial-completion state, progression, or other game data.
- If clearing the local session fails unexpectedly, the player sees a clear retryable error and remains signed in.
- The sign-out action has a loading state that prevents duplicate requests or repeated taps while it is in progress.
- A player who signs in again with the same account receives their existing character and the correct persisted tutorial state.
- Account settings are available after the tutorial is completed and do not bypass character creation or the first-time tutorial routing rules.
- The screen respects device safe areas and remains usable on supported phone screen sizes.
- Email/password changes, password reset, linked-provider management, account deletion, and server-side token revocation are out of scope for this MVP story.

## Notes
- Logout is a local secure-token removal for the current device; the backend JWT naturally expires according to its existing lifetime.
- No sensitive credentials, provider tokens, or password data should be displayed in account settings.
