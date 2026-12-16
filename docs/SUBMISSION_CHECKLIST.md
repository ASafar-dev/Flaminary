# Project 2 submission checklist

## Source and configuration

- Frontend and backend are in the same accessible repository, with clear links to each in the README.
- Submission tag `v2.1.0` identifies the final commit. The release record supplies its full SHA and checksums.
- Source ZIP matches that committed tree and includes both package files and lock files, Expo assets/configuration, Express source, Prisma schema/migration and environment templates.
- Installed dependencies, `.expo`, actual `.env` files, `.git`, generated Prisma Client and local videos are excluded.
- Actual passwords, database URLs with credentials and signing secrets remain in ignored local configuration.
- Grant the assessor access if the repository remains private.

## Running the project

- Follow README instructions from a fresh extraction.
- Configure PostgreSQL and a separate JWT secret, generate Prisma Client, and apply the migration.
- Start the API and check `/api/health`.
- Configure the frontend API address for the chosen device or emulator, including `/api`.
- Record the actual platform and Expo environment used for runtime testing.

## Application review

- Register account A, including an invalid attempt, and confirm the new account starts empty.
- Show incorrect and successful login.
- Create, list, view, edit, cancel an edit and delete challenges through the app.
- Combine search and filters, including a search with no results.
- Mark completion/unfinished and check Today and My progress.
- Restart the app and backend, then verify edited records, completion and daily selection remain.
- Delete every challenge and confirm the empty list remains empty after restarting.
- Show loading, invalid input, API failure/retry and useful success feedback.
- Log out and check protected routes.
- Register account B, create B's record, and confirm account data stays separate.
- Send a request as B for A's record and show the rejected update and unchanged original data.

## Supporting files and video

- Include current main-screen screenshots, screen flow, database relationship diagram and endpoint list.
- Review the AI-use statement and explain the implementation in your own words.
- Record your own MP4 using [DEMO_SCRIPT.txt](DEMO_SCRIPT.txt) as a guide. No generated recording is supplied for Project 2.
- Briefly explain a Prisma relationship, route validation, JWT verification, ownership checks and Context state sharing.
