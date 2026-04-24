# Fintrix

Smarter Money Starts Here

A full-stack gamified financial education platform built with React, Redux Toolkit, Tailwind CSS, Phaser, Express, PostgreSQL, and JWT authentication.

## What is included

- Authenticated user accounts with JWT login and registration
- Character progression with levels, XP, gold, and financial stats
- 20 quests across budgeting, debt, saving, investing, taxes, and insurance
- 20 achievements with rarity tiers and unlock rules
- 5 Phaser-powered mini-games
- Leaderboards for level, net worth, and saving rate
- Basic social features for friends, profiles, and stat comparison
- Adaptive learning profile with streaks, mastery tracking, personalized quest recommendations, and coaching insights
- Learning analytics dashboard (category completion, score trend, difficulty accuracy, drop-off quests)
- Smart notification nudges for streak protection, daily goals, challenge readiness, and focus reinforcement
- Performance tuning via route-level lazy loading and chunk splitting for Phaser/vendor bundles
- Animated onboarding walkthrough with a guided first-quest funnel
- OpenTelemetry-ready backend plus event warehouse persistence for product analytics
- E2E smoke test script covering auth, quest completion, leaderboard, and social flows
- PostgreSQL schema and seed scripts

## Folder structure

```text
.
├── backend
├── frontend
├── sql
├── .github
├── package.json
└── README.md
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a PostgreSQL database and apply the schema:

If you do not have PostgreSQL running locally, start it with Docker:

```bash
docker compose up -d postgres
```

```bash
psql -d fintrix -f sql/schema.sql
psql -d fintrix -f sql/seed.sql
```

3. Copy `.env.example` to `.env` and update the values.

Required values:

- `DATABASE_URL` (PostgreSQL connection string)
- `JWT_SECRET` (strong random string)
- `PORT` (optional, defaults to 4000)
- `CLIENT_ORIGIN` (frontend origin)
- `VITE_API_URL` (frontend API base)

4. Run the app:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000/api`

## Production build

```bash
npm run build
npm run start
```

## E2E smoke tests

With backend and frontend running, execute:

```bash
npm run smoke:e2e --workspace backend
```

Optional:

- Set `SMOKE_API_BASE` to test a deployed API.

## Telemetry

- Set `OTEL_EXPORTER_OTLP_ENDPOINT` to stream traces to your collector.
- Product events are persisted in the `event_warehouse` table.

## Deployment

### Backend on Railway

1. Create a Railway project and add a PostgreSQL service.
2. Set `DATABASE_URL`, `JWT_SECRET`, `PORT`, and `CLIENT_ORIGIN` in Railway variables.
3. Use the backend workspace as the service root.
4. Run the schema and seed scripts against the Railway database.
5. Start command: `npm run start --workspace backend`

### Frontend on Vercel

1. Import the repository into Vercel.
2. Set `VITE_API_URL` to the Railway backend URL plus `/api`.
3. Use the `frontend` workspace as the project root.
4. Build command: `npm run build --workspace frontend`
5. Output directory: `frontend/dist`

## Notes

- The backend is PostgreSQL-only and does not use mock/demo data paths.
- The frontend uses Phaser scenes for the mini-games and connects to the API with the configured base URL.
