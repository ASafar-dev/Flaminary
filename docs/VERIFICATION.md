# Version 2.0.0 verification

Prepared December 16, 2026. Checks ran on Windows with Node.js 24.20.0, Expo SDK 58, Express and real PostgreSQL 17. The browser runtime was Expo web at phone width. Earlier Project 1 reports remain in Git history.

| Check | Status | Evidence and scope |
| --- | --- | --- |
| Frontend unit tests | Passed: 8 tests | `npm test`; form validation, API headers, errors and response handling |
| Backend tests | Passed: 21 tests | 16 real PostgreSQL/HTTP integration tests plus 5 validation/config unit tests |
| Lint | Passed | `npm run lint` |
| Frontend JavaScript/module check | Passed | `npm run typecheck`; allowJs true, checkJs false |
| Backend parsing and Prisma schema | Passed | 11 authored JavaScript files; Prisma generation/import and schema validation |
| Frontend dependency audit | Passed: 0 vulnerabilities | `npm audit` |
| Backend dependency audit | Passed: 0 vulnerabilities | `npm audit --prefix backend` |
| Expo doctor | Passed: 20 of 20 | Dependency/configuration checks |
| Dependency alignment | Passed | `npx expo install --check` |
| Web production export | Passed | Production Expo JavaScript bundle |
| iOS production export | Passed | Native JavaScript/Hermes bundle, not device execution |
| Android production export | Passed | Native JavaScript/Hermes bundle, not device execution |
| Expo Go iOS manifest | Passed | SDK 58.0.0, runtime exposdk:58.0.0, app 2.0.0 |
| Browser workflows | Passed: 19 workflows | Chromium 159.0.8154.6, 390 by 844, zero page errors; [results](ui-results.json) |
| Source ZIP and commit comparison | Recorded with release | Tag v2.0.0 and every committed file compared byte-for-byte |
| Commit signatures | Recorded with release | Every published main-history commit checked through GitHub verification metadata |

## Real backend coverage

The API tests use a separate local `flaminary_test` database and a random schema. They apply the committed SQL, exercise real Express requests and Prisma queries, then remove only their own schema. The app database is not reset or seeded by this harness.

Coverage includes registration, actual bcrypt hashes, public user fields, duplicate emails, incorrect credentials, valid/expired/forged/wrong-purpose tokens, deleted users, strict Zod body/query/ID validation, JSON and origin errors, CRUD, completion idempotency, daily assignments and generic unexpected-error responses.

Two accounts receive private collections. B receives 404 for A's valid record ID through GET, PUT, completion PATCH and DELETE, while A's original record remains unchanged. The composite assignment foreign key prevents one user's assignment from referencing another user's challenge. Concurrent daily requests produce one assignment. Deleting assigned records clears their references, and deleting all records remains empty through fresh Prisma and HTTP processes.

## Browser coverage

The 19 recorded workflows cover real registration and an initially empty account, invalid and successful login, create-form validation and failed requests, create/details/edit/cancel, completion/undo/progress, combined search/filters, stored-session reload, API process restart, two accounts, foreign detail/editor URLs, and unauthorized API requests.

They also check late GET responses after edits/deletes, an old account's delayed response after switching accounts, delete cancellation and failure, empty collections after restart, signed expired JWTs, temporary server outages, offline retry/logout and protected URLs/Back navigation. The test API was restarted five times. No browser runtime errors occurred.

Screenshots include the eight main screens, no results, delete confirmation, an empty collection and request-failure feedback. Their source is the actual browser app connected to the local API.

## Runtime limits and submission evidence

Physical iPhone and Android runtime testing was not performed. Native exports and the Expo Go manifest verify packaging/configuration, not execution on a device. The student should identify the platform used in their own recording.

JWT persistence uses native SecureStore and web sessionStorage. Main records, completion and assignments remain in PostgreSQL. A new account or an intentionally emptied account receives no automatic mock data.

The source ZIP excludes installed dependencies, `.expo`, actual environment files, `.git`, generated Prisma Client files and local videos. It includes the frontend/backend source and locks, configuration templates, Prisma schema/migration, diagrams and screenshots. The adjacent release record contains the final full SHA, checksums, per-file comparisons, signature results and the fresh-extraction installation outcome.

The student records the Project 2 video. The [recording guide](DEMO_SCRIPT.txt) covers all nine required flows and the brief code explanations. No new video is supplied with this release.
