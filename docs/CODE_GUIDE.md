# Code guide for Project 2

The app keeps the class examples' JavaScript/JSX, state hooks, props, array filtering, Expo Router and Zod patterns. Project 2 replaces the mock account and local record controller with HTTP requests and PostgreSQL. Each account starts empty. No startup function inserts mock records.

## Mobile files

| File | Responsibility |
| --- | --- |
| `src/app/_layout.jsx` | Restore-session loading and protected authentication/main routes |
| `src/app/register.jsx` | Name/email/password fields, frontend validation and registration |
| `src/app/login.jsx` | Login form and incorrect-credentials feedback |
| `src/app/(tabs)/today.jsx` | The account's stored daily assignment |
| `src/app/(tabs)/explore.jsx` | Challenge collection, search, combined filters and refresh |
| `src/app/(tabs)/progress.jsx` | Account details, completion counts and logout |
| `src/app/challenge/[id].jsx` | GET one record, completion, edit navigation and delete confirmation |
| `src/app/editor.jsx` | Create/edit forms, server field errors and unsaved drafts |
| `src/context/AppContext.jsx` | Authenticated user/token, API actions and shared challenge state |
| `src/services/api.js` | JSON requests, Bearer header, timeout and structured error handling |
| `src/utils/session.js` | Native JWT storage in Expo SecureStore |
| `src/utils/session.web.js` | Tab-scoped JWT storage for the web platform |
| `src/utils/validation.js` | Frontend Zod form validation |
| `src/constants/theme.js` | Shared ivory, copper, charcoal and feedback colors |
| `src/components/BeatStrip.jsx` | Decorative meter marks for the practice interface |

Screens keep input, filter and modal state locally. Context shares data needed across screens. A successful write updates the collection from the server response and refreshes the daily assignment. A rejected write keeps the previous saved state and displays an error. The API is the source of challenge IDs and completion timestamps.

Context resets records when the account changes. Session identities prevent an earlier account's requests from publishing data after logout or account switching. Data versions and per-ID read tickets prevent a delayed details request from overwriting a later edit or restoring a deleted record. Editor forms initialize once for an account/item and retain drafts during unrelated collection updates.

Native builds resolve `session.js`; Metro resolves `session.web.js` for the browser. Only the token is persisted. User details are checked through `/api/auth/me` on restore. Main records, completion and daily assignments are read from PostgreSQL, never from token storage.

## Backend files

| File | Responsibility |
| --- | --- |
| `backend/src/server.js` | Configuration, database connection and HTTP process |
| `backend/src/app.js` | Express middleware, health route, auth/challenge routers and errors |
| `backend/src/auth.js` | bcrypt registration/login and JWT verification middleware |
| `backend/src/challenges.js` | Private challenge CRUD, completion and daily assignment routes |
| `backend/src/schemas.js` | Strict Zod body, ID and query validation |
| `backend/src/errors.js` | Consistent errors and generic unexpected-error responses |
| `backend/src/db.js` | Prisma client with the PostgreSQL driver adapter |
| `backend/src/config.js` | Environment validation without printing secret values |
| `backend/prisma/schema.prisma` | User, Challenge and DailyAssignment models |
| `backend/prisma/migrations/` | The committed PostgreSQL schema and constraints |

`requireAuth` verifies the JWT algorithm, issuer, audience, expiry and subject, then reads the current user. Record routes query with both the record ID and this authenticated user ID. Foreign records return 404. Body schemas reject ownership fields, so an incoming `ownerId` is not trusted. The daily-assignment composite foreign key also requires its user to own its challenge.

Prisma generates its client into ignored `backend/generated`. It is recreated by installation or `npm run api:generate`; generated files are excluded from Git and the submission ZIP.

## Sources and authorship

The course ZIPs are references for coding patterns. This implementation contains custom AI-assisted application, API and database code. See the README's AI-use statement and [source credits](SOURCE_CREDITS.md). Git signatures verify the published commits, not independent student authorship.
