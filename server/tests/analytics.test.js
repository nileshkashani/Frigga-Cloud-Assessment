import test from 'node:test';
import assert from 'node:assert/strict';
import { percentChange, projectMonthEnd, findAnomalies } from '../src/services/analytics.js';

test('percentage change handles increases, decreases, and zero baseline', () => {
  assert.equal(percentChange(150, 100), 50);
  assert.equal(percentChange(50, 100), -50);
  assert.equal(percentChange(200, 0), 100);
  assert.equal(percentChange(0, 0), 0);
});

test('month projection scales daily spend to full month', () => {
  assert.equal(projectMonthEnd(1000, 10, 30), 3000);
  assert.equal(projectMonthEnd(1000, 0, 30), 0);
});

test('anomaly detection requires sufficient history and a material increase', () => {
  assert.deepEqual(
    findAnomalies([
      { date: '2026-01-01', amountMinor: 2000 },
      { date: '2026-01-02', amountMinor: 3000 },
      { date: '2026-01-03', amountMinor: 2000 },
    ]),
    [],
  );
  const rows = [1000, 1200, 900, 5000].map((amountMinor, index) => ({
    date: `2026-01-0${index + 1}`,
    amountMinor,
  }));
  assert.equal(findAnomalies(rows).length, 1);
  assert.equal(findAnomalies(rows)[0].increasePercent, 384);
  assert.deepEqual(findAnomalies(rows, { minBaselineMinor: 2000 }), []);
});
