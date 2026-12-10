# Manual Test Cases - Portfolio Rebalancer

Formula under test: `shares = (target% - current%) x TotalAsset / (100 x price)`; positive = BUY, negative = SELL.
Priority: P1 = must pass for release, P2 = should, P3 = nice to have. "Auto" = covered by the automated suite.

## A. Functional - core calculation
| ID | Title | Input | Steps | Expected | Pri | Auto |
|----|-------|-------|-------|----------|-----|------|
| TC-01 | Given scenario (fractional) | Account ABC table, $100,000 | Enter data, run rebalance | IBM BUY 66.67; ORCL SELL 45.45; MSFT/AAPL/HD 0 | P1 | scenario.test |
| TC-02 | Given scenario (whole shares) | Same, whole-share mode | Run | IBM BUY 66; ORCL SELL 45; others 0 | P1 | scenario.test |
| TC-03 | Buy and sell values reconcile | TC-01 | Multiply shares x price | Buy $10,000 = Sell $10,000 (fractional); $9,900 each (whole) | P1 | scenario.test |
| TC-04 | Variance sign convention | TC-01 | Inspect variance column | IBM -10, ORCL +10 | P2 | scenario.test |
| TC-05 | Already balanced | current% = target% for all | Run | All HOLD, 0 shares, no trades generated | P1 | edge-cases |
| TC-06 | Only one under-weight / one over-weight | 2 securities 49/51 vs 50/50 | Run | One BUY, one SELL equal in value | P1 | edge-cases |
| TC-07 | Many securities, multiple buys and sells | 5+ securities, mixed variance | Run | Each result matches hand calculation; net cash ~ 0 | P1 | invariants |
| TC-08 | Full rotation | A 100%->0%, B 0%->100% | Run | Sell all A, buy B with proceeds | P2 | edge-cases |
| TC-09 | Single security | 1 security 100/100 | Run | HOLD | P3 | edge-cases |
| TC-10 | Target 0% (liquidate) / current 0% (new position) | Mixed | Run | Liquidation sells everything; new position buys target value | P2 | edge-cases |

## B. Rounding and precision
| ID | Title | Input | Expected | Pri | Auto |
|----|-------|-------|----------|-----|------|
| TC-11 | Fractional shares rounded to 2 dp, half away from zero | 0.625 shares | BUY 0.63 / SELL 0.63 symmetric | P1 | edge-cases |
| TC-12 | Whole-share mode truncates toward zero | 66.67 / -45.45 | 66 / -45 (never over-buy or over-sell) | P1 | edge-cases |
| TC-13 | Drift less than one share (whole mode) | 0.6 share | 0, HOLD | P2 | edge-cases |
| TC-14 | Decimal percentages | 33.33 / 33.33 / 33.34 | Matches hand calc; sums to zero | P2 | edge-cases |
| TC-15 | Very large total / very low price | $1e12, $0.01 | No overflow, no precision loss in displayed value | P2 | edge-cases |
| TC-16 | Repeating decimals (1/3 splits) | 3 equal targets | Rounding residual < 1 share per security | P2 | invariants |

## C. Validation / negative
| ID | Title | Input | Expected | Pri | Auto |
|----|-------|-------|----------|-----|------|
| TC-17 | Target% total != 100 | 99 or 101 | Clear error, no trades | P1 | validation |
| TC-18 | Current% total != 100 | 99 or 101 | Clear error | P1 | validation |
| TC-19 | Total asset 0 / negative / blank / text | - | Error | P1 | validation |
| TC-20 | Price 0 / negative / blank / text | - | Error (no divide by zero / Infinity) | P1 | validation |
| TC-21 | Negative or >100 percentage | -1, 101 | Error | P1 | validation |
| TC-22 | Duplicate security | IBM twice | Error | P2 | validation |
| TC-23 | Empty portfolio / missing symbol | - | Error | P2 | validation |
| TC-24 | Special characters / very long symbol / whitespace | `IBM `, `<script>` | Trimmed or rejected, never executed or echoed unescaped | P3 | manual |

## D. Non-functional / exploratory
| ID | Title | Steps | Expected | Pri |
|----|-------|-------|----------|-----|
| TC-25 | Idempotency | Apply the trades, rerun | No further trades | P1 (auto) |
| TC-26 | Determinism | Run same input 10x | Identical output | P2 (auto) |
| TC-27 | Input not mutated | Compare input before/after | Unchanged | P2 (auto) |
| TC-28 | Performance | 5,000 securities | Result < 1s | P3 |
| TC-29 | Locale / number format | Comma decimal, thousands separators | Parsed correctly or rejected | P3 |
| TC-30 | UI/API contract (if applicable) | Check field names, types, status codes (400 on invalid), output order | Matches spec | P2 |
| TC-31 | Rounding visible to user | Displayed vs stored value | Displayed shares x price reconciles to cash shown | P2 |

## E. Items to raise with the Product Owner (open questions)
1. Fractional shares allowed? What precision? 2. Round up, down, or half-up? 3. Whole-share leftover cash: held as cash or redistributed? 4. Cash line / tolerance band (e.g. skip trades under 0.5% drift)? 5. Minimum trade size and lot sizes? 6. Do fees/taxes/settlement matter? 7. "100% vested" - unvested holdings excluded from sell? 8. Price source and timestamp.
