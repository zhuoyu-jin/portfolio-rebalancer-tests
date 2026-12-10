'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { rebalance } = require('../src/rebalancer');
const { bySymbol } = require('./helpers');

const P = (symbol, targetPct, currentPct, price) => ({ symbol, targetPct, currentPct, price });

describe('Edge cases', () => {
  test('already balanced portfolio -> all HOLD, zero shares', () => {
    const out = rebalance(50000, [P('A', 50, 50, 10), P('B', 50, 50, 20)]);
    assert.ok(out.every((o) => o.shares === 0 && o.action === 'HOLD'));
  });

  test('single security at 100% -> nothing to do', () => {
    assert.deepEqual(rebalance(1000, [P('A', 100, 100, 5)])[0].shares, 0);
  });

  test('full rotation: sell all of A, buy all of B', () => {
    const t = bySymbol(rebalance(10000, [P('A', 0, 100, 50), P('B', 100, 0, 25)]));
    assert.equal(t.A.shares, -200);
    assert.equal(t.B.shares, 400);
  });

  test('target 0% with current 0% is a HOLD, not a divide error', () => {
    const t = bySymbol(rebalance(1000, [P('A', 100, 100, 10), P('B', 0, 0, 10)]));
    assert.equal(t.B.shares, 0);
  });

  test('fractional percentages (33.33 / 33.33 / 33.34)', () => {
    const t = bySymbol(rebalance(100000, [P('A', 33.33, 40, 100), P('B', 33.33, 30, 100), P('C', 33.34, 30, 100)]));
    assert.equal(t.A.shares, -66.7);  // -6.67% * 100k / 100
    assert.equal(t.B.shares, 33.3);
    assert.equal(t.C.shares, 33.4);
  });

  test('rounding boundary: 0.625 shares rounds half-up to 0.63 (and -0.625 to -0.63)', () => {
    const t = bySymbol(rebalance(1000, [P('A', 50, 49, 16), P('B', 50, 51, 16)]));
    assert.equal(t.A.shares, 0.63);
    assert.equal(t.B.shares, -0.63);
  });

  test('whole shares: less than one share of drift -> 0 (never over-trades)', () => {
    const t = bySymbol(rebalance(1000, [P('A', 50, 49, 16), P('B', 50, 51, 16)], { wholeShares: true }));
    assert.equal(t.A.shares, 0);
    assert.equal(t.B.shares, 0);
  });

  test('whole shares truncate toward zero for buys and sells', () => {
    const t = bySymbol(rebalance(100000, [P('A', 20, 10, 150), P('B', 80, 90, 150)], { wholeShares: true }));
    assert.equal(t.A.shares, 66);   // 66.67
    assert.equal(t.B.shares, -66);  // -66.67
  });

  test('very large account and very small price', () => {
    const t = bySymbol(rebalance(1e12, [P('A', 60, 50, 0.01), P('B', 40, 50, 1000)]));
    assert.equal(t.A.shares, 1e12 * 0.1 / 0.01);
    assert.equal(t.B.shares, -1e12 * 0.1 / 1000);
  });

  test('configurable precision (4 dp)', () => {
    const t = bySymbol(rebalance(100000, [P('IBM', 20, 10, 150), P('X', 80, 90, 150)], { decimals: 4 }));
    assert.equal(t.IBM.shares, 66.6667);
  });

  test('no negative zero in output', () => {
    const out = rebalance(1000, [P('A', 50, 50, 3), P('B', 50, 50, 3)]);
    assert.ok(out.every((o) => Object.is(o.shares, 0)));
  });
});
