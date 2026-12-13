import { useState, useEffect } from 'react';
import { post } from './api';
import { today, type Row, type State } from './types';
import { Icon, ErrorText } from './ui';

export function duration(seconds: number) {
  const minutes = Math.max(0, Math.floor(seconds / 60));
  return minutes < 1
    ? '< 1 min'
    : minutes < 60
      ? minutes + ' min'
      : Math.floor(minutes / 60) + ' hr ' + (minutes % 60) + ' min';
}
function stamp(epoch: unknown, withDate = true) {
  return new Date(Number(epoch) * 1000).toLocaleString('en-US', {
    ...(withDate ? ({ month: 'short', day: 'numeric', year: 'numeric' } as const) : {}),
    hour: 'numeric',
    minute: '2-digit',
  });
}
export function jobName(state: State, row: Row) {
  return state.jobs.find((j) => j.id === row.job_id)?.title || 'Previous assignment';
}
export function ShiftHistory({ state, rows }: { state: State; rows: Row[] }) {
  const [limit, more] = useState(10);
  return (
    <>
      {!rows.length && <p className="muted">Shifts will appear here after clock-in.</p>}
      {rows.slice(0, limit).map((r) => (
        <div className="shift-record" key={r.id}>
          <div>
            <strong>{jobName(state, r)}</strong>
            <small>
              {stamp(r.started_at)} –{' '}
              {r.ended_at
                ? stamp(
                    r.ended_at,
                    new Date(Number(r.started_at) * 1000).toDateString() !==
                      new Date(Number(r.ended_at) * 1000).toDateString(),
                  )
                : 'Now'}
            </small>
          </div>
          {r.ended_at ? (
            <strong>{duration(Number(r.ended_at) - Number(r.started_at))}</strong>
          ) : (
            <span className="badge in_progress">Working</span>
          )}
        </div>
      ))}
      {limit < rows.length && (
        <button className="link" onClick={() => more(limit + 10)}>
          Show more shifts
        </button>
      )}
    </>
  );
}

function Elapsed({ start }: { start: number }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  return <strong>{duration(now / 1000 - start)}</strong>;
}
export function JobClock({
  state,
  job,
  onReload,
}: {
  state: State;
  job?: Row;
  onReload: () => Promise<void>;
}) {
  const shifts = state.shifts.filter((s) => s.user_id === state.me.id);
  const open = shifts.find((s) => !s.ended_at);
  const jobs = (job ? [job] : state.jobs).filter((j) =>
    ['scheduled', 'in_progress'].includes(String(j.status)),
  );
  const due = jobs.filter((j) => j.scheduled_date === today());
  const [selected, select] = useState(jobs.length === 1 ? jobs[0].id : due.length === 1 ? due[0].id : '');
  const chosen = job ? jobs[0] : jobs.find((j) => j.id === selected);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [stale, setStale] = useState(false);
  async function punch() {
    setBusy(true);
    setError('');
    let saved = false;
    try {
      if (!stale) {
        if (open) await post('clock/out', { shift_id: open.id });
        else if (chosen) await post('clock/in', { job_id: chosen.id });
        else return;
        saved = true;
      }
      await onReload();
      setStale(false);
    } catch (e) {
      setStale(true);
      setError(
        saved
          ? 'Time saved. Refresh to see it.'
          : e instanceof Error
            ? e.message
            : 'Check your connection and refresh the clock.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={'panel job-clock' + (open ? ' working' : '')} data-guide="clock">
      <div className="punch">
        <div>
          <h2>
            <Icon name="clock" />
            {open ? 'Clocked in' : 'Job clock'}
          </h2>
          {open ? (
            <>
              <strong>{jobName(state, open)}</strong>
              {job && job.id !== open.job_id && <p>Clock out of this shift before starting time on {job.title}.</p>}
              <small>
                Since {stamp(open.started_at)} · <Elapsed key={open.id} start={Number(open.started_at)} />
              </small>
            </>
          ) : !jobs.length ? (
            <p className="muted">
              {job
                ? 'You can clock in when this job is scheduled or in progress.'
                : 'Once you have a scheduled job, choose it here to start tracking your time.'}
            </p>
          ) : job ? (
            <small>{job.title}</small>
          ) : (
            <select
              aria-label="Job to clock into"
              disabled={busy || stale}
              value={chosen?.id ?? ''}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Choose a job</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                  {j.scheduled_date === today() ? ' · Today' : ''}
                </option>
              ))}
            </select>
          )}
        </div>
        {(open || !!jobs.length || stale) && (
          <button
            className="primary"
            disabled={busy || (!stale && !open && !chosen)}
            onClick={() => void punch()}
          >
            <Icon name={stale ? 'refresh' : open ? 'stop' : 'play'} size={16} />
            {busy ? 'Working…' : stale ? 'Refresh clock' : open ? 'Clock out' : 'Clock in'}
          </button>
        )}
      </div>
      <ErrorText message={error} />
      {!job && shifts.length > 0 && (
        <details>
          <summary>My time entries</summary>
          <ShiftHistory state={state} rows={shifts} />
        </details>
      )}
    </section>
  );
}
