# kobo: Naira Expense Tracker

**Live demo → [naira-expense-tracker.vercel.app](https://naira-expense-tracker.vercel.app)**

A personal finance app for tracking income and expenses in Naira. It shows monthly summaries, a spending breakdown by category and a 6-month trend chart. It comes with sample data, so you can try every feature straight away.

![Screenshot of the expense tracker](docs/screenshot.jpg)

## Features

- **Add, edit and delete** income and expense transactions, with form validation
- **Monthly view:** income, expenses, balance and **savings rate** for any month
- **Charts:** a ranked breakdown of spending by category, and income vs expenses over the last 6 months
- **Search and filter** transactions by text or type
- **Export to CSV** (handles commas and quotes in notes correctly)
- **Saves to Supabase Postgres** with no sign-up: each visitor gets a silent anonymous account, and Row Level Security keeps their transactions private (schema in [`supabase/schema.sql`](supabase/schema.sql)). Without keys it falls back to `localStorage`
- Follows your system's light or dark mode, and works on phones

## Design

The look is **neo-brutalist**: thick black outlines, hard offset shadows that "press in" when you click, flat saturated fills (lime for money in, pink for money out), a dotted-grid background, Space Grotesk for text and JetBrains Mono for amounts. Categories get Lucide icons, and the category picker is a row of chips instead of a dropdown.

## Tech stack

| | |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Charts | Recharts |
| UI | Tailwind CSS v4 (design tokens), Lucide icons, Space Grotesk + JetBrains Mono |
| Testing | Vitest (unit tests for totals, grouping, monthly series and CSV export) |
| Hosting | Vercel |

The business logic lives in pure functions in [`src/lib.ts`](src/lib.ts), separate from the UI, so it's easy to test.

## Run it locally

```bash
npm install
npm run dev     # start the dev server
npm test        # run the unit tests
```

## What I'd add next

- Monthly budgets per category with over-budget warnings
- Recurring transactions
