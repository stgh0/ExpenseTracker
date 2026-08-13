# Passbook Ledger — Expense Tracker

A full-stack, single-user expense tracker styled as a **Passbook Ledger**: a paper accounting passbook rather than a typical fintech dashboard. Five real pages, a persistent sidebar that collapses into a drawer on mobile, rubber-stamped category tags, right-aligned tabular figures in IBM Plex Mono, and thin ruled ledger rows.

**Design system:** paper grey-green background `#EDEEEA`, ink charcoal `#1C2321`, brick-stamp red `#9B3226` for debits, ledger blue `#2B4570` for positives, muted grey `#6B6558` for secondary text. Headings in Roboto Slab, body in Inter, all numerals in IBM Plex Mono.

## Pages

| Route | Page | What it shows |
|---|---|---|
| `/` | Dashboard | This month's spend, four stat cards, a short recent-transactions list, and an understated daily-spend bar chart (Recharts) |
| `/add` | Add Expense | Focused single-purpose form — amount, category, description, date (sharp-cornered stationery inputs) |
| `/history` | Ledger | Full passbook-style table with ruled rows, right-aligned tabular numbers, stamped category tags, running balance, filters by category and date range, sortable columns, inline edit and delete |
| `/reports` | Reports | Category breakdown (horizontal bars + share list) and spend-over-time chart (Recharts), selectable statement month |
| `/settings` | Settings | Add, rename, and delete categories |

## Tech Stack

The project is a monorepo split into a React frontend and a Node backend:

- **Frontend:** React 19 + TypeScript + Vite, styled with Tailwind CSS 4, routed with React Router v7 (`client/`)
- **Backend:** Express + tRPC with Zod validation (`server/`)
- **Database:** TiDB/MySQL-compatible database accessed through the Drizzle ORM (`drizzle/`)
- **Charts:** Recharts, kept small and understated

## Local Setup

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Start the development server (this boots the backend and the Vite frontend together, and runs schema migrations on startup):
   ```bash
   pnpm dev
   ```
   The app is then available at `http://localhost:3000`.

Other useful scripts:

```bash
pnpm check      # TypeScript type-check
pnpm test       # vitest suite (backend procedure tests)
pnpm format     # Prettier formatting
pnpm build      # production build
```

## Project Structure

```
client/                 React frontend
  src/
    pages/              Dashboard, AddExpense, History, Reports, Settings
    components/         LedgerLayout (sidebar + mobile drawer), PageShell, StampTag
    lib/                trpc client, ledger formatting helpers (money, dates)
    index.css           Passbook Ledger design tokens
server/                 Backend
  routers.ts            tRPC procedures: expenses CRUD, summary.monthly,
                        reports.breakdown, categories CRUD
  db.ts                 Drizzle query helpers
  migrate.ts            Auto-applied schema migrations on startup
  *.test.ts             Vitest tests
drizzle/                Schema (expenses, categories) and migrations
```

## Data Model

**expenses** — `id`, `amount` (decimal), `categoryId`, `description`, `date`, plus creation/update timestamps. **categories** — `id`, `name`. Deleting a category also removes all expenses filed under it.

## Notes

- No authentication or user accounts — this is a single-user local project.
- Currency is formatted for the Indian Rupee (₹); adjust `formatMoney` in `client/src/lib/ledger.ts` if you need another locale.
- The backend exposes a type-safe tRPC API at `/api/trpc`; the equivalent REST-style surface is: list/create/update/delete expenses, monthly summary, category breakdown, and category CRUD.
