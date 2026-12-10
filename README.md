# CRD Technical Assessment - Portfolio Rebalancing Tests

Language: **JavaScript (Node 18+)**, no dependencies - uses the built-in `node:test` runner.

```bash
npm test
```

## Layout
- `src/rebalancer.js` - reference implementation of the "application" (none was supplied, so this stands in for it).
- `tests/` - automated tests: `scenario` (given data), `edge-cases`, `validation` (negative), `invariants` (500 seeded random portfolios).
- `MANUAL_TEST_CASES.md` - 31 manual cases + open questions for the product owner.

## The logic
`variance% = current% - target%` (negative => buy). `shares = (target% - current%) x total / (100 x price)`.

| Security | Current $ | Target $ | Diff | Price | Shares |
|---|---|---|---|---|---|
| IBM | 10,000 | 20,000 | +10,000 | 150 | **BUY 66.67** (66 whole) |
| MSFT | 20,000 | 20,000 | 0 | 90 | 0 |
| ORCL | 30,000 | 20,000 | -10,000 | 220 | **SELL 45.45** (45 whole) |
| AAPL | 20,000 | 20,000 | 0 | 450 | 0 |
| HD | 20,000 | 20,000 | 0 | 70 | 0 |

Note: 66 x $150 = 45 x $220 = $9,900, so whole-share trades are exactly cash neutral.

## Assumptions
1. Current holdings are given as % of total, so held share counts are fractional (e.g. 66.67 IBM). Default mode therefore supports **fractional shares, 2 dp, round half away from zero**.
2. A **whole-share mode** truncates toward zero, so the app never buys or sells more than the target requires.
3. Target% and current% must each sum to exactly 100 (no cash line). Percentages 0-100; price and total > 0.
4. "100% vested" means every holding is sellable; vesting restrictions are out of scope.
5. Prices are static for the calculation; no fees, taxes, minimum lots or settlement.
6. Variance sign: current - target, as in the sheet.
7. Money math uses JS numbers with epsilon-safe rounding. A production system should use decimals/BigInt; I'd raise that as a risk.

## Test strategy
- **Oracle**: expected values are hand-calculated constants, not re-derived with the same formula (avoids a test that mirrors the bug).
- **Layers**: example-based (given data) -> boundary/rounding -> negative validation -> property/invariant tests (direction, cash neutrality, post-trade weights, no over-trading, idempotency, determinism). Seeded RNG makes failures reproducible.
- **Risk-based priority**: rounding and sign errors (money) first.
- **Lead view**: for a real app I'd add API/UI layers (Playwright/REST), contract tests, CI on every PR, mutation testing to prove the tests catch faults, and a data-driven CSV of scenarios owned jointly with business analysts.
