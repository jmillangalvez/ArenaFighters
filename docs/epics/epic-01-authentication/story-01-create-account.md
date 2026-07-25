# Story 1: Create Account

## Description
User can sign up with email/password, Google, or Apple.

## Acceptance Criteria
- User can sign up with email + password
- User can sign up with Google
- User can sign up with Apple
- Validation rules (password min length 6, valid email format)
- Error handling (email already taken, network error, invalid input)
- Loading state during submission
- On success, navigate to character creation screen

## Notes
- Use secure password storage (hashed, no plain text)
- Google/Apple sign-in uses platform-native auth flows