import { JobClock } from './JobClock';
import { useState } from 'react';
import type { State, Editor, Row } from './types';
import { dollars, words, shortDate } from './types';
import { statuses } from '../shared/validation';
import { JobRow } from './Today';
import { openBalance } from './overview';
import { post } from './api';
import { Empty, Icon, Field, Form, ErrorText } from './ui';

export function Jobs({
  state,
  filter,
  setFilter,
  onEdit,
  selected,
  onSelect,
  onReload,
  onReceipt,
}: {
  state: State;
  filter: string;
  setFilter: (v: string) => void;
  onEdit: (editor: Editor) => void;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onReceipt: (row: Row) => void;
  onReload: () => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const job = state.jobs.find((j) => j.id === selected);
  if (job)
    return (
      <JobDetail
        key={job.id}
        job={job}
        state={state}
        onEdit={onEdit}
        onBack={() => onSelect(null)}
        onReload={onReload}
        onReceipt={onReceipt}
      />
    );

  const jobs = state.jobs.filter(
    (j) =>
      (filter === 'all' ||
        j.status === filter ||
        (filter === 'active' && (j.status === 'scheduled' || j.status === 'in_progress'))) &&
      [j.title, j.customer_name, j.address].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className="panel job-section">
      <div className="list-tools">
        <label className="search">
          <Icon name="search" />
          <input
            aria-label="Find a job"
            placeholder="Job, customer or address"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="Job status" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {['all', 'active', ...statuses].map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All jobs' : s === 'active' ? 'Active jobs' : words(s)}
            </option>
          ))}
        </select>
      </div>
      <small>
        {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
      </small>
      {jobs.length ? (
        jobs.map((j) => (
          <JobRow
            key={j.id}
            job={j}
            open={(id) => {
              onSelect(id);
              window.scrollTo(0, 0);
            }}
            showDate
          />
        ))
      ) : (
        <Empty
          title={state.jobs.length ? 'No matching jobs' : 'No jobs yet'}
          action={
            state.jobs.length ? (
              <button
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                Reset filters
              </button>
            ) : state.me.role === 'owner' ? (
              <button className="primary" onClick={() => onEdit({ kind: 'jobs' })}>
                Create a job
              </button>
            ) : undefined
          }
        >
          {state.me.role === 'crew' ? 'Your assigned jobs will appear here.' : null}
        </Empty>
      )}
    </section>
  );
}
function JobDetail({
  job,
  state,
  onEdit,
  onBack,
  onReload,
  onReceipt,
}: {
  job: Row;
  state: State;
  onEdit: (editor: Editor) => void;
  onBack: () => void;
  onReceipt: (row: Row) => void;
  onReload: () => Promise<void>;
}) {
  const [tab, setTab] = useState('Details'),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const owner = state.me.role === 'owner';
  const expenses = state.expenses.filter((e) => e.job_id === job.id && e.status !== 'void'),
    invoices = state.invoices.filter((i) => i.job_id === job.id && i.status !== 'void'),
    miles = state.mileage.filter((m) => m.job_id === job.id && m.status !== 'void');
  const spent = expenses.reduce((s, e) => s + Number(e.amount_cents), 0),
    paid = invoices.reduce((s, i) => s + Number(i.paid_cents), 0);
  async function save(path: string, data: unknown) {
    setBusy(true);
    setError('');
    try {
      await post(path, data);
      await onReload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel job-detail">
      <button className="text-button" onClick={onBack}>
        <Icon name="back" />
        Back to jobs
      </button>
      <div className="section-heading">
        <div>
          <h2>{job.title}</h2>
          <p className="muted">
            {job.customer_name} <span className={'badge ' + job.status}>{words(job.status)}</span>
          </p>
        </div>
        {owner && <button onClick={() => onEdit({ kind: 'jobs', row: job })}>Edit job</button>}
      </div>
      {!owner && <JobClock state={state} job={job} onReload={onReload} />}
      <div className="tabs detail-tabs">
        {['Details', 'Updates', 'Expenses', 'Mileage', ...(owner ? ['Invoices', 'Crew'] : [])].map((t) => (
          <button
            key={t}
            className={tab === t ? 'active' : ''}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <ErrorText message={error} />
      {tab === 'Details' && (
        <div className="detail-grid">
          <div>
            <dl>
              <dt>Address</dt>
              <dd>{job.address || 'Not added'}</dd>
              <dt>Scheduled</dt>
              <dd>{shortDate(job.scheduled_date)}</dd>
              <dt>Travel logged</dt>
              <dd>
                {(
                  miles.reduce((sum, m) => sum + Number(m.end_tenths) - Number(m.start_tenths), 0) / 10
                ).toFixed(1)}{' '}
                mi
              </dd>
              <dt>Customer phone</dt>
              <dd>
                {job.customer_phone ? (
                  <a href={'tel:' + job.customer_phone}>{job.customer_phone}</a>
                ) : (
                  'Not added'
                )}
              </dd>
              <dt>Work details</dt>
              <dd className="preserve">{job.scope || 'No work details yet.'}</dd>
            </dl>
            <h3>Crew</h3>
            <p>
              {state.assignments
                .filter((a) => a.job_id === job.id)
                .map((a) => a.name)
                .join(', ') || 'No crew assigned.'}
            </p>
          </div>
          {owner && (
            <aside className="financial-summary">
              <h3>Job finances</h3>
              <dl>
                <dt>Quoted</dt>
                <dd>{dollars(job.quoted_cents)}</dd>
                <dt>Recorded payments</dt>
                <dd>{dollars(paid)}</dd>
                <dt>Invoice balance</dt>
                <dd>{dollars(invoices.reduce((s, i) => s + openBalance(i), 0))}</dd>
                <dt>Recorded expenses</dt>
                <dd>{dollars(spent)}</dd>
                <dt>Payments less expenses</dt>
                <dd>{dollars(paid - spent)}</dd>
              </dl>
              <small>Based on entered records only. Other costs may apply.</small>
              <h3>Private notes</h3>
              <p className="preserve">{job.owner_notes || 'No private notes.'}</p>
              <button onClick={() => onEdit({ kind: 'invoices', jobId: job.id })}>Record invoice</button>
            </aside>
          )}
        </div>
      )}
      {tab === 'Invoices' && owner && (
        <>
          <div className="section-heading">
            <h3>Invoices</h3>
            <button onClick={() => onEdit({ kind: 'invoices', jobId: job.id })}>Record invoice</button>
          </div>
          {!invoices.length && <Empty title="No invoices recorded" />}
          {invoices.map((i) => (
            <div className="record-row" key={i.id}>
              <span>
                <strong>
                  {i.number} · {dollars(i.total_cents)}
                </strong>
                <small>
                  {shortDate(i.date)} · {dollars(i.paid_cents)} paid · {dollars(openBalance(i))} due
                </small>
              </span>
              <button onClick={() => onEdit({ kind: 'invoices', row: i })}>Edit invoice</button>
            </div>
          ))}
        </>
      )}
      {tab === 'Updates' && (
        <>
          <Form
            key={state.notes.length}
            onSubmit={(data) => {
              void save(`jobs/${job.id}/notes`, { id: crypto.randomUUID(), body: data.get('body') });
            }}
          >
            <Field label="Add a job update">
              <textarea disabled={busy} name="body" required rows={3} maxLength={4000} />
            </Field>
            <button className="primary" disabled={busy}>
              {busy ? 'Saving…' : 'Post update'}
            </button>
          </Form>
          <div className="notes">
            {state.notes
              .filter((n) => n.job_id === job.id)
              .map((n) => (
                <article key={n.id}>
                  <p className="preserve">{n.body}</p>
                  <small>
                    {n.author} · {n.created_at} UTC
                  </small>
                </article>
              ))}
          </div>
        </>
      )}
      {tab === 'Expenses' && (
        <>
          <div className="section-heading">
            <p>{owner ? 'Job expenses' : 'Your submissions for this job'}</p>
            <button className="primary" onClick={() => onEdit({ kind: 'expenses', jobId: job.id })}>
              Add expense
            </button>
          </div>
          {expenses.length ? (
            expenses.map((e) => (
              <div className="record-row" key={e.id}>
                <span>
                  <strong>{e.vendor}</strong>
                  <small>
                    {shortDate(e.date)} · {e.category} · {e.submitted_by} · {words(e.status)}
                  </small>
                </span>
                <span>
                  {dollars(e.amount_cents)}
                  {(owner || e.status === 'submitted') && (
                    <button onClick={() => onEdit({ kind: 'expenses', row: e })}>Edit</button>
                  )}
                  {(e.receipt_id || owner || e.status === 'submitted') && (
                    <button onClick={() => onReceipt(e)}>{e.receipt_id ? 'Receipt' : 'Add receipt'}</button>
                  )}
                </span>
              </div>
            ))
          ) : (
            <Empty title="No expenses recorded" />
          )}
        </>
      )}
      {tab === 'Mileage' && (
        <>
          <div className="section-heading">
            <p>{owner ? 'Job mileage' : 'Your mileage for this job'}</p>
            <button className="primary" onClick={() => onEdit({ kind: 'mileage', jobId: job.id })}>
              Log mileage
            </button>
          </div>
          {miles.length ? (
            miles.map((m) => (
              <div className="record-row" key={m.id}>
                <span>
                  <strong>
                    {m.vehicle} · {((Number(m.end_tenths) - Number(m.start_tenths)) / 10).toFixed(1)} miles
                  </strong>
                  <small>
                    {shortDate(m.date)} · {m.purpose}
                  </small>
                </span>
                <button onClick={() => onEdit({ kind: 'mileage', row: m })}>Edit</button>
              </div>
            ))
          ) : (
            <Empty title="No mileage recorded" />
          )}
        </>
      )}
      {tab === 'Crew' && owner && (
        <Form
          onSubmit={(data) => {
            void save(`jobs/${job.id}/assignments`, { users: data.getAll('crew') });
          }}
        >
          <p>Only assigned crew members can see this job.</p>
          {state.team
            .filter((u) => u.active && u.role === 'crew')
            .map((u) => (
              <label className="check" key={u.id}>
                <input
                  type="checkbox"
                  name="crew"
                  value={u.id}
                  defaultChecked={state.assignments.some((a) => a.job_id === job.id && a.user_id === u.id)}
                />
                {u.name}
              </label>
            ))}
          {!state.team.some((u) => u.role === 'crew' && u.active) && (
            <p className="muted">Add crew accounts in Team first.</p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save assignments'}
          </button>
        </Form>
      )}
    </section>
  );
}
