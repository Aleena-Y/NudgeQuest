# NudgeQuest

A dark gothic fantasy quest-and-habit app with a React frontend and a Spring Boot API. People can create their own account, explore seven quest worlds, celebrate completions for XP, level up, and see their personal progress.

## Run locally

Requirements: Java 21 or newer, Maven, and Node.js 20 or newer.

1. Start the API from the project root: `mvn spring-boot:run`
2. In a second terminal, install the frontend packages once: `npm install`
3. Start the frontend: `npm run dev`
4. Open the local URL printed by Vite (usually `http://localhost:5173`).

Quest data and accounts are kept in a local H2 database at `data/nudgequest`. The database is created automatically, and the starter quest catalog is seeded on first launch.

## What is included

- Individual accounts with validated sign-up, BCrypt password hashing, and secure session-based authentication.
- Seven quest categories and starter quests that unlock as each player levels up.
- Daily, weekly, monthly, yearly, and once-in-a-lifetime completion windows, enforced per account.
- XP, level progress, and profile badges.
- Responsive layouts inspired by a gothic fantasy pixel-art RPG; replaceable Unsplash stock-image URLs currently stand in for custom art.

## API overview

- `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/tasks`, `POST /api/tasks/{taskId}/complete`
- `GET /api/profile`
- `GET /api/csrf` initializes the CSRF cookie used by the browser client.
