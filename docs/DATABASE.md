# Flaminary database

PostgreSQL stores accounts, each account's private challenges, and dated challenge assignments. Prisma defines the models and relations, generates the query client, and applies the committed migration. A new database contains no mock accounts or challenges. Registration creates one user with an empty collection.

![Database relationships](DATABASE_DIAGRAM.svg)

## Relationships

```text
User 1 ---------------- 0..many Challenge
     id                    ownerId -> User.id

User 1 ---------------- 0..many DailyAssignment
     id                    userId -> User.id

Challenge 1 ----------- 0..many DailyAssignment
     (id, ownerId)          (challengeId, userId) -> (id, ownerId)
```

Each challenge has exactly one owner. Each daily assignment belongs to exactly one user and one challenge. The composite challenge relation requires the assignment's user to be the challenge's owner. It prevents a daily assignment from pointing at another account's challenge even if application code submits an incorrect pair of IDs.

## User

| Column | PostgreSQL type | Rule |
| --- | --- | --- |
| `id` | UUID | Primary key; Prisma supplies its UUID default |
| `name` | VARCHAR(80) | Required; the API trims it and requires at least 2 characters |
| `email` | VARCHAR(254) | Required, unique index; the API trims and lowercases it |
| `passwordHash` | VARCHAR(60) | Required bcrypt hash with cost 12; not returned by the API |
| `createdAt` | TIMESTAMPTZ(3) | Required, defaults to the database's current time |

The API never stores a plaintext password. It returns only `id`, `name` and `email` in a public user object. The unique email index rejects duplicate values, and registration maps that conflict to HTTP 409.

## Challenge

| Column | PostgreSQL type | Rule |
| --- | --- | --- |
| `id` | UUID | Primary key; Prisma supplies its UUID default |
| `ownerId` | UUID | Required foreign key to `User.id` |
| `title` | VARCHAR(70) | Required; API length 3 to 70 after trimming |
| `description` | VARCHAR(600) | Required; API length 20 to 600 after trimming |
| `category` | `ChallengeCategory` enum | `Fill` or `Groove` |
| `difficulty` | `ChallengeDifficulty` enum | `Beginner`, `Intermediate` or `Advanced` |
| `kitPieces` | TEXT[] | Required; 1 to 7 supported kit pieces |
| `restrictions` | VARCHAR(300) | Required; API length 10 to 300 after trimming |
| `bpm` | INTEGER | Required; database CHECK from 40 to 240 |
| `timeSignature` | VARCHAR(3) | Required; database CHECK for `4/4`, `3/4`, `6/8` or `7/8` |
| `minutes` | INTEGER | Required; database CHECK from 5 to 45 |
| `createdAt` | TIMESTAMPTZ(3) | Required, defaults to the database's current time |
| `completedAt` | TIMESTAMPTZ(3), nullable | A server completion timestamp, or null while unfinished |
| `isCustom` | BOOLEAN | Required, defaults to true; all current API-created challenges are private user records |

The migration checks the kit array's size and allowed values. Server Zod validation also rejects repeated kit pieces, trims text, and enforces the form's minimum lengths. PostgreSQL constraints and API validation serve different parts of the same data rules.

`ownerId` comes from the authenticated user, not from the submitted form. The public challenge response omits `ownerId`. Reads and changes still match both `id` and `ownerId` on the server.

The model has a composite unique key on `(id, ownerId)`, used by the ownership-preserving daily-assignment foreign key. It also has an index on `(ownerId, createdAt)` for account-scoped collection queries.

## DailyAssignment

| Column | PostgreSQL type | Rule |
| --- | --- | --- |
| `userId` | UUID | Required foreign key to `User.id`; part of the primary key |
| `date` | VARCHAR(10) | Part of the primary key; the API validates a real `YYYY-MM-DD` calendar date |
| `challengeId` | UUID | Required; paired with `userId` in the composite challenge foreign key |

The primary key `(userId, date)` permits one assignment per account per date. An index on `(challengeId, userId)` supports the composite relation. `date` is a validated date string, not a PostgreSQL DATE column.

The app sends its local date. The server returns an existing assignment or selects and stores one from that user's challenges. With more than one available challenge, a new assignment avoids the most recent earlier assignment. An empty collection produces no assignment and returns null.

Assignment creation runs in a serializable transaction. The API retries a concurrent assignment or related constraint conflict up to three total attempts. This keeps two concurrent requests from creating two assignments for the same user and date.

## Deletion and persistence

All three foreign-key relations use `ON DELETE CASCADE`:

- Deleting a challenge deletes its daily assignments. Its completion timestamp is on the same row and is removed with it.
- Deleting a user at the database level deletes that user's challenges and daily assignments. There is no account-delete API endpoint in this version.
- A later Today request can choose another remaining challenge. Deleting every challenge leaves the account empty after reload and another sign-in.

Challenge data does not depend on AsyncStorage. Native SecureStore or browser sessionStorage holds the JWT used to restore a session; PostgreSQL holds the records. Signing out clears the current client account state and token, and does not delete database rows.

## Schema and migrations

Source files:

- [Prisma schema](../backend/prisma/schema.prisma)
- [Initial SQL migration](../backend/prisma/migrations/202612120001_initial/migration.sql)
- [Prisma configuration](../backend/prisma.config.mjs)
- [Prisma client and PostgreSQL adapter](../backend/src/db.js)
- [Server queries and transactions](../backend/src/challenges.js)

The backend pins Prisma and its PostgreSQL adapter to version 7.10.1. Prisma uses the `postgresql` provider and the `@prisma/adapter-pg` driver adapter. `DATABASE_URL` is read from backend configuration. The generator writes an ESM client as `.mts` files under `backend/generated/prisma`; those generated files are excluded from Git and recreated by installation or `npm run generate`. The backend uses Node.js 24.12 or later within version 24 to load this generated client.

From the `backend` folder, after setting its local environment and creating the database:

```sh
npm ci
npm run db:validate
npm run db:migrate
npm run db:status
```

The migration creates the three tables, enums, indexes, CHECK constraints and foreign keys. It does not seed records. Use the API or app to create accounts and challenges. Keep migration files under version control; do not commit database credentials, access tokens or generated Prisma output.

The [API guide](API.md) lists the request bodies, server validation and two-account ownership checks. Actual verification results belong in [VERIFICATION.md](VERIFICATION.md).
