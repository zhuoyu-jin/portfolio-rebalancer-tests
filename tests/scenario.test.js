'use strict';
// TC-A: the exact scenario from the assessment (account ABC, $100K).
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { rebalance } = require('../src/rebalancer');
const { ABC, clone, bySymbol } = require('./helpers');

describe('Account ABC - given scenario', () => {
  test('fractional shares: IBM buy 66.67, ORCL sell 45.45, others 0', () => {
    const t = bySymbol(rebalance(ABC.total, clone(ABC.positions)));
    assert.equal(t.IBM.shares, 66.67);   // 10,000 / 150
    assert.equal(t.IBM.action, 'BUY');
    assert.equal(t.ORCL.shares, -45.45); // 10,000 / 220
    assert.equal(t.ORCL.action, 'SELL');
    for (const s of ['MSFT', 'AAPL', 'HD']) {
      assert.equal(t[s].shares, 0, s);
      assert.equal(t[s].action, 'HOLD', s);
    }
  });

  test('whole shares (truncate toward zero): IBM buy 66, ORCL sell 45', () => {
    const t = bySymbol(rebalance(ABC.total, clone(ABC.positions), { wholeShares: true }));
    assert.equal(t.IBM.shares, 66);
    assert.equal(t.ORCL.shares, -45);
    assert.equal(t.MSFT.shares + t.AAPL.shares + t.HD.shares, 0);
  });

  test('whole shares are exactly cash neutral here: buy $9,900 = sell $9,900', () => {
    const t = bySymbol(rebalance(ABC.total, clone(ABC.positions), { wholeShares: true }));
    assert.equal(t.IBM.amount, 9900);
    assert.equal(t.ORCL.amount, -9900);
  });

  test('variance is reported as current% - target% (IBM -10, ORCL +10)', () => {
    const t = bySymbol(rebalance(ABC.total, clone(ABC.positions)));
    assert.equal(t.IBM.variancePct, -10);
    assert.equal(t.ORCL.variancePct, 10);
  });

  test('output keeps input order and returns one row per security', () => {
    const out = rebalance(ABC.total, clone(ABC.positions));
    assert.deepEqual(out.map((o) => o.symbol), ['IBM', 'MSFT', 'ORCL', 'AAPL', 'HD']);
  });

  test('applying the trades gets every position to zero variance (within 1 share)', () => {
    const out = rebalance(ABC.total, clone(ABC.positions));
    out.forEach((o, i) => {
      const p = ABC.positions[i];
      const value = (p.currentPct / 100) * ABC.total + o.shares * p.price;
      assert.ok(Math.abs(value - (p.targetPct / 100) * ABC.total) <= 0.005 * p.price + 1e-6, o.symbol);
    });
  });

  test('does not mutate the input', () => {
    const input = clone(ABC.positions);
    rebalance(ABC.total, input);
    assert.deepEqual(input, ABC.positions);
  });
});
