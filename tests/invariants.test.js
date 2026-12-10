'use strict';
// Property-style tests: seeded random portfolios, checking rules that must hold for ANY input.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { rebalance } = require('../src/rebalancer');

function rng(seed) { // mulberry32 - deterministic so failures are reproducible
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function split100(r, n) { // n integer percentages summing to 100 (each >= 0)
  const cuts = [0, 100, ...Array.from({ length: n - 1 }, () => randInt(r, 0, 100))].sort((a, b) => a - b);
  return cuts.slice(1).map((c, i) => c - cuts[i]);
}
function portfolio(r) {
  const n = randInt(r, 1, 8);
  const tg = split100(r, n), cu = split100(r, n);
  return {
    total: randInt(r, 1000, 10_000_000),
    positions: tg.map((t, i) => ({ symbol: `S${i}`, targetPct: t, currentPct: cu[i], price: randInt(r, 100, 100000) / 100 })),
  };
}

describe('Invariants over 500 seeded random portfolios', () => {
  const r = rng(20240607);
  const cases = Array.from({ length: 500 }, () => portfolio(r));

  test('direction: variance<0 => BUY, >0 => SELL, 0 => HOLD', () => {
    for (const { total, positions } of cases) {
      rebalance(total, positions).forEach((o, i) => {
        const v = positions[i].currentPct - positions[i].targetPct;
        if (v < 0) assert.ok(o.shares >= 0 && (o.shares > 0 || o.action === 'HOLD'));
        if (v > 0) assert.ok(o.shares <= 0);
        if (v === 0) assert.equal(o.shares, 0);
      });
    }
  });

  test('fractional mode: post-trade value within half a rounding step of target', () => {
    for (const { total, positions } of cases) {
      rebalance(total, positions).forEach((o, i) => {
        const p = positions[i];
        const after = (p.currentPct / 100) * total + o.shares * p.price;
        assert.ok(Math.abs(after - (p.targetPct / 100) * total) <= 0.005 * p.price + 1e-6);
      });
    }
  });

  test('fractional mode: portfolio is cash-neutral (sum of trades ~ 0)', () => {
    for (const { total, positions } of cases) {
      const net = rebalance(total, positions).reduce((s, o, i) => s + o.shares * positions[i].price, 0);
      const tol = 0.005 * positions.reduce((s, p) => s + p.price, 0) + 1e-6;
      assert.ok(Math.abs(net) <= tol, `net ${net} > ${tol}`);
    }
  });

  test('whole-share mode: integers only, never over-trades, residual < 1 share', () => {
    for (const { total, positions } of cases) {
      rebalance(total, positions, { wholeShares: true }).forEach((o, i) => {
        const p = positions[i];
        const exact = ((p.targetPct - p.currentPct) * total) / (100 * p.price);
        assert.ok(Number.isInteger(o.shares));
        assert.ok(Math.abs(o.shares) <= Math.abs(exact) + 1e-6);
        assert.ok(Math.abs(exact - o.shares) < 1 + 1e-6);
      });
    }
  });

  test('idempotent: re-running with post-trade weights gives no trades', () => {
    for (const { total, positions } of cases) {
      const out = rebalance(total, positions);
      const next = positions.map((p, i) => ({ ...p, currentPct: p.targetPct }));
      assert.ok(rebalance(total, next).every((o) => o.shares === 0));
      assert.equal(out.length, positions.length);
    }
  });

  test('deterministic: same input twice gives identical output', () => {
    for (const { total, positions } of cases.slice(0, 50)) {
      assert.deepEqual(rebalance(total, positions), rebalance(total, positions));
    }
  });
});
