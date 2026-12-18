# Sprint 02 proposal - Reader accounts

## Goal

A reader can create an account, sign in, see their own email on the Profile tab and sign out. After sign-out, another reader can use the same phone without seeing the first reader's data.

## Decisions to review

- Start with email and password. Decide how to verify email and recover an account before a public release.
- Use one session per device. The API can end one session without signing the reader out everywhere. Decide how long a session should last.
- Use HTTPS for credentials. Keep the current local HTTP check for testing connectivity with no personal data.

## Work in order

1. **Define the contract.** Agree on the requests and responses for registration, login, current account and logout. Write tests for success, invalid input, duplicate email, wrong credentials and expired sessions.
2. **Build the accounts module.** Keep account rules in plain Python. Add reviewed Tortoise migrations for accounts and sessions. Enforce email uniqueness in PostgreSQL. Keep Ronin's sample routes separate.
3. **Protect credentials.** Use a maintained [password hashing library with Argon2id](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Limit repeated login attempts. Keep passwords and session tokens out of logs. On logout, [end the session on the server](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
4. **Connect the phone.** Extend the shared client. Add registration and login from Profile. Store the session token in [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/). Clear saved credentials and cached account data when the session ends.

## Acceptance checks

- Register a test reader, sign in and reopen the app. Profile shows the correct reader while the session is valid.
- A wrong password shows a clear error. A lost connection allows a retry.
- Sign out and retry the old session. The API rejects it. Sign in as a second reader and confirm no data from the first reader appears.
- Run the migration and account tests on the disposable PostgreSQL service. Check the flow on iOS and Android in both themes.

Catalogue, friends, trading and games stay outside this sprint.
