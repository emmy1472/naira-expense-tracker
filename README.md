# ₦ Naira Expense Tracker

**Live demo → [naira-expense-tracker.vercel.app](https://naira-expense-tracker.vercel.app)**

A personal finance app for tracking income and expenses in Naira. It shows monthly summaries, a spending breakdown by category and a 6-month trend chart. It comes with sample data, so you can try every feature straight away.

![Screenshot of the expense tracker](docs/screenshot.jpg)

## Features

- **Add, edit and delete** income and expense transactions, with form validation
- **Monthly view:** income, expenses, balance and **savings rate** for any month
- **Charts:** a ranked breakdown of spending by category, and income vs expenses over the last 6 months
- **Search and filter** transactions by text or type
- **Export to CSV** (handles commas and quotes in notes correctly)
- **Saves in the browser** with `localStorage`, so there's no sign-up
- Follows your system's light or dark mode, and works on phones

## Design

Part of a shared "paper and ink" design system used across my portfolio projects: warm paper and near-black ink with one accent colour (here, ledger green). It uses Instrument Serif for headings, Geist for the interface and Geist Mono for numbers and metadata, with hairline rules instead of heavy boxes. Light and dark mode follow your system setting.

## Tech stack

| | |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Charts | Recharts |
| UI | Tailwind CSS v4 (design tokens), Lucide icons |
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
- User accounts and cloud sync (Supabase)
- Recurring transactions
