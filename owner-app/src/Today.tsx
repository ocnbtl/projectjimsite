import { useState } from 'react';
import { dateKey, dayOf, dollars, words, type State, type Row, type MoneyView, type Editor } from './types';
import { Icon } from './ui';
import { summary } from './overview';

export function JobRow({
  job,
  open,
  showDate = false,
}: {
  job: Row;
  open: (id: string) => void;
  showDate?: boolean;
}) {
  return (
    <button className="job-row" onClick={() => open(job.id)}>
      <span>
        <strong>{job.title}</strong>
        <small>{job.customer_name}</small>
        {job.address && (
          <small>
            <Icon name="pin" size={14} />
            {job.address}
          </small>
        )}
      </span>
      <span className="row-meta">
        <span className={'badge ' + job.status}>{words(job.status)}</span>
        {showDate && (
          <small>
            {job.scheduled_date
              ? dayOf(String(job.scheduled_date)).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : 'No date'}
          </small>
        )}
      </span>
      <Icon name="next" size={18} />
    </button>
  );
}
type Props = {
  state: State;
  today: string;
  day: string;
  pick: (value: string) => void;
  open: (id: string) => void;
  jobs: (filter: string) => void;
  money: (view: MoneyView) => void;
  edit: (e: Editor) => void;
};
export function Today({ state, today, day, pick, open, jobs, money, edit }: Props) {
  const owner = state.me.role === 'owner';
  const month = today.slice(0, 7),
    monthName = dayOf(today).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const { counts, active, paid, spent, due, review, missing, unpaid } = summary(state, month);
  const shift = (days: number) => {
    const d = dayOf(day);
    d.setDate(d.getDate() + days);
    return dateKey(d);
  };
  const week = Array.from({ length: 7 }, (_, i) => shift(i - dayOf(day).getDay()));
  const jobCounts = new Map<string, number>();
  for (const job of state.jobs)
    if (job.status !== 'archived' && job.scheduled_date) {
      const date = String(job.scheduled_date);
      jobCounts.set(date, (jobCounts.get(date) ?? 0) + 1);
    }
  const scheduled = state.jobs.filter((j) => j.status !== 'archived' && j.scheduled_date === day);
  const stages = [
    ['lead', 'Leads', counts.lead, 'New opportunities'],
    ['scheduled', 'Scheduled', counts.scheduled, 'On the calendar'],
    ['in_progress', 'In progress', counts.in_progress, 'Work underway'],
  ] as const;
  const total = counts.lead + active;
  const metrics = [
    {
      icon: 'Jobs',
      name: 'Active jobs',
      amount: active,
      info: counts.in_progress + ' in progress · ' + counts.scheduled + ' scheduled',
      go: () => jobs('active'),
    },
    {
      icon: 'Money',
      name: 'Payments',
      amount: dollars(paid),
      info: 'On ' + monthName + ' invoices',
      go: () => money({ tab: 'invoices', month, filter: 'current' }),
    },
    {
      icon: 'receipt',
      name: 'Expenses',
      amount: dollars(spent),
      info: monthName + ' expenses',
      go: () => money({ tab: 'expenses', month, filter: 'current' }),
    },
    {
      icon: 'invoice',
      name: 'Outstanding',
      amount: dollars(due),
      info: unpaid + ' unpaid ' + (unpaid === 1 ? 'invoice' : 'invoices'),
      go: () => money({ tab: 'invoices', filter: 'unpaid' }),
    },
  ];
  const [expanded, expand] = useState(false);
  const expenseNames = new Map(state.expenses.map((e) => [e.id, e.vendor]));
  const customerNames = new Map(state.customers.map((c) => [c.id, c.name]));
  const jobNames = new Map(state.jobs.map((j) => [j.id, j.title]));
  return (
    <>
      {owner && (
        <div className="metrics">
          {metrics.map((m) => (
            <button className="panel metric" key={m.name} onClick={m.go}>
              <span>
                <Icon name={m.icon} size={23} />
                {m.name}
              </span>
              <strong>{m.amount}</strong>
              <small>{m.info}</small>
            </button>
          ))}
        </div>
      )}
      <div className={owner ? 'overview' : 'overview crew'}>
        <section className="panel schedule">
          <div className="split">
            <div className="schedule-head">
              <div key={day} className="schedule-date">
                <h2>
                  {day === today
                    ? 'Today’s schedule'
                    : dayOf(day).toLocaleDateString('en-US', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                </h2>
                <small>
                  {scheduled.length} {scheduled.length === 1 ? 'job' : 'jobs'} ·{' '}
                  {scheduled.filter((j) => j.status === 'in_progress').length} in progress
                </small>
              </div>
            </div>
            <button className="link" onClick={() => jobs('all')}>
              View jobs <Icon name="arrow" size={17} />
            </button>
          </div>
          <div className="week" data-guide="week">
            <button aria-label="Previous week" onClick={() => pick(shift(-7))}>
              <Icon name="back" size={17} />
            </button>
            {week.map((d) => {
              const n = jobCounts.get(d) ?? 0;
              return (
                <button
                  key={d}
                  aria-pressed={d === day}
                  aria-current={today === d ? 'date' : undefined}
                  aria-label={dayOf(d).toDateString() + ', ' + n + (n === 1 ? ' job' : ' jobs')}
                  onClick={() => pick(d)}
                >
                  <span>{dayOf(d).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  {dayOf(d).getDate()}
                  <b className="job-count">{n || ''}</b>
                </button>
              );
            })}
            <button aria-label="Next week" onClick={() => pick(shift(7))}>
              <Icon name="next" size={17} />
            </button>
          </div>
          {day !== today && (
            <button className="link" onClick={() => pick(today)}>
              Back to today
            </button>
          )}
          {scheduled.map((j) => (
            <JobRow job={j} key={j.id} open={open} />
          ))}
          {!scheduled.length && (
            <div className="free-day">
              <Icon name="Today" size={30} />
              <h3>{state.jobs.length ? 'Nothing scheduled' : 'No jobs yet'}</h3>
              {owner ? (
                <button className="link" onClick={() => edit({ kind: 'jobs', date: day })}>
                  <Icon name="plus" size={16} />
                  Schedule a job
                </button>
              ) : (
                <small>Check Jobs for all your assignments.</small>
              )}
            </div>
          )}
        </section>
        {owner && (
          <section className="panel attention" data-guide="review">
            <h2>Needs attention</h2>
            <small>Choose a list to check purchases or follow up on payments.</small>
            {(
              [
                ['file', 'Expenses to review', review, 'review'],
                ['camera', 'Missing receipts', missing, 'missing'],
                ['invoice', 'Unpaid invoices', unpaid, 'unpaid'],
              ] as const
            ).map(([icon, label, count, filter]) => (
              <button
                key={filter}
                onClick={() => money({ tab: filter === 'unpaid' ? 'invoices' : 'expenses', filter })}
              >
                <Icon name={icon} />
                {label}
                <strong className={count ? 'pending' : undefined}>{count}</strong>
                <Icon name="next" size={17} />
              </button>
            ))}
          </section>
        )}
        <section className="panel pipeline">
          <h2>Job pipeline</h2>
          <small>
            {total} open {total === 1 ? 'job' : 'jobs'}
          </small>
          {total > 0 && (
            <div className="bar" aria-hidden="true">
              {stages.map(
                ([key, , count]) =>
                  count > 0 && (
                    <span className={key} key={key} style={{ flex: count }}>
                      {count / total > 0.14 ? Math.round((count * 100) / total) + '%' : ''}
                    </span>
                  ),
              )}
            </div>
          )}
          <div className="legend">
            {stages.map(([key, label, count, detail]) => (
              <button key={key} onClick={() => jobs(key)}>
                <strong>
                  <i className={key} />
                  {label} · {count}
                </strong>
                <small>{detail}</small>
              </button>
            ))}
          </div>
        </section>
        <section className={expanded ? 'panel timeline expanded' : 'panel timeline'}>
          <div className="split">
            <h2>Recent activity</h2>
            {state.activity.length > 5 && (
              <button className="link" onClick={() => expand(!expanded)}>
                {expanded ? 'Show less' : 'View more'}
              </button>
            )}
          </div>
          {!state.activity.length && <p className="muted">Job changes and new records will appear here.</p>}
          {state.activity.slice(0, expanded ? 25 : 5).map((a) => {
            const date = new Date(String(a.created_at).replace(' ', 'T').replace(/Z?$/, 'Z'));
            return (
              <div className="event" key={a.id}>
                <strong>{a.action}</strong>
                <time>
                  {dateKey(date) === today
                    ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
                    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </time>
                <small>
                  {[
                    a.actor,
                    jobNames.get(String(a.job_id)) ??
                      expenseNames.get(String(a.entity_id)) ??
                      customerNames.get(String(a.entity_id)),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
