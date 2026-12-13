import type { Row, State } from './types';
export const openBalance = (row: Row) => Number(row.total_cents) - Number(row.paid_cents);
export function included(row: Row, filter = 'current') {
  if (filter === 'void') return row.status === 'void';
  if (row.status === 'void') return false;
  switch (filter) {
    case 'missing':
      return !row.receipt_id;
    case 'review':
      return row.status === 'submitted';
    case 'reviewed':
      return row.status === 'reviewed';
    case 'unpaid':
      return openBalance(row) > 0;
    case 'paid':
      return openBalance(row) === 0;
    default:
      return true;
  }
}
export function summary(state: Pick<State, 'invoices' | 'expenses' | 'jobs'>, month: string) {
  const invoices = state.invoices.filter((i) => included(i));
  const expenses = state.expenses.filter((e) => included(e));
  const during = (r: Row) => String(r.date).startsWith(month);
  const count = (status: string) => state.jobs.filter((j) => j.status === status).length;
  const counts = { lead: count('lead'), scheduled: count('scheduled'), in_progress: count('in_progress') };
  return {
    counts,
    active: counts.scheduled + counts.in_progress,
    paid: invoices.filter(during).reduce((sum, i) => sum + Number(i.paid_cents), 0),
    spent: expenses.filter(during).reduce((sum, e) => sum + Number(e.amount_cents), 0),
    due: invoices.reduce((sum, i) => sum + openBalance(i), 0),
    unpaid: invoices.filter((i) => included(i, 'unpaid')).length,
    review: expenses.filter((e) => included(e, 'review')).length,
    missing: expenses.filter((e) => included(e, 'missing')).length,
  };
}
