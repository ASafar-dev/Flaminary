# Flaminary Project 2

Flaminary is a drum practice app with private accounts and a PostgreSQL database. I create fill or groove exercises, choose kit restrictions, mark practice complete, and return to a saved daily assignment. Version 2.1.0 uses ivory backgrounds, copper controls and charcoal practice panels. Tempo, meter and kit restrictions are easier to scan, while the Express, Prisma, bcrypt and JWT workflow remains.

## Submitted version and source

Submitted commit reference: **[v2.1.0](https://github.com/ASafar-dev/Flaminary/commit/v2.1.0)**, the submission tag. Resolve its full commit ID with `git rev-parse v2.1.0`. The [release record](https://github.com/ASafar-dev/Flaminary/releases/download/v2.1.0/Flaminary-v2.1.0-release.json) contains the full SHA and archive checksums. The source ZIP is exported from this exact tag and compared with every committed file.

- [Frontend source](https://github.com/ASafar-dev/Flaminary/tree/v2.1.0): root package and `src/`.
- [Backend source](https://github.com/ASafar-dev/Flaminary/tree/v2.1.0/backend): separate `backend/` package.
- [API methods, responses and permission checks](docs/API.md).
- [Database relationship diagram and models](docs/DATABASE.md).
- [Screen flow](docs/SCREEN_FLOW.txt).
- [Screenshots](docs/screenshots) and [verification results](docs/VERIFICATION.md).
- [Guide for the student's own video](docs/DEMO_SCRIPT.txt).

The repository is private. Grant the assessor repository access before submitting the links. No new demonstration video is included; the student records it.

## Requirements

Use Node.js 24.12 or newer within Node 24, npm, and PostgreSQL. The tested Node version is recorded in the verification report. Prisma's generated `.mts` client runs through Node's native type stripping. Frontend and backend authored files use JavaScript/JSX.

The included Docker Compose service supplies local PostgreSQL 17. An existing PostgreSQL installation is also supported by changing `DATABASE_URL`; Docker is optional. Keep the app database separate from other projects.

## Configure and start the backend

Run these commands from the repository root. PowerShell and POSIX shells both support `cp`.

```sh
cp backend/.env.example backend/.env
```

Edit `backend/.env` before starting. Set:

- `POSTGRES_PASSWORD` to a new local database password. A generated hexadecimal value avoids URL-encoding problems.
- `DATABASE_URL` to the same PostgreSQL user, password, host, port and database. For Compose, use user `flaminary`, host `127.0.0.1`, port `5434`, database `flaminary`, and the same password as `POSTGRES_PASSWORD`.
- `JWT_SECRET` to a separate random secret of at least 32 characters. The placeholder is rejected.
- `PORT=3001`, `HOST=0.0.0.0`, and the allowed browser origins in `CORS_ORIGINS`.

Generate each secret separately, copying its result only into the ignored environment file:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Start Docker Desktop if using Compose, then prepare the database and API:

```sh
npm ci --prefix backend
npm run db:up
npm run api:generate
npm run api:migrate
npm run api:start
```

`npm ci --prefix backend` also generates Prisma Client through `postinstall`. `api:generate` is the explicit regeneration command after schema changes. `api:migrate` applies the committed SQL migration using `prisma migrate deploy`. It does not seed accounts or exercises. With an existing PostgreSQL server, create the database yourself and omit `db:up`.

Check `http://localhost:3001/api/health`. A working API and database return `{"data":{"status":"ok"}}`. Keep this terminal running. The API listens on all interfaces for a physical device; PostgreSQL's Compose port is bound to the computer's loopback interface.

## Configure and start Expo

In another terminal at the repository root:

```sh
cp .env.example .env
npm ci
```

Set only the public API address in the root `.env`:

| Test environment | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Browser on the backend computer | `http://localhost:3001/api` |
| iOS simulator on the backend computer | `http://localhost:3001/api` |
| Android emulator | `http://10.0.2.2:3001/api` |
| Physical iPhone or Android phone | `http://YOUR_COMPUTER_LAN_IP:3001/api` |

Keep `/api` at the end. For a phone, use the same Wi-Fi as the computer and its actual LAN IPv4 address, such as the IPv4 address shown by `ipconfig` on Windows. `localhost` on a phone refers to the phone. Allow the Node server through the computer's firewall on the private network. Open `http://YOUR_COMPUTER_LAN_IP:3001/api/health` in the phone's browser first to check connectivity.

```sh
npx expo start --clear --go
```

Scan the new QR code using the Expo Go version compatible with SDK 58, or press `w` for Expo web. Reload the app after changing `EXPO_PUBLIC_API_URL`. A tunnel for Metro does not automatically expose the Express server; the API address still needs to be reachable from the phone.

Root environment variables beginning with `EXPO_PUBLIC_` are visible in the app bundle. Never put a database connection string or JWT secret there. Backend credentials belong only in `backend/.env`.

## Create accounts and use the app

There are no predefined login credentials or automatic mock records. Select **Create account**, enter a name, a new email address and a password, then submit. Names require 2 to 80 characters; passwords require at least 8 characters and at most 72 UTF-8 bytes. Registration signs in the new account.

Create a second account with a different email to test permissions. Each account starts empty and sees only its own exercises. Add a challenge, open its details, edit or delete it, search/filter the list, and mark practice complete. Today stores an assignment for the account and date. Deleting every challenge leaves an empty database-backed collection after reload or restart.

Context shares the authenticated user, JWT, collection and actions. Screens keep their own form values and filters. Protected requests send `Authorization: Bearer TOKEN`. Native token persistence uses Expo SecureStore; the web version uses tab-scoped sessionStorage. Closing a browser tab requires signing in again. Passwords are never saved by the app.

Logout clears Context immediately and removes the stored token. The API's signed access token expires after one hour. A protected HTTP 401 clears the expired session. Restarting a backend process does not delete accounts, challenges, completion dates or assignments; PostgreSQL is their source of truth.

## Tests and persistence checks

```sh
npm test
npm run lint
npm run typecheck
npx expo-doctor
npx expo install --check
npm run check --prefix backend
npm run db:validate --prefix backend
```

For real API integration tests, create a separate local database once:

```sh
docker compose --env-file backend/.env exec -T db createdb -U flaminary flaminary_test
```

Set `TEST_DATABASE_URL` in `backend/.env` to the same local server with database name `flaminary_test`, then run:

```sh
npm run api:test
```

The integration harness refuses non-local hosts or another database name. It creates a random test schema, applies the migration there, and removes only that schema afterward. It does not reset the application database. Tests cover two accounts, password hashing, validation, tokens, ownership, CRUD, completion, daily assignments, empty collections and errors. If the test database already exists, omit its creation command.

For a manual restart check, add and edit a challenge as account A, mark it complete, stop the API, restart it, and reload the app. Sign in again if needed. Confirm the saved title, tempo and completion remain. Repeat after deleting every challenge. Sign in as B and use the API checks in [API.md](docs/API.md) to confirm a foreign record ID returns 404 without changing A's data.

Native JavaScript export commands are `npx expo export --platform ios` and `npx expo export --platform android`. These verify bundling and do not establish physical-device execution. See the verification report for the actual tested platform and Expo environment.

## Features and limits

Implemented: database-backed registration/login, private challenge CRUD, search and combined filters, saved daily assignments, completion/progress, protected routes, server and client validation, loading/retry/empty/success/error feedback, and account-specific state reset.

The backend runs locally and is not deployed. Development HTTP is intended for the local test network. There is no password reset, email verification, refresh-token system, social login, shared challenge feed, audio grading or offline record editing. Completion is self-reported, and suggested minutes are not measured practice time. Old Project 1 device data is not imported into a new account. Request errors keep the previous saved state; a retry fetches the database state.

The root TypeScript command checks JavaScript parsing and module resolution with `allowJs` enabled and `checkJs` disabled. It is not full JavaScript static type checking. Native runtime testing is reported separately from exports.

## Sources and AI-use statement

The supplied MyTasks and session ZIPs informed the JavaScript/JSX, hooks, props, arrays, Expo Router and Zod patterns. The earlier project is retained in Git history. The original MIT notice remains in [LICENSE](LICENSE), with details in [source credits](docs/SOURCE_CREDITS.md).

AI assisted with writing and adapting the mobile app, backend, challenge examples, tests and documentation. The student records the demonstration in their own voice.

Installed dependencies, `.expo`, actual environment files, `.git`, generated Prisma Client files and local videos are excluded from the source ZIP. Required source, assets, both package lock files, configuration templates, migration and Prisma schema are included.
