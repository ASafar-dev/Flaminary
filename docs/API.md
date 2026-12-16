# Flaminary API

The Express API stores registered accounts and private drum challenges in PostgreSQL through Prisma. A new account has an empty collection. Registration, login and list loading do not insert mock challenges.

Run the backend using the setup in [the README](../README.md). The local API base is `http://localhost:3001/api`. Set the Expo app's `EXPO_PUBLIC_API_URL` to the reachable API base, including `/api`. A phone needs the computer's reachable network address. The API base is public configuration; the database password and JWT signing secret stay in the backend environment.

## Requests and responses

Send JSON request bodies with `Content-Type: application/json`. Protected endpoints also require:

```http
Authorization: Bearer TOKEN_A
```

`TOKEN_A` is a placeholder for an access token returned by registration or login. It is not a built-in credential.

Successful responses have a `data` property:

```json
{"data":{"challenges":[]}}
```

Unsuccessful responses have an `error` property:

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Check the submitted fields.",
    "fields": {"title": "Use at least 3 characters for the title."}
  }
}
```

`fields` is present when there are field errors. The frontend request helper returns `payload.data` on success and exposes the HTTP status, error code and field errors on failure. A network failure or 15-second client timeout has no HTTP response; the frontend reports a connection or timeout message.

## Endpoint map

Paths below are relative to `/api`.

| Method | Path | Authentication | Success | Response inside `data` |
| --- | --- | --- | --- | --- |
| GET | `/health` | Public | 200 | `{ "status": "ok" }` after a database check |
| POST | `/auth/register` | Public | 201 | `{ "user": {...}, "token": "..." }` |
| POST | `/auth/login` | Public | 200 | `{ "user": {...}, "token": "..." }` |
| GET | `/auth/me` | Bearer token | 200 | `{ "user": {...} }` |
| GET | `/challenges` | Bearer token | 200 | `{ "challenges": [...] }`, only the current user's records |
| GET | `/challenges/today?date=YYYY-MM-DD` | Bearer token | 200 | `{ "challenge": {...} or null, "date": "YYYY-MM-DD" }` |
| GET | `/challenges/:id` | Bearer token | 200 | `{ "challenge": {...} }` |
| POST | `/challenges` | Bearer token | 201 | `{ "challenge": {...} }` |
| PUT | `/challenges/:id` | Bearer token | 200 | `{ "challenge": {...} }` |
| PATCH | `/challenges/:id/completion` | Bearer token | 200 | `{ "challenge": {...} }` |
| DELETE | `/challenges/:id` | Bearer token | 200 | `{ "id": "deleted-uuid" }` |

The collection endpoint accepts no search or filter query parameters. Search, type and status filters run in the app over the authenticated collection. Unexpected query parameters are rejected. The Today endpoint accepts only its required `date` query parameter.

## Accounts and tokens

Register with:

```json
{
  "name": "Account A",
  "email": "account-a@example.com",
  "password": "REPLACE_WITH_YOUR_PASSWORD"
}
```

The name is trimmed and must contain 2 to 80 characters. Email is trimmed, converted to lowercase, validated and limited to 254 characters. A password needs at least 8 characters and at most 72 UTF-8 bytes. Passwords are not trimmed.

Login accepts only `email` and `password`. Both endpoints return a public user containing `id`, `name` and `email`. They do not return the password or password hash. There is no predefined demo account; create an account before signing in.

The server hashes passwords using bcrypt with cost 12. It signs one-hour JWT access tokens using HS256, issuer `flaminary-api`, audience `flaminary-mobile`, and the user's UUID as `sub`. Protected requests verify the signature, expiry and expected claims, then check that the user still exists in the database.

The native app saves the token with Expo SecureStore. The web app uses `sessionStorage`: a browser reload can restore a valid session; closing the tab clears that browser session. The app restores the account through `/auth/me`, then loads the collection and daily assignment. A 401 response clears the current local session. PostgreSQL retains the account's challenges.

Logout clears the client's stored token and account state. There is no `/auth/logout` or token-revocation endpoint. An already copied access token remains valid until it expires, provided its account still exists.

## Challenge JSON

POST and PUT require the complete editable body:

```json
{
  "title": "Two-tom practice",
  "description": "Create a one-bar fill using rack tom, floor tom and kick. Play it after three bars of a steady groove.",
  "category": "Fill",
  "difficulty": "Beginner",
  "kitPieces": ["kick", "rack-tom", "floor-tom"],
  "restrictions": "Use only rack tom, floor tom and kick. Leave at least one eighth-note rest.",
  "bpm": 85,
  "timeSignature": "4/4",
  "minutes": 10
}
```

| Field | Server rule |
| --- | --- |
| `title` | Trimmed string, 3 to 70 characters |
| `description` | Trimmed string, 20 to 600 characters |
| `category` | `Fill` or `Groove` |
| `difficulty` | `Beginner`, `Intermediate` or `Advanced` |
| `kitPieces` | 1 to 7 distinct values: `kick`, `snare`, `rack-tom`, `floor-tom`, `hi-hat`, `ride`, `crash` |
| `restrictions` | Trimmed string, 10 to 300 characters |
| `bpm` | JSON integer, 40 to 240 |
| `timeSignature` | `4/4`, `3/4`, `6/8` or `7/8` |
| `minutes` | JSON integer, 5 to 45 |

The API uses strict Zod objects. Extra fields such as `id`, `ownerId`, `isCustom`, `createdAt` or `completedAt` are rejected. PUT is a full update, not a partial update. The completion endpoint accepts only a JSON boolean:

```json
{"completed":true}
```

`true` records a server timestamp if the challenge was unfinished. Repeating `true` keeps an existing completion timestamp. `false` clears it. Completion is self-reported; there is no audio analysis or stopwatch.

A returned challenge contains the editable fields plus `id`, `createdAt`, nullable `completedAt`, and `isCustom`. Dates are serialized as ISO timestamps. Current API-created records have `isCustom: true`. `ownerId` is assigned from the authenticated account and is not included in the public challenge response.

## Ownership and daily assignments

Every list query filters by the authenticated user's ID. Individual reads, updates, completion changes and deletes match both the record ID and that owner ID. A valid UUID belonging to another account returns the same 404 response as a nonexistent record. A malformed UUID returns 400. Changing a route ID or bypassing a form does not grant access.

The app supplies its local calendar date to the Today endpoint. The server validates the date, saves at most one assignment per user and date, and reuses that assignment on later requests. If there is more than one available challenge, a new assignment avoids the most recent earlier assignment. An empty collection returns `challenge: null`. Deleting a challenge also deletes its assignments; the next Today request selects from the remaining records or returns null.

The database also requires each assignment's `(challengeId, userId)` to match a challenge's `(id, ownerId)`. See [the schema explanation](DATABASE.md) and [relationship diagram](DATABASE_DIAGRAM.svg).

## Status and error codes

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `INVALID_INPUT` | A body, query or route parameter fails Zod validation; may include field errors |
| 400 | `INVALID_JSON` | The request body is not valid JSON |
| 401 | `INVALID_CREDENTIALS` | Validly formatted login fields do not match an account |
| 401 | `AUTH_REQUIRED` | The protected request has no usable Bearer header |
| 401 | `AUTH_INVALID` | Token verification fails, the token has expired, or its user no longer exists |
| 403 | `ORIGIN_NOT_ALLOWED` | The browser Origin is outside the configured CORS allowlist |
| 404 | `CHALLENGE_NOT_FOUND` | No challenge with this ID belongs to the current account |
| 404 | `NOT_FOUND` | No matching API endpoint |
| 409 | `EMAIL_IN_USE` | Registration tries to reuse an existing normalized email address |
| 413 | `BODY_TOO_LARGE` | JSON body exceeds the configured 32 KB limit |
| 500 | `INTERNAL_ERROR` | An unexpected server or database error; internal details are not returned |

## HTTP checks with two accounts

These are PowerShell 7 examples. Start the backend, create two different accounts through registration, and obtain each account's token through registration or login. Replace `TOKEN_A` and `TOKEN_B` with those tokens locally. Keep actual token values out of shared documentation and recordings.

Choose one record setup. For a standalone API check, run the POST below and use its returned UUID. For the recording guide, account A already created a record in the app: skip that POST and set `$idA = 'CHALLENGE_ID_A'` to its valid UUID from the detail URL or A's collection response. Running both setups creates two records and would change the later empty-collection demonstration.

```powershell
$apiUrl = 'http://localhost:3001/api'
$headersA = @{ Authorization = 'Bearer TOKEN_A' }
$headersB = @{ Authorization = 'Bearer TOKEN_B' }
$challenge = @{
    title = 'Two-tom practice'
    description = 'Create a one-bar fill using rack tom, floor tom and kick.'
    category = 'Fill'
    difficulty = 'Beginner'
    kitPieces = @('kick', 'rack-tom', 'floor-tom')
    restrictions = 'Use only rack tom, floor tom and kick. Leave one eighth-note rest.'
    bpm = 85
    timeSignature = '4/4'
    minutes = 10
}

# Standalone API check only: create A's record and save the returned UUID.
# For the app recording, skip these two lines and use its existing CHALLENGE_ID_A.
$created = Invoke-RestMethod -Method Post -Uri "$apiUrl/challenges" -Headers $headersA -ContentType 'application/json' -Body ($challenge | ConvertTo-Json)
$idA = $created.data.challenge.id

# Account B's new collection is empty even though A has a record.
Invoke-RestMethod -Method Get -Uri "$apiUrl/challenges" -Headers $headersB

# A's valid UUID, not an invented malformed ID, tests all four ownership paths.
$attempts = @(
    @{ Method = 'Get'; Path = "/challenges/$idA"; Body = $null },
    @{ Method = 'Put'; Path = "/challenges/$idA"; Body = $challenge },
    @{ Method = 'Patch'; Path = "/challenges/$idA/completion"; Body = @{ completed = $true } },
    @{ Method = 'Delete'; Path = "/challenges/$idA"; Body = $null }
)
foreach ($attempt in $attempts) {
    $request = @{
        Method = $attempt.Method
        Uri = "$apiUrl$($attempt.Path)"
        Headers = $headersB
        SkipHttpErrorCheck = $true
    }
    if ($null -ne $attempt.Body) {
        $request.ContentType = 'application/json'
        $request.Body = $attempt.Body | ConvertTo-Json
    }
    $response = Invoke-WebRequest @request
    [PSCustomObject]@{ Method = $attempt.Method; Status = $response.StatusCode; Error = $response.Content }
}
# Expected: four 404 responses, each with CHALLENGE_NOT_FOUND.

# Account A can still open the unchanged record after B's denied attempts.
Invoke-RestMethod -Method Get -Uri "$apiUrl/challenges/$idA" -Headers $headersA

# Bypassing frontend validation still fails on the server.
$invalid = $challenge.Clone()
$invalid.bpm = 0
$response = Invoke-WebRequest -Method Post -Uri "$apiUrl/challenges" -Headers $headersA -ContentType 'application/json' -Body ($invalid | ConvertTo-Json) -SkipHttpErrorCheck
$response.StatusCode
$response.Content
# Expected: 400 INVALID_INPUT, including a bpm field error.

# Supplying an ownership field is rejected instead of assigning another owner.
$forged = $challenge.Clone()
$forged.ownerId = 'USER_ID_A'
$response = Invoke-WebRequest -Method Post -Uri "$apiUrl/challenges" -Headers $headersB -ContentType 'application/json' -Body ($forged | ConvertTo-Json) -SkipHttpErrorCheck
$response.StatusCode
$response.Content
# Expected: 400 INVALID_INPUT because ownerId is an unexpected field.

# Missing or invalid authentication does not open a private record.
(Invoke-WebRequest -Uri "$apiUrl/challenges/$idA" -SkipHttpErrorCheck).StatusCode
(Invoke-WebRequest -Uri "$apiUrl/challenges/$idA" -Headers @{ Authorization = 'Bearer not-a-valid-jwt' } -SkipHttpErrorCheck).StatusCode
# Expected: 401, then 401.
```

The expected results describe the implementation contract. Record the actual test results and environment in [VERIFICATION.md](VERIFICATION.md).

## Source files

- [Express routes and middleware](../backend/src/app.js)
- [Registration, bcrypt and JWT authentication](../backend/src/auth.js)
- [Challenge CRUD, ownership and Today](../backend/src/challenges.js)
- [Server Zod schemas](../backend/src/schemas.js)
- [Error response mapping](../backend/src/errors.js)
- [Frontend API request helper](../src/services/api.js)
- [Account state and session guards](../src/context/AppContext.jsx)
