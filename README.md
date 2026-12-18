# Garden — Living Habit Tracker

Each habit is a living plant. Checking a habit in waters its plant. Streaks grow it through stages (`Seed` → `Sprout` → `Seedling` → `Bud` → `Bloom` → `Fully Grown`). A missed day makes it droop, rain days earned every 7-day streak can rescue your streak, and an absence of more than 7 days lets the plant rest so you can restart fresh.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript (`strict: true`)
- **Database**: PostgreSQL + Prisma ORM (`prisma` v6)
- **Auth**: Auth.js (`next-auth` v5) email + password with `bcryptjs` and PostgreSQL database sessions (`Session` table)
- **Styling**: Tailwind CSS v4 (mobile-first, dark mode via `prefers-color-scheme`)
- **Validation & Testing**: Zod, Vitest, Playwright

## Prerequisites

- Node.js 20+ (tested on Node 24)
- PostgreSQL 15+ (local Postgres, Docker, Neon, Supabase, or `npx prisma dev` for a local Prisma Postgres server)

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start a database (if you do not have a local Postgres instance running)**

   ```bash
   npx prisma dev -n garden -P 5432 --shadow-db-port 5433
   ```

3. **Configure environment variables**

   Copy `.env.example` to `.env.local` and set `DATABASE_URL` and `AUTH_SECRET`:

   ```bash
   cp .env.example .env.local
   ```

   Generate a strong `AUTH_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

4. **Apply database migrations & generate Prisma client**

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

   *(Ensure `DATABASE_URL` is available in your shell or `.env` when running Prisma CLI commands directly; Next.js automatically loads `.env.local`.)*

5. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

   > **Dev Clock**: In non-production (`npm run dev`), a **Dev Clock** banner appears at the top of authenticated pages so you can advance or set the effective date to test thirsty plants, rain-day rescues, and death/restart flows. It is disabled (`404`) in production builds.

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

## Deploying to Vercel + Neon or Supabase

1. Provision a managed PostgreSQL database on **Neon** or **Supabase** and copy its pooled/direct `DATABASE_URL`.
2. Push this repository to GitHub and import it into **Vercel**.
3. Configure Environment Variables in Vercel:
   - `DATABASE_URL`: your Neon or Supabase PostgreSQL connection string
   - `AUTH_SECRET`: 32+ byte random base64 secret
   - `NEXTAUTH_URL`: your production `https://your-app.vercel.app` URL
   - `AUTH_TRUST_HOST`: `true`
4. Set the Vercel Build Command to:
   ```bash
   npx prisma generate && npx prisma migrate deploy && npm run build
   ```
5. Deploy. Production builds disable `/api/dev/date` and the Dev Clock banner automatically (`NODE_ENV === "production"`).
