import type { Env, Member } from './env';
import { HttpError, json } from './security';

// Extra operator tools are available only to the verified MCC admin mailbox with active owner membership.
export function isOperator(actor: Member) {
  return actor.role === 'owner' && actor.email === 'admin-ocean@masonrycolorcorrections.com';
}
const accountSql = `SELECT u.id,u.name,u.email,m.role,m.active,m.created_at,m.access_subject IS NOT NULL AS linked,
 (SELECT count(*) FROM assignments s JOIN jobs j ON j.id=s.job_id WHERE s.user_id=u.id AND j.status IN ('scheduled','in_progress')) AS assigned,
 (SELECT started_at FROM job_shifts WHERE user_id=u.id AND ended_at IS NULL) AS started
 FROM members m JOIN user u ON u.id=m.user_id
`;
export async function administration(request: Request, env: Env, actor: Member) {
  if (!isOperator(actor)) throw new HttpError(403, 'Administrator access required.');
  if (request.method === 'GET') {
    const [accounts, health, events] = await env.DB.batch([
      env.DB.prepare(accountSql + ' ORDER BY m.active DESC, u.name COLLATE NOCASE'),
      env.DB.prepare(`SELECT used_bytes,cap_bytes,
 (SELECT count(*) FROM jobs WHERE status IN ('scheduled','in_progress')) AS open_jobs,
 (SELECT count(*) FROM expenses WHERE status='submitted') AS waiting,
 (SELECT count(*) FROM expenses e WHERE e.status!='void' AND NOT EXISTS(SELECT 1 FROM receipts r WHERE r.expense_id=e.id)) AS missing_photos,
 (SELECT count(*) FROM job_shifts WHERE ended_at IS NULL) AS open_shifts,
 (SELECT count(*) FROM receipts) AS receipts FROM receipt_storage WHERE id=1`),
      env.DB.prepare(
        `SELECT a.id,a.created_at,a.action,u.name AS actor,t.name AS subject FROM activity a JOIN user u ON u.id=a.actor_id LEFT JOIN user t ON t.id=a.entity_id ORDER BY a.rowid DESC LIMIT 60`,
      ),
    ]);
    let available = false;
    try {
      const res = await fetch('https://mcc-office-crew.oceanx1400.workers.dev/keys', {
        redirect: 'manual',
        signal: AbortSignal.timeout(3500),
      });
      const doc = (await res.json()) as { keys?: { kty: string; kid: string; n: string }[] };
      available = res.ok && !!doc.keys?.some((k) => k.kty === 'RSA' && k.kid && k.n);
    } catch {
      /* Report a problem without blocking access to account controls. */
    }
    return json({
      crewKeyAvailable: available,
      accounts: accounts.results,
      health: health.results[0],
      events: events.results,
      dashboardUrl: 'https://dash.cloudflare.com/0fe57401a5fd98319e16832ee97de02d',
    });
  }
  throw new HttpError(405, 'Unsupported request.');
}
