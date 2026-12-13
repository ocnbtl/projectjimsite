import { useState } from 'react';
import { dollars, type Row, type State } from './types';
import { ShiftHistory, duration, jobName } from './JobClock';
import { Icon, ErrorText } from './ui';

function detail(state: State, a: Row) {
  const expense = state.expenses.find((e) => e.id === a.entity_id);
  if (expense)
    return (
      expense.vendor + ' · ' + dollars(expense.amount_cents) + (expense.status === 'void' ? ' (voided)' : '')
    );
  const trip = state.mileage.find((m) => m.id === a.entity_id);
  if (trip)
    return (
      trip.vehicle + ' · ' + ((Number(trip.end_tenths) - Number(trip.start_tenths)) / 10).toFixed(1) + ' mi'
    );
  return (
    state.notes.find((n) => n.id === a.entity_id)?.body ??
    state.customers.find((c) => c.id === a.entity_id)?.name ??
    state.team.find((u) => u.id === a.entity_id)?.name
  );
}
export function MemberProfile({
  state,
  person,
  onReload,
  back,
}: {
  state: State;
  person: Row;
  onReload: () => Promise<void>;
  back: () => void;
}) {
  const [tab, show] = useState('Activity'),
    [limit, more] = useState(15),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const shifts = state.shifts.filter((s) => s.user_id === person.id);
  const open = shifts.find((s) => !s.ended_at);
  const completed = shifts.filter((s) => s.ended_at);
  const seconds = completed.reduce((n, s) => n + Number(s.ended_at) - Number(s.started_at), 0);
  const entries = state.activity.filter((a) => a.actor_id === person.id);
  const assigned = state.jobs.filter(
    (j) =>
      ['scheduled', 'in_progress'].includes(String(j.status)) &&
      state.assignments.some((a) => a.user_id === person.id && a.job_id === j.id),
  );
  async function refresh() {
    setBusy(true);
    setError('');
    try {
      await onReload();
    } catch {
      setError('Couldn’t refresh this profile. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="member-profile">
      <div className="split">
        <button className="link" onClick={back}>
          <Icon name="back" size={16} />
          All team members
        </button>
        <button onClick={() => void refresh()} disabled={busy}>
          <Icon name="refresh" size={16} />
          {busy ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      <ErrorText message={error} />
      <div className="identity">
        <span className="initial">{String(person.name).slice(0, 1)}</span>
        <div>
          <h2>{person.name}</h2>
          <small>
            {person.email} · {person.role === 'owner' ? 'Owner' : person.active ? 'Crew' : 'Access disabled'}
          </small>
        </div>
      </div>
      {person.role === 'crew' && (
        <>
          <div className="work-summary">
            <div>
              <small>{open ? 'Clocked in' : 'Off the clock'}</small>
              <strong>
                {open
                  ? jobName(state, open)
                  : assigned.length + ' active ' + (assigned.length === 1 ? 'job' : 'jobs')}
              </strong>
            </div>
            <div>
              <small>Time on finished shifts {state.truncated ? 'loaded' : ''}</small>
              <strong>{completed.length ? duration(seconds) : '0 hr'}</strong>
            </div>
          </div>
          <div className="tabs">
            {['Activity', 'Time entries'].map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                className={tab === t ? 'active' : ''}
                onClick={() => show(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      {tab === 'Time entries' ? (
        <ShiftHistory rows={shifts} state={state} />
      ) : (
        <>
          {!entries.length && (
            <p className="muted">Clock-ins, job updates and new expenses will appear here.</p>
          )}
          {entries.slice(0, limit).map((a) => {
            const date = new Date(String(a.created_at).replace(' ', 'T') + 'Z');
            const icon = String(a.action).includes('Clocked')
              ? 'clock'
              : String(a.action).includes('mileage')
                ? 'car'
                : /receipt|expense/.test(String(a.action))
                  ? 'receipt'
                  : 'Jobs';
            return (
              <div className="history-item" key={a.id}>
                <Icon name={icon} size={18} />
                <div>
                  <strong>{a.action}</strong>
                  <small>
                    {[a.job_id && jobName(state, a), detail(state, a)].filter(Boolean).join(' · ')}
                  </small>
                </div>
                <time dateTime={date.toISOString()}>
                  {date.toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </time>
              </div>
            );
          })}
          {entries.length > limit && (
            <button className="link" onClick={() => more(limit + 15)}>
              Show more activity
            </button>
          )}
        </>
      )}
    </div>
  );
}
