# DayNote — Remember sign-in update

This is a small backend update for an existing DayNote project. It preserves the database configuration and the Alt+X task completion update.

## Installation

1. Back up or commit any local customizations.
2. Extract this ZIP into the DayNote project root (the folder with package.json). Merge folders and replace server/app.js; add server/session.js and tests/session.test.js. If you customized server/app.js, merge the authentication changes instead of overwriting other custom work.
3. Run:
   ```sh
   npm test
   npm run build
   ```
4. Commit and push:
   ```sh
   git add server/app.js server/session.js tests/session.test.js
   git commit -m "Remember DayNote sign-in across browser restarts"
   git push
   ```
5. Wait for the new Vercel deployment. Open the normal production URL and sign in once with username daynote and your existing DAYNOTE_PASSWORD.

No new environment variables, packages, database migrations, or Prisma schema changes are needed.

## Behavior

After valid first-time Basic authentication, the backend issues a signed, one-year persistent session cookie. This cookie is HttpOnly, SameSite=Strict, and Secure/host-only in hosted environments. The password is not stored in JavaScript-accessible browser storage. Future API requests authenticate with the cookie, including after closing and reopening the browser. Sessions renew automatically during authenticated use within 30 days of expiry.

The same browser and exact website hostname must be used. Private browsing, clearing site cookies, a new device/browser, a year of inactivity, or changing DAYNOTE_PASSWORD can require sign-in again. Changing the password and redeploying invalidates previous tokens. Avoid using the remember-sign-in feature on a shared or untrusted device. If a session cookie is stolen it can be replayed until expiry or password rotation, so keep devices secure.

The stateless token works across Vercel function instances and deployments; no persistent server file or database table is required. Local HTTP development uses a separate non-Secure cookie name on loopback; Vercel uses the HTTPS-only __Host- cookie.

## Verification

After deploying, sign in once, close all browser windows and reopen the same website. A valid remembered cookie should allow synchronization without the native Basic prompt. You can also visit /api/health on the same host and expect {"status":"ok"}.

Tests verify successful sign-in issues a persistent cookie, cookie-only requests are accepted, expiry and invalid signatures are rejected, password rotation invalidates the token, production requires a password, hosted cookies carry security attributes, and cross-origin writes remain blocked. The full test suite and production build passed locally. The user's live Vercel deployment has not been changed or tested by this update.
