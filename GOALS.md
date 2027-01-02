# Project Goals

How success is measured. Every goal has a metric, a baseline, a target, and a
guardrail. Ordering = priority when goals conflict.

The numbers of G1 and G2 come from Vercel Analytics, which only Sokritha can
open. Each address is counted once per browser, and only for chapters that were
started after 2026-12-31. Chapters that came later stand as 32a, 32b, so the
other addresses stay the same.

## Project goals

### G1 — More people finish PineGo

- **Metric:** visitors of `/play/pinego/45-open-vault/solved`, divided by visitors of `/play/pinego/01-static-page/started`
- **Baseline:** not known yet on 2027-01-01, because counting began on 2026-12-31. Read it on 2027-01-15.
- **Target:** twice the baseline by 2027-04-01
- **Guardrail:** the share of players who open our solution (`/solution` divided by `/started`) does not go up, and we add no new way to skip chapters
- **Method:** Vercel, project manois, Analytics, Pages, last 30 days

### G2 — Fewer people stop in the middle

- **Metric:** the biggest loss between two chapters of PineGo: visitors of `/started` in a chapter that never reach its `/solved`, in percent
- **Baseline:** not known yet on 2027-01-01, because counting began on 2026-12-31. Read it on 2027-01-15.
- **Target:** half of the baseline by 2027-04-01
- **Guardrail:** the real lesson of that chapter stays: the same wrong designs still fail in the tests
- **Method:** Vercel, project manois, Analytics, Pages, last 30 days; then `npm test`

### G3 — Every chapter works

- **Metric:** chapters that a player can solve in the real page, out of all chapters
- **Baseline:** 108 of 108, measured 2026-12-31. 109 of 109 on 2027-01-02, with "The page that stops the shop"
- **Target:** all of them at every push (a standard)
- **Guardrail:** the start of each chapter still fails for the reason that its story tells
- **Method:** `npm test` for the design of every chapter, and `npm run test:e2e` for the page

## Met goals
