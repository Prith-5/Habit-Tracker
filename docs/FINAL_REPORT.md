# Garden Habit Tracker — Final Report

## 1. What Was Built

**Garden** is a living-plant habit tracker built with Next.js 16 (App Router), TypeScript (`strict: true`), PostgreSQL + Prisma, Auth.js (`next-auth` v5) with PostgreSQL database sessions, Zod validation, and Tailwind CSS v4 (mobile-first with `prefers-color-scheme` dark mode).

### Core Architecture
- **Pure Game Logic (`/src/lib/game/`)**:
  - `dates.ts`: IANA timezone calendar date (`YYYY-MM-DD`) conversion via `Intl.DateTimeFormat`, DST-safe calendar arithmetic (`addDays`, `diffDays`), future-date detection, and monthly calendar grid generation.
  - `seeds.ts`: 5 starter seeds (`sunflower`, `fern`, `tulip`, `lavender`, `cactus`) and 2 earned seeds (`monstera` at 50 total check-ins; `moonflower` at a 21-day streak) with permanent unlock evaluation.
  - `rules.ts`: Single source of truth for streak calculation, 6 growth stages (`seed`, `sprout`, `seedling`, `bud`, `bloom`, `fully_grown`), 4 plant states (`growing`, `thirsty`, `dying`, `dead`), thirst detection, rain-day rescue validation, death countdown (`N = 8 - daysSinceLastWatered`, min 0; death at > 7 days without check-in regardless of rain days), check-in validation (today only, no future dates), and today-only undo validation.
- **Database & Data Access (`/prisma/schema.prisma`, `/src/lib/db/`)**:
  - Models: `User`, `Session`, `Habit`, `CheckIn` (`@@unique([habitId, date])`), `RainDayUse` (`@@unique([habitId, date])`), plus committed migration `prisma/migrations/20261207172937_init/migration.sql`.
  - All mutations (`checkInUserHabit`, `undoTodayCheckIn`, `applyRainDayToHabit`, `restartUserHabit`) execute inside `prisma.$transaction` and enforce `userId` ownership on every query.
- **Authentication & Security (`/src/lib/auth/`)**:
  - Email + password signup and login using `bcryptjs` password hashing and Auth.js PostgreSQL database sessions (`Session` table).
  - Sliding-window sign-in rate limiting (`checkSignInRateLimit`: 10 failed attempts per 15 minutes per IP + normalized email).
  - Browser IANA timezone captured at signup (`Intl.DateTimeFormat().resolvedOptions().timeZone`) with `PATCH /api/user/timezone`.
  - Zod schemas validate all API inputs.
- **API Routes (`/src/app/api/`)**:
  - `POST /api/auth/signup`, `GET/POST /api/auth/[...nextauth]`, `PATCH /api/user/timezone`
  - `GET/POST /api/habits`, `PATCH/DELETE /api/habits/[id]`
  - `POST/DELETE /api/habits/[id]/checkin`
  - `POST /api/habits/[id]/rain-day`
  - `POST /api/habits/[id]/restart`
  - `POST /api/dev/date` (dev-only fake-date cookie endpoint; returns `404` in production)
- **App Pages & Components (`/src/app/(app)/`, `/src/components/`)**:
  - `/today` (`TodayView`, `HabitCard`, `PlantPicker`, `SaveThirstyModal`, `RestartHabitModal`): `"X of Y watered"` progress bar, create/rename/delete/water/undo habits, thirsty `"Save it"` choice modal, and gentle dead-plant restart flow.
  - `/garden` (`GardenGrid`, `Plant`): All habit plants rendered as custom botanical SVGs at their current stage and state (`growing`, `thirsty`, `dying`, `dead`) with state filter tabs.
  - `/month` (`MonthStatsView`, `CalendarGrid`): Global stats (total check-ins, longest streak, current streaks) and per-habit month calendar showing watered days, rain-day days, longest streak, and rain days used/available.
  - `/seeds` (`SeedCard`): Seed catalogue showing unlocked starters, locked earned seeds (greyed out with unlock conditions and progress), and permanent unlock status.
  - `DevDateControl`: Dev-only top bar for advancing/setting/resetting the effective date (`NODE_ENV !== "production"`).

## 2. How to Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start a local PostgreSQL server (or use your own Postgres instance):
   ```bash
   npx prisma dev -n garden -P 5432 --shadow-db-port 5433
   ```
3. Copy `.env.example` to `.env.local` and configure `DATABASE_URL` and `AUTH_SECRET` (see [README.md](../README.md)).
4. Generate Prisma client and apply migrations:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
5. Start the dev server:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

## 3. How to Deploy (Vercel + Neon or Supabase)

1. Provision a PostgreSQL database on Neon or Supabase.
2. Push this repository to GitHub and import into Vercel.
3. Configure environment variables in Vercel: `DATABASE_URL`, `AUTH_SECRET`, `NEXTAUTH_URL`, and `AUTH_TRUST_HOST="true"`.
4. Set the Vercel build command to:
   ```bash
   npx prisma generate && npx prisma migrate deploy && npm run build
   ```
5. Production mode automatically disables `/api/dev/date` and hides the `DevDateControl` bar.

## 4. Verification & Test Results

All checks passed after the final edit:

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | Passed (0 errors) |
| ESLint | `npm run lint` | Passed (0 errors, 0 warnings) |
| Unit & Auth/API Tests | `npm test` | 3 files, 19 tests passed (`game.test.ts`: 12, `auth.test.ts`: 3, `habits-api.test.ts`: 4) |
| End-to-End Test | `npm run test:e2e` | 1 Playwright Chromium test passed (`tests/e2e/garden.spec.ts`: signup, create, water/undo, 7-day streak & rain day earn, thirsty rescue, 8-day death & restart, `/garden`, `/month`, `/seeds`) |
| Production Build | `npm run build` | Passed (`next build` with Turbopack compiled all routes cleanly) |
| Live Browser Walkthrough | Browser verification on `http://localhost:3000` | Verified signup, two-habit watering, 7-day Bud + rain-day earn, thirsty Save-it modal, death & Lavender restart, and `/garden`, `/month`, `/seeds` rendering |

## 5. Decisions Made

All clarifying design and architecture decisions are documented in [DECISIONS.md](./DECISIONS.md), including calendar-date storage (`YYYY-MM-DD`), `startedAt` run scoping on restart, death threshold (`daysSinceLastWatered > 7`), rain-day eligibility (`canUseRainDay` requiring a single missed day with `atRiskStreak > 0`), undo rain-day rollback to prevent farming, and Auth.js v5 database sessions with Credentials sign-in.

## 6. Known Limitations

- **In-memory sign-in rate limiter**: `src/lib/auth/rate-limit.ts` uses an in-process sliding window `Map`, which protects single-instance servers well but does not share attempt counts across horizontally scaled serverless instances (a Redis/Upstash store would be needed for multi-region distributed rate limiting).
- **Local `prisma dev` connection pooling**: When using Prisma's local `prisma dev` server, `DATABASE_URL` should include `pgbouncer=true` to avoid prepared-statement collisions (`42P05`).
- **Mocked DB in API unit tests**: `tests/unit/habits-api.test.ts` mocks Prisma and session retrieval so `npm test` runs without requiring a live Postgres instance; full Postgres integration is exercised by the Playwright E2E test (`npm run test:e2e`).
