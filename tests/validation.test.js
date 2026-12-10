'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { rebalance, RebalanceError } = require('../src/rebalancer');
const { ABC, clone } = require('./helpers');

const bad = (mutate, total = ABC.total) => {
  const pos = clone(ABC.positions);
  mutate(pos);
  return () => rebalance(total, pos);
};
const rejects = (fn) => assert.throws(fn, RebalanceError);

describe('Input validation (negative tests)', () => {
  test('total asset: zero / negative / NaN / string / null', () => {
    for (const v of [0, -1, NaN, Infinity, '100000', null, undefined]) rejects(() => rebalance(v, clone(ABC.positions)));
  });
  test('empty or non-array positions', () => {
    rejects(() => rebalance(1000, []));
    rejects(() => rebalance(1000, null));
    rejects(() => rebalance(1000, {}));
  });
  test('price zero / negative / non-numeric', () => {
    for (const v of [0, -5, NaN, '150', null]) rejects(bad((p) => { p[0].price = v; }));
  });
  test('percentages negative or above 100', () => {
    rejects(bad((p) => { p[0].targetPct = -1; }));
    rejects(bad((p) => { p[0].currentPct = 101; }));
  });
  test('target% not summing to 100', () => rejects(bad((p) => { p[0].targetPct = 19; })));
  test('current% not summing to 100', () => rejects(bad((p) => { p[0].currentPct = 11; })));
  test('duplicate symbol', () => rejects(bad((p) => { p[1].symbol = 'IBM'; })));
  test('blank / missing symbol', () => {
    rejects(bad((p) => { p[0].symbol = '  '; }));
    rejects(bad((p) => { delete p[0].symbol; }));
  });
  test('null entry in positions', () => rejects(bad((p) => { p[0] = null; })));
});
