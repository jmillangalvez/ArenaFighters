# Story 2: Login

## Description
Registered users can sign in with email/password, Google, or Apple and resume their account securely.

## Acceptance Criteria
- User can log in with a registered email address and the correct password.
- User can log in with the Google account previously used to create their account.
- User can log in with the Apple account previously used to create their account.
- Email input is trimmed and must use a valid email format before email/password login is submitted.
- Password is required before email/password login is submitted.
- Incorrect email/password credentials show one clear, generic error message and do not reveal whether an email address is registered.
- A cancelled Google or Apple sign-in returns the user to the login screen without creating a session or showing a misleading failure.
- Invalid, expired, or unverified provider credentials are rejected by the backend and show a clear sign-in error.
- Network and unexpected server errors show a clear retryable error message.
- A loading state is shown during every sign-in request and prevents duplicate submissions.
- On successful authentication, the session token is stored securely on the device; passwords and provider identity tokens are not stored.
- On successful authentication, the user is routed to character creation when they do not yet have a character; otherwise, they are routed to the main game experience.
- A signed-in user remains authenticated after closing and reopening the app until they explicitly log out or the session expires.

## Notes
- Email/password verification happens on the backend using the stored password hash; plaintext passwords are never stored.
- Google and Apple sign-in use their platform-native auth flows, with provider identity tokens verified on the backend.
- Password reset and account recovery are out of scope for this story.
