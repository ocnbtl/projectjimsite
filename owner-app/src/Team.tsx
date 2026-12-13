import { useState } from 'react';
import type { State, Row } from './types';
import { post } from './api';
import { MemberProfile } from './MemberProfile';
import { Modal, Form, Field, ErrorText, Icon } from './ui';
export function Team({ state, onReload }: { state: State; onReload: () => Promise<void> }) {
  const [adding, setAdding] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState<Row | null>(null);
  const [selected, pick] = useState('');
  const person = state.team.find((u) => u.id === selected);
  if (person)
    return <MemberProfile state={state} person={person} onReload={onReload} back={() => pick('')} />;
  async function openMember(id: string) {
    setBusy(true);
    setError('');
    try {
      // Pick up work logged on another device without dropping explicitly loaded older pages.
      if (!state.truncated) await onReload();
      pick(id);
      window.scrollTo(0, 0);
    } catch {
      setError('Couldn’t get the latest activity. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  async function create(data: FormData) {
    setBusy(true);
    setError('');
    try {
      await post('team', { name: data.get('name'), email: data.get('email') });
      await onReload();
      setAdding(false);
      setMessage(
        'Crew member added. The administrator must also approve this exact email in Cloudflare Access before their first sign-in. No invitation email was sent.',
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create account.');
    } finally {
      setBusy(false);
    }
  }
  async function access() {
    if (!confirm) return;
    setBusy(true);
    setError('');
    try {
      await post(`team/${confirm.id}/access`, { active: confirm.active ? 0 : 1 });
      await onReload();
      setConfirm(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change access.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-heading">
        <p className="muted">Choose a name to see job updates, hours and expenses.</p>
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            setError('');
            setAdding(true);
          }}
        >
          Add crew member
        </button>
      </div>
      <ErrorText message={error} />
      {message && <p role="status">{message}</p>}
      <div className="record-list">
        {state.team.map((u) => (
          <div className="record-row" key={u.id}>
            <button className="member-open" disabled={busy} onClick={() => void openMember(u.id)}>
              <span className="initial">{String(u.name).slice(0, 1)}</span>
              <span>
                <strong>{u.name}</strong>
                <small>
                  {u.email} · {u.role === 'owner' ? 'Owner' : u.active ? 'Crew · Active' : 'Crew · Disabled'}
                </small>
                {state.shifts.some((s) => s.user_id === u.id && !s.ended_at) && (
                  <span className="badge in_progress">Clocked in</span>
                )}
              </span>
              <Icon name="next" />
            </button>
            {u.role !== 'owner' && (
              <div className="actions">
                <button
                  disabled={busy}
                  onClick={() => {
                    setError('');
                    setConfirm(u);
                  }}
                >
                  {u.active ? 'Disable access' : 'Restore access'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {adding && (
        <Modal title="Add crew member" onClose={() => !busy && setAdding(false)}>
          <Form onSubmit={create}>
            <Field label="Name">
              <input name="name" required maxLength={120} />
            </Field>
            <Field label="Email" hint="Their own personal or work email. No company email is required.">
              <input name="email" type="email" autoComplete="off" required maxLength={254} />
            </Field>
            <p className="muted">
              After adding them, ask the administrator to approve the same address in Cloudflare Access. They
              will sign in with an email code. No email is sent by this form.
            </p>
            <ErrorText message={error} />
            <div className="form-actions">
              <button type="button" onClick={() => setAdding(false)} disabled={busy}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? 'Creating…' : 'Create account'}
              </button>
            </div>
          </Form>
        </Modal>
      )}
      {confirm && (
        <Modal
          title={confirm.active ? 'Disable this account?' : 'Restore this account?'}
          onClose={() => !busy && setConfirm(null)}
        >
          <p>
            {confirm.active
              ? 'This immediately blocks dashboard requests. Their job history and submissions are kept. The administrator should also remove their Cloudflare approval.'
              : 'This restores dashboard permission. Cloudflare approval is also required, and the person must sign in again.'}
          </p>
          <ErrorText message={error} />
          <div className="form-actions">
            <button onClick={() => setConfirm(null)} disabled={busy}>
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                void access();
              }}
              disabled={busy}
            >
              {busy ? 'Saving…' : 'Confirm'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
