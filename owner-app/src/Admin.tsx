import { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  LogOut,
  RefreshCw,
  UserPlus,
  Users,
  Clock3,
  Files,
  HardDrive,
  Copy,
  ChevronRight,
  Check,
  ExternalLink,
  ShieldCheck,
  Activity,
  UserRound,
} from 'lucide-react';
import { needsCheck, type AdminAccount, type AdminSummary } from '../shared/admin';
import { Brand, Modal, Form, Field, ErrorText } from './ui';
import { api, post } from './api';
import type { Person } from './types';
import './admin.css';

type Props = { me: Person; error: string; signOut: () => Promise<void>; openOffice: () => Promise<void> };
const date = (iso: string) =>
  new Date(iso.replace(' ', 'T') + 'Z').toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
const status = (u: AdminAccount) =>
  needsCheck(u)
    ? u.active
      ? 'Check approval'
      : 'Check removal'
    : !u.active
      ? 'Disabled'
      : u.linked
        ? 'Has signed in'
        : 'First sign-in pending';
const mb = (n: number) => Number((n / 1048576).toFixed(1)).toLocaleString();
export default function Admin({ me, error, signOut, openOffice }: Props) {
  const [data, setData] = useState<AdminSummary>(),
    [time, setTime] = useState(''),
    [busy, setBusy] = useState(false),
    [issue, setIssue] = useState(''),
    [message, setMessage] = useState(''),
    [filter, setFilter] = useState('Everyone'),
    [selected, select] = useState(''),
    [confirm, setConfirm] = useState(false),
    [copied, setCopied] = useState(false),
    [more, setMore] = useState(false);
  function show(id = '') {
    select(id);
    setCopied(false);
    setIssue('');
    setConfirm(false);
    setMessage('');
  }
  async function read() {
    const next = await api<AdminSummary>('admin');
    setData(next);
    setTime(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setIssue('');
    setMessage('');
    try {
      await fn();
    } catch (e) {
      setIssue(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void run(read);
  }, []);
  async function save(path: string, body: unknown, notice: string) {
    await run(async () => {
      await post(path, body);
      show();
      setFilter('Everyone');
      setMessage(notice);
      setData(undefined);
      await read();
    });
  }
  const list = data?.accounts ?? [],
    u = list.find((person) => person.id === selected),
    active = list.filter((p) => p.active).length,
    checks = list.filter(needsCheck).length,
    h = data?.health;
  const rows = list
    .filter((p) => filter === 'Everyone' || (filter === 'Disabled' ? !p.active : needsCheck(p)))
    .sort((a, b) => Number(needsCheck(b)) - Number(needsCheck(a)));
  return (
    <div className="adm">
      <header>
        <div className="adm-wrap">
          <Brand />
          <div className="adm-tools">
            <button disabled={busy} onClick={() => run(openOffice)}>
              Open office <ArrowUpRight size={16} />
            </button>
            <button disabled={busy} onClick={signOut} aria-label="Sign out">
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <main className="adm-wrap">
        <div className="adm-title">
          <div>
            <h1>Office admin</h1>
            <small>{me.email}</small>
          </div>
          <button disabled={busy} onClick={() => run(read)} aria-label="Refresh dashboard">
            <RefreshCw size={16} />
            <span>{busy ? 'Loading…' : time ? 'Updated ' + time : 'Refresh'}</span>
          </button>
        </div>
        <ErrorText message={error || (!selected ? issue : '')} />
        {message && (
          <p className="adm-note" role="status">
            {message}
          </p>
        )}
        {data && h && (
          <>
            <div className="adm-overview">
              <section>
                <Users />
                <span>Active accounts</span>
                <strong>
                  {active} <small>of 10</small>
                </strong>
                <small>
                  {10 - active} {active === 9 ? 'spot' : 'spots'} available
                </small>
              </section>
              <section>
                <Clock3 />
                <span>Clocked in</span>
                <strong>{h.open_shifts}</strong>
                <small>
                  {h.open_jobs} {h.open_jobs === 1 ? 'job' : 'jobs'} scheduled or underway
                </small>
              </section>
              <section>
                <Files />
                <span>Expenses to review</span>
                <strong>{h.waiting}</strong>
                <small>
                  {h.missing_photos} {h.missing_photos === 1 ? 'expense' : 'expenses'} without photos
                </small>
              </section>
              <section>
                <HardDrive />
                <span>Receipt storage</span>
                <strong>
                  {mb(h.used_bytes)} <small>/ {mb(h.cap_bytes)} MB</small>
                </strong>
                <progress value={h.used_bytes} max={h.cap_bytes} aria-label="Receipt space used" />
              </section>
            </div>
            <div className="adm-grid">
              <section className="adm-card">
                <div className="adm-head">
                  <h2>People &amp; access</h2>
                  <button className="primary" disabled={busy || active >= 10} onClick={() => show('new')}>
                    <UserPlus size={17} />
                    Add crew
                  </button>
                </div>
                <p>
                  Jim adds people in Team. You approve their email in Cloudflare and mark it checked here.
                </p>
                <div className="adm-filters">
                  {['Everyone', 'To check', 'Disabled'].map((label) => (
                    <button key={label} onClick={() => setFilter(label)} aria-pressed={label === filter}>
                      {label}
                      {label === 'To check' && <b>{checks}</b>}
                    </button>
                  ))}
                </div>
                {rows.map((p) => (
                  <button className="adm-row" disabled={busy} key={p.id} onClick={() => show(p.id)}>
                    <span className={'adm-avatar ' + p.role}>
                      {p.name
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()}
                    </span>
                    <span>
                      <strong>{p.name}</strong>{' '}
                      <small>{me.id === p.id ? 'You' : p.role === 'owner' ? 'Owner' : 'Crew'}</small>
                      <small className="adm-address">{p.email}</small>
                    </span>
                    <span
                      className={
                        'adm-state ' + (needsCheck(p) ? 'review' : p.active && p.linked ? 'checked' : '')
                      }
                    >
                      {status(p)}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
                {!rows.length && (
                  <p className="adm-empty">
                    {filter === 'Disabled' ? 'No disabled accounts.' : 'No emails waiting for review.'}
                  </p>
                )}
                <a className="adm-out" target="_blank" rel="noopener noreferrer" href={data.dashboardUrl}>
                  Open Cloudflare <ExternalLink size={15} />
                </a>
              </section>
              <section className="adm-card">
                <div className="adm-head">
                  <h2>Recent activity</h2>
                  <Activity size={20} />
                </div>
                {!data.events.length && <p>Team changes, job updates and clock-ins will appear here.</p>}
                {data.events.slice(0, more ? 60 : 6).map((e) => (
                  <div className="adm-event" key={e.id}>
                    {/crew|Cloudflare/.test(e.action) ? <ShieldCheck size={18} /> : <UserRound size={18} />}
                    <div>
                      <strong>
                        {e.action}
                        {e.subject ? ' · ' + e.subject : ''}
                      </strong>
                      <small>
                        {e.actor} · {date(e.created_at)}
                      </small>
                    </div>
                  </div>
                ))}
                {data.events.length > 6 && (
                  <button className="adm-out" onClick={() => setMore(!more)}>
                    {more ? 'Show less' : 'Show latest ' + data.events.length}
                  </button>
                )}
              </section>
            </div>
          </>
        )}
        {selected === 'new' && (
          <Modal title="Add crew member" onClose={() => !busy && show()}>
            <Form
              onSubmit={(f) =>
                save(
                  'team',
                  { name: f.get('name'), email: f.get('email') },
                  'Crew profile added. Check their email in Cloudflare before they sign in.',
                )
              }
            >
              <Field label="Full name">
                <input name="name" maxLength={120} required />
              </Field>
              <Field label="Sign-in email" hint="Use the same address in Cloudflare. No invitation is sent.">
                <input type="email" name="email" maxLength={254} required autoComplete="off" />
              </Field>
              <ErrorText message={issue} />
              <div className="form-actions">
                <button className="primary" disabled={busy}>
                  Add crew member
                </button>
              </div>
            </Form>
          </Modal>
        )}
        {u && data && (
          <Modal title={u.name} onClose={() => !busy && show()}>
            <div className="adm-detail">
              <div className="adm-email">
                <strong>{u.email}</strong>
                <button
                  disabled={busy}
                  aria-label="Copy email"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(u.email);
                      setCopied(true);
                    } catch {
                      setIssue('Select and copy the email above.');
                    }
                  }}
                >
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                </button>
              </div>
              <small>
                {u.role === 'owner' ? 'Owner' : 'Crew'} · Office access {u.active ? 'enabled' : 'disabled'} ·{' '}
                {u.linked ? 'Has signed in before' : 'No sign-in yet'}
              </small>
              {u.role === 'owner' ? (
                <p>Owner accounts are protected. Only crew access can be changed here.</p>
              ) : confirm ? (
                <>
                  <h3>{u.active ? 'Disable' : 'Restore'} office access?</h3>
                  <p>
                    {u.active
                      ? 'New office requests will be blocked immediately. Job history stays intact. Remove this email from Cloudflare too.'
                      : 'They’ll need Cloudflare approval and a new sign-in. Their previous assignments stay in place.'}
                  </p>
                  <div className="form-actions">
                    <button disabled={busy} onClick={() => setConfirm(false)}>
                      Cancel
                    </button>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() =>
                        save(
                          'team/' + u.id + '/access',
                          { active: u.active ? 0 : 1 },
                          u.active
                            ? 'Office access disabled. Check removal in Cloudflare.'
                            : 'Office access restored. Recheck Cloudflare approval.',
                        )
                      }
                    >
                      {u.active ? 'Disable access' : 'Restore access'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    {u.assigned} assigned {u.assigned === 1 ? 'job' : 'jobs'} scheduled or underway.{' '}
                    {u.started
                      ? 'Clocked in since ' +
                        date(new Date(u.started * 1000).toISOString().slice(0, 19)) +
                        '.'
                      : ''}
                  </p>
                  <div className="adm-check">
                    <h3>Cloudflare {u.active ? 'approval' : 'removal'}</h3>
                    <p>
                      Open Zero Trust → Access controls → Policies → <b>MCC owners only</b>.{' '}
                      {u.active
                        ? 'Add this exact email under Include → Emails'
                        : 'Remove just this email from the list'}{' '}
                      and save. The policy name doesn’t change their crew role.
                    </p>
                    <a className="adm-out" href={data.dashboardUrl} target="_blank" rel="noopener noreferrer">
                      Open Cloudflare <ExternalLink size={16} />
                    </a>
                    {needsCheck(u) ? (
                      <Form
                        onSubmit={() =>
                          save(
                            'admin',
                            { user_id: u.id, event_id: u.eventId, active: u.active },
                            'Manual Cloudflare check recorded.',
                          )
                        }
                      >
                        <label>
                          <input type="checkbox" required /> I verified this email is{' '}
                          {u.active ? 'listed' : 'removed'} in Cloudflare.
                        </label>
                        <button className="primary" disabled={busy}>
                          Record check
                        </button>
                      </Form>
                    ) : (
                      <small>
                        {u.lastAction?.startsWith('Confirmed')
                          ? 'Manual check recorded.'
                          : 'Previously signed in.'}{' '}
                        Cloudflare changes aren’t synced here.
                      </small>
                    )}
                  </div>
                  <button disabled={busy || (!u.active && active >= 10)} onClick={() => setConfirm(true)}>
                    {u.active
                      ? 'Disable office access'
                      : active >= 10
                        ? 'Account limit reached'
                        : 'Restore office access'}
                  </button>
                </>
              )}
              <ErrorText message={issue} />
            </div>
          </Modal>
        )}
      </main>
    </div>
  );
}
