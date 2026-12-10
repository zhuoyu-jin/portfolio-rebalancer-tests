'use strict';

/**
 * Reference implementation of the rebalancing application under test.
 *
 * variance% = current% - target%        (negative => under-weight => BUY)
 * shares    = -variance% / 100 * totalAsset / price   (positive = buy, negative = sell)
 */

class RebalanceError extends Error {
  constructor(message) { super(message); this.name = 'RebalanceError'; }
}

const EPS = 1e-9;

function roundHalfAwayFromZero(value, decimals) {
  const f = 10 ** decimals;
  const r = Math.round(Math.abs(value) * f + EPS) / f;
  return value < 0 ? -r : r;
}

function truncTowardZero(value) {
  return Math.trunc(value + Math.sign(value) * EPS);
}

function assertNumber(v, name, { positive = false, min = -Infinity, max = Infinity } = {}) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new RebalanceError(`${name} must be a finite number`);
  if (positive && v <= 0) throw new RebalanceError(`${name} must be greater than 0`);
  if (v < min || v > max) throw new RebalanceError(`${name} must be between ${min} and ${max}`);
}

/**
 * @param {number} totalAsset
 * @param {{symbol:string,targetPct:number,currentPct:number,price:number}[]} positions
 * @param {{wholeShares?:boolean, decimals?:number}} [options]
 * @returns {{symbol:string,variancePct:number,action:'BUY'|'SELL'|'HOLD',shares:number,amount:number}[]}
 *   shares: signed (+buy / -sell); amount: signed cash value of the trade (+ = cash out)
 */
function rebalance(totalAsset, positions, options = {}) {
  const { wholeShares = false, decimals = 2 } = options;

  assertNumber(totalAsset, 'totalAsset', { positive: true });
  if (!Array.isArray(positions) || positions.length === 0) throw new RebalanceError('positions must be a non-empty array');

  const seen = new Set();
  let sumTarget = 0;
  let sumCurrent = 0;
  for (const p of positions) {
    if (!p || typeof p.symbol !== 'string' || p.symbol.trim() === '') throw new RebalanceError('symbol must be a non-empty string');
    if (seen.has(p.symbol)) throw new RebalanceError(`duplicate symbol ${p.symbol}`);
    seen.add(p.symbol);
    assertNumber(p.targetPct, `${p.symbol}.targetPct`, { min: 0, max: 100 });
    assertNumber(p.currentPct, `${p.symbol}.currentPct`, { min: 0, max: 100 });
    assertNumber(p.price, `${p.symbol}.price`, { positive: true });
    sumTarget += p.targetPct;
    sumCurrent += p.currentPct;
  }
  if (Math.abs(sumTarget - 100) > 1e-6) throw new RebalanceError(`target% must sum to 100 (got ${sumTarget})`);
  if (Math.abs(sumCurrent - 100) > 1e-6) throw new RebalanceError(`current% must sum to 100 (got ${sumCurrent})`);

  return positions.map((p) => {
    const variancePct = roundHalfAwayFromZero(p.currentPct - p.targetPct, 10);
    const raw = ((p.targetPct - p.currentPct) * totalAsset) / (100 * p.price);
    let shares = wholeShares ? truncTowardZero(raw) : roundHalfAwayFromZero(raw, decimals);
    if (shares === 0) shares = 0; // normalise -0
    const action = shares > 0 ? 'BUY' : shares < 0 ? 'SELL' : 'HOLD';
    return { symbol: p.symbol, variancePct, action, shares, amount: roundHalfAwayFromZero(shares * p.price, 2) };
  });
}

module.exports = { rebalance, RebalanceError };
