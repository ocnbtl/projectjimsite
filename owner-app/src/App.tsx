import { lazy, Suspense, useEffect, useState } from 'react';
import { api, post, ApiError } from './api';
import { loadState } from './load-state';
import type { State, Page, Editor, Row } from './types';
import { AuthScreen } from './AuthScreen';
import { RecordEditor } from './RecordEditor';
import { ReceiptManager } from './ReceiptManager';
import { Jobs } from './Jobs';
import { Money } from './Money';
import { JobClock } from './JobClock';
import { Team } from './Team';
import { Settings } from './Settings';
import { Brand, Icon, Empty, ErrorText } from './ui';
import { Walkthrough } from './Walkthrough';
import { Today } from './Today';
import { today, dayOf, words, type MoneyView } from './types';
import '@fontsource-variable/inter/index.css';
import './styles.css';
import './office.css';

const Admin = lazy(() => import('./Admin'));
export function App() {
  const [operator, setOperator] = useState<State['me'] | null>(null);
  const [office, setOffice] = useState(false);
  const [state, setState] = useState<State | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [page, setPage] = useState<Page>('Today'),
    [selected, setSelected] = useState<string | null>(null),
    [editor, setEditor] = useState<Editor | null>(null),
    [receipt, setReceipt] = useState<Row | null>(null),
    [tour, setTour] = useState<'auto' | 'replay' | 'closed'>('auto'),
    [menu, setMenu] = useState(false),
    [customerQuery, setCustomerQuery] = useState('');
  const [view, setView] = useState<MoneyView>({ tab: 'expenses' }),
    [filter, setFilter] = useState('all');
  const [now, setNow] = useState(today),
    [day, pick] = useState(today);
  useEffect(() => {
    const tick = setInterval(() => {
      const next = today();
      if (next !== now) {
        setNow(next);
        pick(next);
      }
    }, 30000);
    return () => clearInterval(tick);
  }, [now]);
  async function reload() {
    const next = await loadState(api);
    setState(next);
    return next;
  }
  const [moreBusy, setMoreBusy] = useState(false);
  async function more() {
    if (!state) return;
    setMoreBusy(true);
    try {
      setState(await loadState(api, state));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load older records.');
    } finally {
      setMoreBusy(false);
    }
  }
  async function start() {
    setLoading(true);
    setError('');
    try {
      const initial = await api<Pick<State, 'me' | 'storage'>>('state?bootstrap=1');
      if (initial.me.operator) {
        setOperator(initial.me);
        setTour('closed');
        return;
      }
      setState(await loadState(api, undefined, initial));
    } catch (e) {
      setOperator(null);
      setState(null);
      if (!(e instanceof ApiError && e.status === 401))
        setError(e instanceof Error ? e.message : 'Could not load.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void start();
    const clear = () => {
      setOperator(null);
      setState(null);
      setEditor(null);
      setReceipt(null);
      setSelected(null);
    };
    window.addEventListener('mcc:signout', clear);
    return () => window.removeEventListener('mcc:signout', clear);
  }, []);
  async function signOut() {
    try {
      const result = await post<{ logoutUrl: string }>('auth/sign-out', {});
      window.location.assign(result.logoutUrl);
      setOperator(null);
      setState(null);
      setEditor(null);
      setReceipt(null);
      setSelected(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign out.');
    }
  }
  const refresh = async () => {
    await reload();
  };
  if (loading)
    return (
      <main className="loading" role="status">
        Opening your office…
      </main>
    );
  if (operator && !office)
    return (
      <Suspense fallback={<main className="loading">Opening admin…</main>}>
        <Admin
          me={operator}
          error={error}
          signOut={signOut}
          openOffice={async () => {
            setError('');
            try {
              await reload();
              navigate('Today');
              setOffice(true);
            } catch {
              setError('Could not open the office. Please refresh.');
            }
          }}
        />
      </Suspense>
    );
  if (!state)
    return (
      <>
        <ErrorText message={error} />
        <AuthScreen />
      </>
    );
  const owner = state.me.role === 'owner';
  const nav: Page[] = owner ? ['Today', 'Jobs', 'Customers', 'Money', 'Team'] : ['Today', 'Jobs'];
  function quickTour() {
    navigate('Today');
    setTour('replay');
  }
  function navigate(next: Page) {
    window.scrollTo(0, 0);
    setFilter('all');
    setView({ tab: 'expenses' });
    pick(today());
    setPage(next);
    setSelected(null);
    setMenu(false);
    setError('');
  }
  async function saved(id: string, kind: string) {
    const next = await reload();
    if (kind === 'customers' && editor?.startJob) {
      setEditor({ kind: 'jobs', customerId: id, date: editor.date });
      return;
    }
    if (kind === 'expenses' && !editor?.row) {
      const expense = next.expenses.find((e) => e.id === id);
      if (expense) setReceipt(expense);
    }
    if (kind === 'jobs') {
      openJob(id);
    }
  }

  function openJob(id: string) {
    setPage('Jobs');
    setSelected(id);
    window.scrollTo(0, 0);
  }
  function edit(e: Editor) {
    setEditor(
      e.kind === 'jobs' && !e.row && !state?.customers.some((c) => !c.archived)
        ? { kind: 'customers', startJob: true, date: e.date }
        : e,
    );
  }
  const matches = state.customers.filter((c) =>
    [c.name, c.address, c.email, c.phone]
      .join(' ')
      .toLowerCase()
      .includes(customerQuery.trim().toLowerCase()),
  );
  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="mobile-bar">
        <Brand />
        <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="navigation">
          <Icon name={menu ? 'close' : 'menu'} />
          {menu ? 'Close' : 'Menu'}
        </button>
      </div>
      <aside className={'sidebar ' + (menu ? 'open' : '')} id="navigation">
        <Brand />
        <nav aria-label="Main navigation">
          {nav.map((item) => (
            <button
              key={item}
              aria-current={page === item ? 'page' : undefined}
              onClick={() => navigate(item)}
            >
              <Icon name={item} size={22} />
              {item}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {operator && (
            <button
              onClick={() => {
                setOffice(false);
                setState(null);
                setError('');
                setMenu(false);
                window.scrollTo(0, 0);
              }}
            >
              <Icon name="privacy" />
              Back to admin
            </button>
          )}
          <button onClick={quickTour}>
            <Icon name="tour" />
            Quick tour
          </button>
          <button
            aria-current={page === 'Settings' ? 'page' : undefined}
            onClick={() => navigate('Settings')}
          >
            <Icon name="Settings" />
            Settings
          </button>
          <button
            onClick={() => {
              void signOut();
            }}
          >
            <Icon name="logout" />
            Sign out
          </button>
          <div className="profile">
            <b>{state.me.name.charAt(0)}</b>
            <span>
              <strong>{state.me.name}</strong>
              <small>{words(state.me.role)}</small>
            </span>
          </div>
        </div>
      </aside>
      <main key={page} id="main" className="workspace">
        <header className="page-head">
          <div>
            <h1 tabIndex={-1}>{page}</h1>
            {page === 'Today' && (
              <p>
                {dayOf(now).toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            )}
          </div>
          {['Today', 'Jobs'].includes(page) && (
            <div className="header-actions">
              <button
                data-guide="mileage"
                onClick={() => edit({ kind: 'mileage', jobId: selected ?? undefined })}
              >
                <Icon name="car" />
                Log mileage
              </button>
              <button
                data-guide="expense"
                onClick={() => edit({ kind: 'expenses', jobId: selected ?? undefined })}
              >
                <Icon name="receipt" />
                Add expense
              </button>
              {owner && (
                <button data-guide="job" className="primary" onClick={() => edit({ kind: 'jobs' })}>
                  <Icon name="plus" />
                  New job
                </button>
              )}
            </div>
          )}
        </header>
        <ErrorText message={error} />
        {state.truncated && (
          <section role="status">
            <p className="error">
              More records are available. Totals cover only the loaded records until every page is loaded.
            </p>
            <button
              disabled={moreBusy}
              onClick={() => {
                void more();
              }}
            >
              {moreBusy ? 'Loading more…' : 'Load more records'}
            </button>
          </section>
        )}
        {owner && state.storage && state.storage.used_bytes / state.storage.cap_bytes >= 0.7 && (
          <p role="status" className="error">
            Receipt storage is {Math.round((state.storage.used_bytes / state.storage.cap_bytes) * 100)}% full.
            Review Settings and arrange a backup. The office will stop new uploads at its limit, not purchase
            extra storage.
          </p>
        )}

        {!owner && page === 'Today' && <JobClock state={state} onReload={refresh} />}
        {page === 'Today' && (
          <Today
            state={state}
            today={now}
            day={day}
            pick={pick}
            open={openJob}
            edit={edit}
            jobs={(f) => {
              navigate('Jobs');
              setFilter(f);
            }}
            money={(v) => {
              navigate('Money');
              setView(v);
            }}
          />
        )}
        {page === 'Jobs' && (
          <Jobs
            state={state}
            filter={filter}
            setFilter={setFilter}
            onEdit={edit}
            selected={selected}
            onSelect={setSelected}
            onReload={refresh}
            onReceipt={setReceipt}
          />
        )}
        {page === 'Customers' && owner && (
          <section className="panel">
            <div className="section-heading">
              <label className="search">
                <Icon name="search" />
                <input
                  aria-label="Find a customer"
                  placeholder="Name, phone, email or address"
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                />
              </label>
              <button className="primary" onClick={() => edit({ kind: 'customers' })}>
                <Icon name="plus" />
                Add customer
              </button>
            </div>
            {!matches.length ? (
              <Empty
                title={
                  state.customers.length ? 'No matching customers' : 'Keep customer details in one place'
                }
              >
                {state.customers.length
                  ? 'Try a different name or phone number.'
                  : 'Add a customer, then create their first job.'}
              </Empty>
            ) : (
              matches.map((c) => {
                const related = state.jobs.filter((j) => j.customer_id === c.id);
                return (
                  <div className="customer" key={c.id}>
                    <div className="record-row">
                      <span>
                        <strong>
                          {c.name}
                          {c.archived ? ' · Archived' : ''}
                        </strong>
                        <small>
                          {c.phone && <a href={'tel:' + c.phone}>{c.phone}</a>}{' '}
                          {c.email && <a href={'mailto:' + c.email}>{c.email}</a>}
                        </small>
                        <small>{c.address}</small>
                      </span>
                      <div className="actions">
                        {!c.archived && (
                          <button onClick={() => edit({ kind: 'jobs', customerId: c.id })}>New job</button>
                        )}
                        <button onClick={() => edit({ kind: 'customers', row: c })}>Edit</button>
                      </div>
                    </div>
                    {!!related.length && (
                      <details>
                        <summary>
                          {related.length} {related.length === 1 ? 'job' : 'jobs'}
                        </summary>
                        {related.map((j) => (
                          <button className="link" key={j.id} onClick={() => openJob(j.id)}>
                            {j.title} · {words(j.status)} <Icon name="next" />
                          </button>
                        ))}
                      </details>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}
        {page === 'Money' && owner && (
          <Money initial={view} state={state} onEdit={edit} onReceipt={setReceipt} onReload={refresh} />
        )}
        {page === 'Team' && owner && (
          <section className="panel">
            <Team state={state} onReload={refresh} />
          </section>
        )}
        {page === 'Settings' && <Settings state={state} replay={quickTour} />}
        {!owner && page === 'Today' && (
          <section data-guide="recent" className="activity">
            <h2>Your recent expenses</h2>
            {state.expenses.length ? (
              state.expenses.slice(0, 10).map((e) => (
                <div className="record-row" key={e.id}>
                  <span>
                    <strong>{e.vendor}</strong>
                    <small>
                      {e.date} · {e.status}
                    </small>
                  </span>
                  {(e.receipt_id || e.status === 'submitted') && (
                    <button onClick={() => setReceipt(e)}>{e.receipt_id ? 'Receipt' : 'Add receipt'}</button>
                  )}
                </div>
              ))
            ) : (
              <p className="muted">Your expense submissions will appear here.</p>
            )}
          </section>
        )}
      </main>
      {tour !== 'closed' && page === 'Today' && (
        <Walkthrough
          newJob={() => edit({ kind: 'jobs' })}
          hasCustomer={state.customers.some((c) => !c.archived)}
          key={tour}
          owner={owner}
          replay={tour === 'replay'}
          onClose={() => setTour('closed')}
        />
      )}
      {editor && (
        <RecordEditor
          reload={reload}
          key={editor.kind}
          editor={editor}
          state={state}
          onClose={() => setEditor((current) => (current === editor ? null : current))}
          onSaved={saved}
        />
      )}{' '}
      {receipt && <ReceiptManager expense={receipt} onClose={() => setReceipt(null)} onSaved={refresh} />}
    </div>
  );
}
