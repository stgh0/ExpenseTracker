# Project State Notes (for context recovery)

## Stack & repo
- Project: /home/ubuntu/expense-tracker (web-db-user template, Express + tRPC + Drizzle + MySQL/TiDB)
- Pages done: Dashboard (/), AddExpense (/add), History (/history), Reports (/reports), Settings (/settings)
- Layout: client/src/components/LedgerLayout.tsx (desktop sidebar + mobile drawer via useState)
- Routing: react-router-dom v7, BrowserRouter in main.tsx, nested Routes in App.tsx under LedgerLayout
- DB: expenses (amount decimal, categoryId, description, date date, timestamps), categories (id, name)
- Server: routers.ts has expenses (list/create/update/delete), summary.monthly, categories CRUD, reports.breakdown
- Auto-migration: server/migrate.ts runMigrations() called in server/_core/index.ts
- Vitest: server/expenses.test.ts (4 tests) + auth.logout.test.ts — all pass (5/5)
- Shared helpers: client/src/lib/ledger.ts (formatMoney en-IN ₹, formatDate, currentMonth, monthStart/End, monthOf)
- Components: PageShell.tsx (PageHeader/LoadingBlock/ErrorBlock/EmptyBlock), StampTag.tsx (.stamp-tag rubber stamp, text-brick)
- Design: index.css Passbook Ledger tokens — paper #EDEEEA, ink #1C2321, brick #9B3226, ledger blue #2B4570, muted #6B6558; fonts Roboto Slab/Inter/IBM Plex Mono via .font-slab/.font-ledger; sharp corners (.ledger-input, .ledger-btn), .ledger-rule rows, .rule-double total line
- Fonts loaded in client/index.html

## Issue found in screenshots (phase 4)
- Reports page: "Rendered more hooks than during the previous render" — caused by conditional early return BEFORE useMemo? Actually cause: useMemo placed after early returns that occur when data undefined vs defined, hook order flips when isLoading -> loaded while component unmounts/remounts. FIX: move the useMemo above conditional rendering or replace with useMemo always. Reports.tsx line ~119: pieSegments useMemo is inside component but error stack points to exports.useMemo at Reports. The early-return (loading) branches come BEFORE useMemo → when isLoading changes, hook count differs. Fix: compute pieSegments with useMemo BEFORE any early-return checks, or just make it a plain variable.

## Sidebar visibility issue
- Screenshots show pages without sidebar on the LEFT — wait, screenshots DO NOT show the sidebar! Dashboard screenshot has no sidebar visible. Desktop sidebar uses `lg:flex` at width>=1024; screenshot viewport is 1280px but main offset .lg:ml-56 should apply. The screenshot at / shows content starting at x~240 WITHOUT sidebar. CHECK: sidebar hidden because of `hidden lg:flex` + content ml-56: content at x=240 suggests sidebar NOT rendered (1280 < 1024? no). Actually lg = 1024px; 1280 should show it. Sidebar missing entirely in screenshots — verify CSS classes rendered; may be due to `hidden lg:flex` being fine. Possibly the sidebar IS there but screenshot shows only main? No, ml-56 would push content. It appears sidebar was NOT captured → check dev server / CSS. (Actually first screenshot content starts x=320... verify again in next screenshot pass.)

## Verification status (final)
- Sidebar renders on desktop 1280px (verified by screenshot); Reports hook bug fixed; all 5 pages render; mobile 375x812 top bar + drawer OK (verified)
- Dashboard stat cards now use summary.count (added count to getMonthlySummary in db.ts)
- Vitest: 5/5 passing
- README.md written
- Sidebar note: screenshots for full-page / show no sidebar in early pass because LedgerLayout used wouter Link → switched to react-router Link/to, fixed. NOTE: full-page screenshots still omit sidebar because `hidden lg:flex fixed` is position:fixed — full-page shots intentionally hide non-top fixed chrome. Verified present in viewport screenshots.
- Remaining: save checkpoint, deliver with manus-webdev://version_id

## Redesign pass state (Aug 13 evening)
- User supplied 18-section redesign spec at /home/ubuntu/upload/pasted_content.txt (premium fintech polish; preserve everything; dark mode; insights; Monthly Review; search/grouping/filters; Add Expense redesign; period selector)
- todo.md appended with 'Redesign Pass' section; items pending
- Schema: expenses now has type enum(debit/credit, default debit), notes text, paymentMethod enum(cash/card/upi/bank_transfer/other, default cash); migration 0002 applied to DB; migrate.ts updated for fresh-DB bootstrap
- db.ts: listExpenses supports type/paymentMethod/search; createExpense/updateExpense accept new fields; getMonthlySummary now returns {total, count, income, from, to, daily}; added getDailyTrend(end, days) and getMonthSnapshot(month) returning {expenses, income, count}
- routers.ts: expenses.list/create/update accept new fields; new routers trend.daily({end?,days}) and review.month({month}) added
- Legacy helper createExpenseLegacy kept in db.ts (unused; remove if tsc unused-vars not flagged)
- Vitest tests in server/expenses.test.ts may need updating for new schema defaults — re-run pnpm test after frontend work

## Remaining TODO items (resolved, kept for history)
- [ ] Fix Reports useMemo hook-order bug (move useMemo before early returns or convert to plain computation)
- [ ] Verify sidebar renders on desktop screenshot
- [ ] Verify mobile drawer (viewport 375x812)
- [ ] Seed check: no seed data desired (single-user) — pages render empty states correctly (done visually)
- [ ] README.md with local setup instructions
- [ ] Update todo.md checkboxes, vitest pass, checkpoint, deliver

## Redesign pass — frontend progress (phase 2-3)
- index.css rewritten: refined light palette (#F4F4F0 paper, #1B1F1D ink), real .dark block (deep charcoal #141615 bg, #1D201E card, adapted chart colors incl --chart-6, ink/brick adapt in dark via .dark .text-brick/.text-ledger), moderate radius 0.5rem (radius-sm 0.375 on inputs), --surface-2 token, skeleton-block shimmer utility, --income token for dark blue
- ThemeContext: switchable + localStorage + OS preference via matchMedia; system listener when no stored pref
- App.tsx: ThemeProvider switchable, /review route wired (client/src/pages/MonthlyReview.tsx created next)
- LedgerLayout: nav items now [Dashboard, Add Expense, Ledger, Reports, Monthly Review, Settings]; mobile header has MobileThemeToggle; sidebar footer note; ThemeToggle imported from ./ThemeToggle (sidebar ThemeToggle component)
- client/src/components/ThemeToggle.tsx created: ThemeToggle (sidebar labeled) + MobileThemeToggle (icon only)
- lib/ledger.ts extended: monthLabel, prevMonth, dateGroupLabel, formatMoneySigned, pctChange, formatCompact
- Backend done: schema + db.ts + routers.ts updates (see earlier section). New routers: trend.daily({end?,days}), review.month({month}); summary.monthly now returns income
- Remaining: MonthlyReview.tsx page, then Dashboard redesign (phase 4), AddExpense + History (phase 5), Settings (phase 6), verify + tests + checkpoint

## Redesign pass — progress update 2
Completed so far: Dashboard rewritten (period selector 7/30/90/365 days, dominant total spend card, income/net/entries month snapshot, AreaChart trend, horizontal category breakdown, Insights from real data, recent activity with debit/credit icons). AddExpense rewritten (debit/credit toggle, dominant 3xl amount field, payment method select, live entry preview). History rewritten (search input, type filter chips all/expenses/income, date grouping via dateGroupLabel, filtered summary strip expenses/income/net, net running balance accounting for credits, delete confirmation dialog, edit supports type/paymentMethod). MonthlyReview.tsx created (month selector, totals w/ vs-prev %, daily spend line, day-of-week bar, category breakdown with bars+pct, notable entries).

Remaining for phase 6: upgrade Settings with theme toggle + delete dialog; Reports refresh (add income/debit split or type breakdown). Then phase 7: verify screenshots all pages desktop+mobile, fix errors, run pnpm test, polish; phase 8: checkpoint + deliver.

Technical notes: trpc routers available: expenses.list ({categoryId,fromDate,toDate,type,search,limit}), expenses.create/update/delete, summary.monthly({month}), reports.breakdown({fromDate,toDate}), trend.daily({end,days}), review.month({month}), categories.list/create/update/delete. lib/ledger helpers: formatMoney, formatMoneySigned, formatDate, todayISO, monthStart, monthEnd, currentMonth, prevMonth, monthLabel, monthOf, dateGroupLabel, pctChange, formatCompact.
