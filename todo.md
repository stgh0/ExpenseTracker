# Expense Tracker — Project TODO

## Backend
- [x] Drizzle schema: `expenses` table (amount, categoryId, category name, description, date) + `categories` table (name, color/hex)
- [x] Auto-migrate tables on server startup
- [x] tRPC routers: expenses list/create/update/delete + monthly summary
- [x] tRPC routers: categories list/create/update/delete
- [x] Vitest coverage for expense and category procedures

## Design System (Passbook Ledger)
- [x] Google Fonts: Roboto Slab (headings), Inter (body), IBM Plex Mono (numbers)
- [x] Palette in index.css: paper #EDEEEA, ink #1C2321, brick red #9B3226, ledger blue #2B4570, muted #6B6558
- [x] IBM Plex Mono for all monetary/numeric values, right-aligned tabular columns
- [x] Sharp-cornered inputs and buttons (stationery feel, no bubbly rounded-2xl)
- [x] Stamped/rubber-stamp category tags (thin double border, letterspaced, rotated slightly on hover)
- [x] Passbook ruled rows (thin horizontal lines) on History page
- [x] Understated small chart on Dashboard (no giant pie)

## Navigation & Layout
- [x] Persistent left sidebar nav linking all 5 pages with active-state styling
- [x] Mobile: collapsible drawer sidebar with menu toggle
- [x] Responsive down to mobile on all pages

## Pages (React Router / real multi-page routes, not tabs)
- [x] `/` Dashboard: month total spend, stat cards, recent transactions, small Recharts chart
- [x] `/add` Add Expense: focused form (amount, category, description, date), sharp inputs
- [x] `/history` Ledger: full table, filter by category + date range, sortable, inline edit & delete, running balance
- [x] `/reports` Reports: category breakdown + spend-over-time Recharts charts
- [x] `/settings` Settings: manage category list (add, rename, delete)
- [x] Loading and error states on every data page

## Final
- [x] Vitest tests pass
- [x] README with local setup instructions
- [x] Final checkpoint saved

## Redesign Pass (premium fintech polish, preserve existing functionality)
- [x] Audit existing pages/components and map spec requirements to files
- [x] Design system: refined light palette, dark mode tokens, .dark support via ThemeContext/localStorage/OS preference
- [x] Theme toggle in Settings with persisted preference
- [x] Standardize components: buttons, inputs, selects, tables, rows, cards, empty/loading/error states, skeleton loaders
- [x] Expenses schema: add paymentMethod column + type (debit/credit) support; keep existing calculations working
- [x] Backend: add type/paymentMethod fields to create/update; summary with income totals; monthly period summaries (week/month/quarter/year); previous-month comparison data
- [x] Dashboard: period selector (week/month/last month/year), dominant total spend, income + remaining balance + count stats, minimalist trend chart with 7d/30d/3m/1y toggle, category breakdown, recent activity with view-all, quick Add Expense
- [x] Insights section computed strictly from real data (comparisons only with sufficient history)
- [x] Add Expense: auto-focus amount, dominant amount input with ₹, category icon selector, validation without losing input, keyboard UX (Enter submit), success toast + redirect to dashboard, payment method + notes fields
- [x] Ledger: search by description/notes, date grouping (Today/Yesterday/Earlier), type filter, payment method filter, sort (newest/oldest/highest/lowest), filtered total summary, delete confirmation dialog, category icons
- [x] Monthly Review page: month selector, income/expenses/net, avg daily spend, category breakdown, top expenses, vs previous month comparison with %
- [x] Settings: theme toggle + category management (existing), category delete confirmation
- [x] Responsive audit 1440/1024/768/390; mobile nav; touch targets (sidebar drawer, stacked summary, horizontal-scroll table, scaled amount input)
- [x] Add Ledger payment-method filter chip
- [x] Add notes/notes-search support on Ledger (notes column in schema already exists) + optional notes field on Add Entry
- [x] Accessibility: focus states (:focus-visible), aria labels/aria-pressed, role dialogs, prefers-reduced-motion
- [x] Verify all existing functionality + vitest suite still passes
- [x] Fix hook-order useMemo crashes on History/Reports/MonthlyReview
- [x] Reports tooltip shows series name (fallback to dataKey)

## Art-Directed Redesign Pass (Wispr Flow-inspired editorial product)

- [x] Study Wispr Flow (wisprflow.ai) visual language: composition, typography, motion, restraint
- [x] Define art direction: poster-like typography hierarchy (huge mono/tabular display numbers), editorial labels, asymmetric compositions, fine ledger rules, paper grain, cinematic dark mode
- [x] Design system rebuild: new type scale (display sizes for numbers), paper background with subtle grain/radial light, refined palette, motion primitives (fade/slide-in, draw-in charts, count-up numbers)
- [x] Motion system: page-transition continuity, micro-interactions, prefers-reduced-motion respected, no bouncy/excessive motion
- [x] Dashboard: poster opening ("YOUR MONEY / THIS MONTH" + giant ₹ number), spending rhythm flowing line, income/remaining/balance as typographic annotations, recent movement as editorial rows
- [x] Add Entry: amount dominates screen as visual center, "What was it for?" follow-up flow, tactile category selection, category color subtly shifts surrounding atmosphere
- [x] Ledger: editorial rows with breathing room, hover reveals secondary info/actions, no heavy borders, date stamps, refined stamps
- [x] Monthly Review: annual-report editorial page (month headline, big number, vs-last-month delta, WHERE IT WENT, THE BIGGEST EXPENSE, YOUR RHYTHM)
- [x] Reports: editorial data viz treatment (spending rhythm line, typographic category breakdown)
- [x] Settings: minimal typographic layout, keep theme management
- [x] Empty states: artistic, minimal copy ("Your ledger is quiet") with CTA
- [x] Navigation: restrained typography-driven nav, Add Expense always reachable
- [x] Responsive at 390/768/1024/1440 with recomposed sections
- [x] Tests pass, zero TS errors, final checkpoint

## Bug: "Add Entry" feature not working (user report)
- [x] Diagnose why adding an entry fails (page crash, form not saving, or navigation issue)
- [x] Fix the root cause and verify end-to-end save flow
- [x] Confirm with test/data that entries persist and appear on Ledger/Dashboard
- [x] Remove stale createExpenseLegacy helper (unused)
- [x] Browser E2E test: post expense via Add Entry → toast/redirect, Ledger row with balance, Dashboard hero update

## Bug: Add Entry page renders only header + toggle, form section missing (user screenshot)
- [x] Reproduce the blank form section (amount input, details card, Post Entry button not rendering)
- [x] Find root cause (runtime crash in AddExpense.tsx or motion primitives)
- [x] Fix and verify the full form renders and the save flow works
- [x] Confirm fix on both preview and published site

## Bug: Published site stuck on loading state ("Balancing the books…" / blank form)
- [x] Reproduce stuck loading on production URL (tRPC request hangs)
- [x] Diagnose root cause (serverless cold start + no request timeout/retry → forever spinner)
- [x] Fix and verify all pages load on the published site (15s fetch timeout + auto-retry, ErrorBlock fallback)
- [x] Verify add/save flow on the production URL (posted +500 income entry, DB confirmed id 300004)

## Bug: Add Entry form fields not visible on published site (user report, recurring)
- [x] Reproduce blank form section on production /add in sandbox browser and capture console/network evidence
- [x] Identify root cause (Reveal animation delay passed in ms but framer-motion interprets as seconds → form stayed at opacity 0 for 60–240s)
- [x] Fix so amount/category/details/Post Entry are always visible (Reveal now converts ms to seconds; Dashboard delays normalized to ms)
- [x] Verify visually on the published URL before delivering (full form rendered; amount/category/Post Entry computed opacity 1 and visible)

## Feature: AI Spending Advisor (dropped at user's request on 2026-08-13)
- [x] Removed in scope change — no longer building the advisor

## Feature: Statement / UPI Import (built earlier, superseded as checklist on 2026-08-13)
- [x] Server `import.parseFile` tRPC mutation: accepts uploaded CSV text (and PDF base64) content, auto-detects source (SBI/HDFC/ICICI/Axis bank CSVs, Paytm/PhonePe UPI CSVs), parses rows into candidate entries (amount, sign, date, description) — done in importRouter.ts / statementParsers.ts
- [x] PDF text extraction server-side (pdf-parse) for bank PDF statements
- [x] Client-side import UI: drag-and-drop upload, source auto-detection, review/confirm table (edit category/type/date before posting), then batch-insert confirmed entries
- [x] Sample statement loader on the Import page (Try a sample button streams a sample CSV through the same file pipeline as an upload)
- [x] Vitest coverage for the parsers (statementParsers.test.ts): SBI-style CSV, PhonePe UPI CSV, Paytm signed-amount CSV, unrecognized-column CSV, auto-detection hints, and text-based PDF extraction
- [x] Import pipeline functional; further production sample testing left to user's real statements

## Scope change (user request): drop AI advisor; add income charts + income categories
- [x] Remove /advisor page, route, nav entry, router code, and AI-related LLM patches from the build
- [x] Income categories: mark which category rows are "income source" vs "expense category" (type column on categories)
- [x] Add Entry: show only income categories when type=Income, expense categories when type=Expense
- [x] Settings: category type picker on creation, flip-type action per row, expense/income filter tabs
- [x] Backend: category breakdown split by type (income breakdown), combined daily series (income + expenses per day)
- [x] Dashboard: income-only chart (income over time) + combined chart (income vs expenses)
- [x] Reports/Monthly Review: income trend shown alongside expense trend (in & out)
- [x] Tests + checkpoint + deliver
