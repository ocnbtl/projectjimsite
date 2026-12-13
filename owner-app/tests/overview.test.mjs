import { test } from 'node:test';
import assert from 'node:assert/strict';
import { included, summary } from '../src/overview.ts';
import { dateKey, dayOf } from '../src/types.ts';

test('monthly totals use invoice dates and exclude voids, while outstanding covers all dates', () => {
  const invoices = [
    { date: '2026-11-10', total_cents: 20000, paid_cents: 10000 },
    { date: '2026-12-11', total_cents: 30000, paid_cents: 20000 },
    { date: '2026-12-12', total_cents: 2500, paid_cents: 2500 },
    { date: '2026-12-12', total_cents: 50000, paid_cents: 100, status: 'void' },
  ];
  const expenses = [
    { date: '2026-11-11', amount_cents: 2000, status: 'reviewed' },
    { date: '2026-12-11', amount_cents: 3150, status: 'submitted', receipt_id: 'photo' },
    { date: '2026-12-12', amount_cents: 5000, status: 'void' },
  ];
  const jobs = ['lead', 'scheduled', 'in_progress', 'archived', 'completed'].map((status) => ({ status }));
  const result = summary({ jobs, invoices, expenses }, '2026-12');
  assert.deepEqual(result, {
    paid: 22500,
    spent: 3150,
    due: 20000,
    unpaid: 2,
    missing: 1,
    review: 1,
    active: 2,
    counts: { lead: 1, scheduled: 1, in_progress: 1 },
  });
  assert.deepEqual(
    invoices.filter((r) => included(r, 'unpaid')),
    invoices.slice(0, 2),
  );
  assert.deepEqual(
    expenses.filter((r) => included(r, 'missing')),
    [expenses[0]],
  );
  assert.deepEqual(
    expenses.filter((r) => included(r, 'review')),
    [expenses[1]],
  );
  assert.deepEqual(
    expenses.filter((r) => included(r, 'reviewed')),
    [expenses[0]],
  );
  assert.deepEqual(
    expenses.filter((r) => included(r, 'void')),
    [expenses[2]],
  );
});
test('calendar maintains the local day through month and year boundaries', () => {
  for (const key of ['2026-03-08', '2026-11-01', '2026-12-31']) assert.equal(dateKey(dayOf(key)), key);
  const day = dayOf('2026-12-31');
  day.setDate(day.getDate() + 1);
  assert.equal(dateKey(day), '2027-01-01');
});
