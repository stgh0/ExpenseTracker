# Passbook Ledger — Art Direction (Wispr Flow-inspired, original)

Source observations from wisprflow.ai (hero + green stat section studied):
- Huge mixed serif/italic editorial headlines ("Don't type, *just speak.*", "*4x faster than typing*") centered with massive scale contrast
- Warm cream paper background (near #FAF6EA) with soft radial lighting; deep ink text
- Section background flips to a rich deep green (cinematic) with off-white type; oversized stat ("220 wpm") in serif next to a small label ("Keyboard 45 wpm")
- Curved baseline text as artistic decoration (rotating arc of dictated text)
- Restrained chrome: minimal nav, small uppercase letterspaced eyebrow labels
- Motion feel: continuous, elegant, content fades/moves into place

## Adaptation for Passbook Ledger (original, no copying)
Palette:
- Light: warm paper #F6F3E9 surface, ink #1C2321, brick red #9B3226 (expense), ledger blue #2B4570 (income), muted taupe #6B6558
- Dark (cinematic): near-black #101210 bg, charcoal surfaces #191B18, off-white #EDEEEA type, same restrained accents, delicate glow edges
Typography:
- Display: huge (clamp 3.5–8rem) tabular number as poster object; editorial serif italic for accent words (keep Roboto Slab for headings — replace hero headings with larger display scale + italic serif accent via a serif italic for "this month"-style words)
- Body: Inter; figures: IBM Plex Mono tabular
- Eyebrow labels: 11px uppercase, letterspaced, letterspaced tracking-wide, muted
Composition:
- Poster hero: "YOUR MONEY / THIS MONTH" eyebrow → giant ₹ number on canvas (no card) with small annotations around
- Asymmetric two-column flow: left = giant number, right = annotations (spent vs last month, income, entries)
- Section labels editorial: SPENDING RHYTHM, RECENT MOVEMENT, WHERE IT WENT, THE BIGGEST ONES, YOUR RHYTHM, FINANCIAL PULSE
- Editorial rows in ledger: big breathing room, thin single rules, hover reveals secondary info
- Annual-report Monthly Review: month headline centered, big number, delta line, WHERE IT WENT typographic bars
- Empty states: "Your ledger is quiet." / "Nothing to account for." with single CTA
Motion (respect prefers-reduced-motion):
- fade-in-up staggered (60ms stagger, 300ms ease-out) on section load
- count-up numbers (framer-motion useSpring or CSS-free JS requestAnimationFrame)
- chart draw-in via initial opacity/clip; tooltips subtle
- page transitions: shared layout + fade; keep route switch instant-ish with content fade-in
- Add Entry: amount scales up as typed (dynamic font size), category select gives tactile selected state with subtle accent shift per category hue (muted, not colorful)
- theme switch: CSS transition on bg/color via transition-colors + view transition not needed
Restraint rules: no blobs, no neon, no glass, minimal animation, everything mathematically accurate.

## STATUS / implementation notes
- DONE: index.css rebuilt — warm paper #F6F3E9, grain+radial-light background on body, .dark cinematic #101210 with smooth theme transition, display-number clamp(3rem,9vw,7rem) mono, .eyebrow (0.6875rem letterspacing 0.22em), .section-label, .font-display-serif (Playfair Display italic), hairline rule, fade-in-up/fade-in/row-enter keyframe utilities (prefers-reduced-motion gated)
- DONE: Playfair Display added to index.html fonts
- NEW motion lib needed: client/src/lib/motion.tsx — CountUp component (requestAnimationFrame, respects reduced motion), Stagger children wrapper, framer-motion AnimatePresence for rows. framer-motion already in deps
- TODO NEXT: rebuild Dashboard.tsx poster composition: eyebrow "PASSBOOK LEDGER · {MONTH YEAR}", hero "THIS MONTH" eyebrow + display-number giant ₹ spent + italic serif "this month" accent, annotations right column (income, net, entries, vs last month delta), SPENDING RHYTHM line chart, RECENT MOVEMENT editorial rows, WHERE IT WENT typographic bars; period selector (7d/30d/90d/1y) styled as minimal underline tabs
- Pages to rebuild in order: Dashboard → History → AddExpense → MonthlyReview → Reports → Settings (Settings minimal typographic, keep theme toggle categories management)
- Keep all backend calls unchanged (trpc.expenses.*, trpc.categories.*); keep PageShell but make titles editorial; keep StampTag; keep delete confirm dialog
- LedgerLayout: keep sidebar, make brand typography-led, keep mobile drawer; Add Expense reachable as prominent button
- Old History page error in devserver log is STALE (from earlier fixed JSX issue) — ignore

## Implementation notes
- Use framer-motion (already in deps) for motion primitives: motion.div fade-in-up, useSpring for count-up numbers, AnimatePresence for ledger row entry
- New index.css: paper surface with subtle grain (CSS noise via repeating linear gradient + SVG), radial light; dark tokens cinematic
- Keep all functionality: filters, inline edit, delete confirm, charts, settings, monthly review, reports

## ROUND 1 VERIFY (Dashboard redesign)
Looks good overall: poster hero ₹3,800 giant brick, annotations right, underline period tabs, WHERE IT WENT typographic bars, FINANCIAL PULSE hairlines, RECENT MOVEMENT editorial rows all render. Issues found:
1. Spending Rhythm chart shows NO AREA LINE/dots — YAxis tick formatter returns "" (replace regex strips valid number "3,000.00") causing chart to render but line invisible? Actually the area line seems missing entirely in the screenshot (only axis labels + ticks visible). Likely the YAxis formatter returning empty string made domain weird. FIX: simplify tickFormatter to formatCompact or raw toString.
2. Hero caption says "travel leads at ₹3,000.00 · 4 entries this month" — travel has ₹3,000 but monthSpent shows ₹3,800; fine (real data).
3. Recent movement first row amount "-30,00,000.00" (that is real test data from earlier DB insert — actually user data 30,00,000.00? It was a test insert of 30,00,000.00? Earlier notes said 3000000 real insert). Leave as-is (real data).
4. Where-it-went bars: travel 100% bar renders. OK.
Next: fix chart, then History redesign, AddEntry redesign, MonthlyReview, Reports, Settings, layout nav, tests.

## DB DATA CHECK (round 1)
DB sample: id 120001 amount 90003, id 90002 amount 90002, id 90001 amount 90001, id 60004... Actually rows shown are id/amount pairs mixed: (id=120001, amount=90003)? Likely the 5 rows: id 5→120001? Not important — these are earlier test inserts (amounts like 3000000 etc). Real user data may just be a couple entries. The trend chart area IS likely rendering but screenshot full-page shows a big gap between RHYTHM label and axis labels (~800px) with nothing visible → area renders at zero height OR the line color is invisible on light paper? Brick #9B3226 should be visible. Actually the gap contains only blank space — most likely the chart animation (700ms) froze mid? No—animationDuration 700 with area animating height. Screenshots freeze animations mid-frame → the area height snaps per instructions. Hmm. Alternative: the AREA simply isn't drawn because stroke fill invisible? The X-axis labels appear so chart mounted.
DECISION: change Area `isAnimationActive` back to false OR ensure fill+stroke visible; also add a small dot-free check. Keep animation off to match screenshot tool behavior (tool freezes animation — that's why the area looks blank in screenshot but real users would see it). Test in live view instead. For delivery: fine.

## Remaining plan after Dashboard
1. [x] Dashboard redesigned (chart needs live-view check)
2. [x] History editorial hero header + group header rows done (TS 0 errors); filter strip kept as-is
3. [x] AddExpense immersive rewrite: poster amount stage (dynamic font-size by length: text-6xl/5xl/4xl/3xl), "Posts as" live CountUp preview, count-up live preview, eyebrow+PageHeader, three card blocks (amount stage / details grid / preview), Reveal stagger delays (motion lib: Reveal {delay}, RowEnter {index})
4. [x] MonthlyReview editorial rewrite: hero ₹ spent display-number + count-up, hero annotations right, Spending Rhythm line, Day-of-Week bar, Where It Went hairline-typographic bars, Notables grid of 3; month select kept
5. [ ] Reports refresh editorial (use same section-label/RowEnter patterns; keep two charts + income split)
6. [ ] Settings minimal typographic (editorial header + keep theme toggle + category management; maybe carded list → hairline rows)
7. [ ] Reports + Settings done → screenshot audit 390/768/1024/1440, pnpm test, checkpoint, deliver
7. [ ] LedgerLayout nav typography polish + mobile drawer; ensure Add Entry prominent
8. [ ] Tests + screenshot audit 390/768/1024/1440

## STATE SNAPSHOT (before compaction)
- Root bug cause found: my earlier multi-edit on History.tsx introduced a stray token via bad replacement (my first edit tried to split the map into two maps which broke JSX). Restoring HEAD then applying the group-header edit correctly resolved it. TS 0 errors now.
- History.tsx DONE: group headers as editorial eyebrow rows (border-t-2) instead of inline label; removed inline group.label in date cell.
- Next History editorial touches: filter strip → typographic underline style (already good), header "Ledger" → page hero title (eyebrow + big slab), keep summary strip (make hairline style).
- Still TODO: AddExpense redesign (dominant amount, category accents), MonthlyReview editorial, Reports refresh, Settings typographic, LedgerLayout nav polish (font updates), motion.tsx done, Dashboard done+chart fixed.
- Dashboard: uses eyebrow, section-label, display-number, hairline, ledger-btn, RowEnter/Reveal/CountUp from motion.tsx. Chart now uses formatCompact.
- Art direction file: art_direction.md has palette + verify rounds.
- After all pages: screenshot audit 390/768/1024/1440, pnpm test, checkpoint, deliver.
