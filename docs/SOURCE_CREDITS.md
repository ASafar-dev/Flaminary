# Source credits

Updated December 16, 2026, for version 2.1.0.

## Supplied course ZIPs

| Archive | Reference material |
| --- | --- |
| My Tasks - Local Storage - GET and POST - Image Picker.zip | Original import, reusable controls, Router, mock login, Zod, JSON storage, list operations |
| MyTasks - components - navigation - validation.zip | Components, props, navigation, and validation |
| MyTasks - Completed.zip | Adding, filtering, deleting, and completion using React state |
| Sessions 1 2 3.zip | Introductory JSX, components, and forms |

The original local-storage archive came from its `MyTasks/` folder. Its SHA-256 is `cf82cf8c27bed22d7da403954bceba1262f38ab2310db482fffd31ada3cece46`.

The [source manifest](../provenance/course-source-manifest.json) and historical `source-baseline-v1` tag record the imported files. Current adapted files are expected to differ. [COURSE_README.md](COURSE_README.md) preserves the original generic README as a source record.

The original MIT notice naming 650 Industries/Expo remains in [LICENSE](../LICENSE). Classroom additions are credited to the supplied course archives. Their original authorship and AI-use history were not independently established. Course Git history is not presented as the student's own development history.

## Adaptations

The app retains the course's JavaScript/JSX, state hooks, callback props, array operations, reusable components, Expo Router and Zod patterns. A small shared Context supplies state across screens. The [code guide](CODE_GUIDE.md) lists the files and patterns.

AI-assisted additions include the challenge workflow, daily assignments, editing, completion tracking, protected navigation, tests and release materials. Project 2 adds the Express API, PostgreSQL/Prisma schema and migration, bcrypt/JWT authentication, ownership checks and API-backed Context state. It removes the mock login and local challenge storage controller. Version 2.1.0 uses ivory backgrounds, copper controls and charcoal practice panels. This is adapted and newly written code.

The logo and app icon use simple shapes drawn for Flaminary. Retained Expo/course assets keep their original notices. Installed icons come from [React Native Vector Icons](https://github.com/oblador/react-native-vector-icons).

Main dependency sources are [Expo](https://github.com/expo/expo), [React Native](https://github.com/facebook/react-native), [Zod](https://github.com/colinhacks/zod), [Express](https://github.com/expressjs/express), [Prisma](https://github.com/prisma/prisma), [bcrypt](https://github.com/kelektiv/node.bcrypt.js), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), and [node-postgres](https://github.com/brianc/node-postgres). PostgreSQL runs locally through the official Docker image or an existing PostgreSQL installation. Check each installed package's license notice for its terms.

## AI-use statement

I am the AI assistant used for this project. I inspected the ZIPs, adapted and wrote mobile/backend code, schema and migration, authentication and ownership checks, tests, documentation and diagrams, ran checks, and prepared screenshots and release files. Earlier Project 1 releases included synthetic narration. The student records the Project 2 demonstration. The student supplied the requirements and course material and should review the code and disclose this assistance under the course policy.
