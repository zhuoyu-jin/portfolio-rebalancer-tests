'use strict';
const assert = require('node:assert/strict');

/** The scenario given in the assessment. */
const ABC = {
  total: 100000,
  positions: [
    { symbol: 'IBM',  targetPct: 20, currentPct: 10, price: 150 },
    { symbol: 'MSFT', targetPct: 20, currentPct: 20, price: 90 },
    { symbol: 'ORCL', targetPct: 20, currentPct: 30, price: 220 },
    { symbol: 'AAPL', targetPct: 20, currentPct: 20, price: 450 },
    { symbol: 'HD',   targetPct: 20, currentPct: 20, price: 70 },
  ],
};

const clone = (o) => JSON.parse(JSON.stringify(o));
const bySymbol = (trades) => Object.fromEntries(trades.map((t) => [t.symbol, t]));

function assertClose(actual, expected, tol = 1e-9, msg = '') {
  assert.ok(Math.abs(actual - expected) <= tol, `${msg} expected ${expected} but got ${actual}`);
}

module.exports = { ABC, clone, bySymbol, assertClose };
