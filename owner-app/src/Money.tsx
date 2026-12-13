import { Export } from './Export';
import { included, openBalance } from './overview';
import { type MoneyView, type Ledger, shortDate, today, dayOf } from './types';
import { useState } from 'react';
import type { State, Editor, Row } from './types';
import { dollars, words } from './types';
import { Icon, Empty, ErrorText, Modal } from './ui';
import { ImportPanel } from './ImportPanel';
import { post } from './api';
const focusFilter = (tab: Ledger) =>
  tab === 'expenses' ? 'review' : tab === 'invoices' ? 'unpaid' : 'current';
export function Money({
  initial,
  state,
  onEdit,
  onReceipt,
  onReload,
}: {
  initial: MoneyView;
  state: State;
  onEdit: (e: Editor) => void;
  onReceipt: (r: Row) => void;
  onReload: () => Promise<void>;
}) {
  const [tab, setTab] = useState<Ledger>(initial.tab),
    [filter, setFilter] = useState(initial.filter ?? focusFilter(initial.tab)),
    [month, setMonth] = useState(initial.month ?? ''),
    [query, setQuery] = useState(''),
    [showImport, setShowImport] = useState(false),
    [error, setError] = useState(''),
    [undo, setUndo] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const period = (r: Row) => String(r.date).startsWith(month);
  const expenses = state.expenses.filter((e) => period(e) && e.status !== 'void'),
    invoices = state.invoices.filter((i) => period(i) && i.status !== 'void');
  const spent = expenses.reduce((s, e) => s + Number(e.amount_cents), 0),
    paid = invoices.reduce((s, i) => s + Number(i.paid_cents), 0),
    outstanding = invoices.reduce((s, i) => s + Number(i.total_cents) - Number(i.paid_cents), 0);

  const names = new Map(state.jobs.map((j) => [j.id, j.title]));
  const rows = state[tab].filter(
    (r) =>
      period(r) &&
      included(r, filter) &&
      [
        r.vendor,
        r.category,
        r.vehicle,
        r.purpose,
        r.number,
        r.customer,
        r.submitted_by,
        names.get(String(r.job_id)),
        r.notes,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const filters = [
    ['current', tab === 'expenses' ? 'All expenses' : tab === 'invoices' ? 'All invoices' : 'All trips'],
    ...(tab === 'expenses'
      ? [
          ['review', 'Needs review'],
          ['reviewed', 'Reviewed'],
          ['missing', 'Missing receipts'],
        ]
      : tab === 'invoices'
        ? [
            ['unpaid', 'Unpaid invoices'],
            ['paid', 'Paid invoices'],
          ]
        : []),
    ['void', 'Voided'],
  ];
  const subtotal = rows.reduce(
    (sum, r) =>
      sum +
      Number(
        tab === 'expenses'
          ? r.amount_cents
          : tab === 'mileage'
            ? Number(r.end_tenths) - Number(r.start_tenths)
            : openBalance(r),
      ),
    0,
  );
  async function undoBatch() {
    if (!undo) return;
    setBusy(true);
    setError('');
    try {
      await post(`import/${undo}/undo`, {});
      await onReload();
      setUndo(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not undo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="section-heading">
        <label className="period">
          Show totals for{' '}
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">All time</option>
            {[
              ...new Set([
                today().slice(0, 7),
                ...state.expenses
                  .concat(state.mileage, state.invoices)
                  .map((r) => String(r.date).slice(0, 7)),
              ]),
            ]
              .sort()
              .reverse()
              .map((m) => (
                <option key={m} value={m}>
                  {dayOf(m + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="totals">
        {[
          ['Paid on invoices', paid],
          ['Expenses', spent],
          ['Still owed', outstanding],
        ].map(([label, n]) => (
          <div className="panel" key={label}>
            <span>{label}</span>
            <strong>{dollars(n)}</strong>
          </div>
        ))}
      </div>
      <details className="totals-help">
        <summary>How do these totals work?</summary>
        <p>
          The month applies to the whole page. We use the date on each invoice or expense and skip voided
          records. Payments count toward the original invoice, even if the customer paid later.
        </p>
        <p>
          Search and the menu below narrow the list and its subtotal. The three numbers above stay the same.
        </p>
      </details>
      <section className="panel">
        <div className="section-heading">
          <div className="tabs">
            {(['expenses', 'mileage', 'invoices'] as const).map((t) => (
              <button
                className={tab === t ? 'active' : ''}
                aria-pressed={tab === t}
                key={t}
                onClick={() => {
                  setTab(t);
                  setFilter(focusFilter(t));
                  setQuery('');
                }}
              >
                {words(t)}
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => onEdit({ kind: tab })}>
            <Icon name="plus" />
            {tab === 'mileage' ? 'Log mileage' : tab === 'invoices' ? 'Record invoice' : 'Add expense'}
          </button>
        </div>
        <div className="list-tools">
          <label className="search">
            <Icon name="search" />
            <input
              type="search"
              placeholder={'Search ' + tab}
              aria-label={'Search ' + tab}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select aria-label="Record filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            {filters.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="split">
          <small role="status">
            Showing {rows.length} {rows.length === 1 ? 'record' : 'records'}
            {filter !== 'void' &&
              ' · ' +
                (tab === 'mileage'
                  ? (subtotal / 10).toFixed(1) + ' mi'
                  : tab === 'invoices' && filter === 'paid'
                    ? dollars(rows.reduce((a, r) => a + Number(r.paid_cents), 0)) + ' paid'
                    : dollars(subtotal) + (tab === 'invoices' ? ' due' : ''))}
          </small>
          {(query || filter !== focusFilter(tab) || month) && (
            <button
              className="link"
              onClick={() => {
                setMonth('');
                setQuery('');
                setFilter(focusFilter(tab));
              }}
            >
              Reset filters
            </button>
          )}
        </div>
        {!rows.length ? (
          <Empty
            title={
              !query && filter === 'review'
                ? 'No expenses waiting for review'
                : !query && filter === 'unpaid'
                  ? 'No unpaid invoices'
                  : 'No matching records'
            }
            action={
              filter !== 'current' ? (
                <button
                  onClick={() => {
                    setFilter('current');
                    setQuery('');
                  }}
                >
                  Show {filters[0][1].toLowerCase()}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="record-list">
            {rows.map((row) => (
              <div className={row.status === 'void' ? 'record-row void' : 'record-row'} key={row.id}>
                <span>
                  <strong>
                    {tab === 'expenses'
                      ? row.vendor
                      : tab === 'mileage'
                        ? row.vehicle
                        : row.number + ' · ' + row.customer}
                  </strong>
                  <small>
                    {shortDate(row.date)} ·{' '}
                    {tab === 'expenses' ? row.category : tab === 'mileage' ? row.purpose : row.source} ·{' '}
                    {words(row.status)}
                  </small>
                  <small>
                    {[names.get(String(row.job_id)), row.submitted_by].filter(Boolean).join(' · ')}
                  </small>
                  {tab === 'invoices' && row.status !== 'void' && (
                    <small>
                      {dollars(row.paid_cents)} paid · {dollars(openBalance(row))} due
                    </small>
                  )}
                </span>
                <div className="actions">
                  <strong>
                    {tab === 'expenses'
                      ? dollars(row.amount_cents)
                      : tab === 'mileage'
                        ? ((Number(row.end_tenths) - Number(row.start_tenths)) / 10).toFixed(1) + ' mi'
                        : dollars(row.total_cents)}
                  </strong>
                  <button onClick={() => onEdit({ kind: tab, row })}>Edit</button>
                  {tab === 'expenses' && (row.receipt_id || row.status !== 'void') && (
                    <button onClick={() => onReceipt(row)}>
                      {row.receipt_id ? 'Receipt' : 'Add receipt'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="actions transfer">
          <button onClick={() => setShowImport(true)}>Import CSV</button>
          <Export kinds={[tab]} all />
        </div>
      </section>
      <section className="activity">
        <h2>Import history</h2>
        {!state.imports.length ? (
          <p className="muted">
            Reviewed file imports will appear here. No accounting app is connected for live synchronization.
          </p>
        ) : (
          state.imports.map((b) => (
            <div className="record-row" key={b.id}>
              <span>
                <strong>
                  {b.source} · {b.row_count} {b.kind}
                </strong>
                <small>
                  {b.created_at} UTC · {b.undone ? 'Undone' : 'Imported'}
                </small>
              </span>
              {!b.undone && <button onClick={() => setUndo(b.id)}>Undo import</button>}
            </div>
          ))
        )}
      </section>
      {showImport && <ImportPanel state={state} onClose={() => setShowImport(false)} onSaved={onReload} />}
      {undo && (
        <Modal title="Undo this import?" onClose={() => !busy && setUndo(null)}>
          <p>
            This keeps the history and marks unedited imported records as void. It does not delete receipts or
            change your external accounting app.
          </p>
          <ErrorText message={error} />
          <div className="form-actions">
            <button onClick={() => setUndo(null)} disabled={busy}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                void undoBatch();
              }}
              disabled={busy}
            >
              {busy ? 'Working…' : 'Undo import'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
