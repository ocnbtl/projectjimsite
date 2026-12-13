import { id } from '../shared/validation';
import { needsCheck, type AdminAccount } from '../shared/admin';
import type { Env, Member } from './env';
import { body, fresh, HttpError, json } from './security';

// Extra operator tools are available only to the verified MCC admin mailbox with active owner membership.
export function isOperator(actor: Member) {
  return actor.role === 'owner' && actor.email === 'admin-ocean@masonrycolorcorrections.com';
}
const accountSql = `SELECT u.id,u.name,u.email,m.role,m.active,m.created_at,m.access_subject IS NOT NULL AS linked,
 a.id AS eventId,a.action AS lastAction,
 (SELECT count(*) FROM assignments s JOIN jobs j ON j.id=s.job_id WHERE s.user_id=u.id AND j.status IN ('scheduled','in_progress')) AS assigned,
 (SELECT started_at FROM job_shifts WHERE user_id=u.id AND ended_at IS NULL) AS started
 FROM members m JOIN user u ON u.id=m.user_id
 LEFT JOIN activity a ON a.rowid=(SELECT max(x.rowid) FROM activity x WHERE x.entity_id=m.user_id AND x.action IN ('Added crew member','Restored crew access','Disabled crew access','Confirmed Cloudflare listing','Confirmed Cloudflare removal'))`;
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
    return json({
      accounts: accounts.results,
      health: health.results[0],
      events: events.results,
      dashboardUrl: 'https://dash.cloudflare.com/0fe57401a5fd98319e16832ee97de02d',
    });
  }
  if (request.method !== 'POST') throw new HttpError(405, 'Unsupported request.');
  fresh(actor);
  const data = await body(request),
    user = id(data.user_id);
  const account = await env.DB.prepare(accountSql + ' WHERE u.id=?')
    .bind(user)
    .first<AdminAccount>();
  if (!account || account.role !== 'crew') throw new HttpError(403, 'Only crew accounts can be reviewed.');
  if (!needsCheck(account) || data.event_id !== account.eventId || data.active !== account.active)
    throw new HttpError(409, 'Account changed. Refresh and check it again.');
  // A manual review records evidence only. It never modifies identity, membership or the Cloudflare policy.
  const result = await env.DB.prepare(
    `INSERT INTO activity(id,actor_id,action,entity_id)
 SELECT ?,?,?,id FROM (${accountSql} WHERE u.id=?) WHERE role='crew' AND active=? AND eventId IS ?`,
  )
    .bind(
      crypto.randomUUID(),
      actor.id,
      account.active ? 'Confirmed Cloudflare listing' : 'Confirmed Cloudflare removal',
      user,
      account.active,
      account.eventId,
    )
    .run();
  if (!result.meta.changes) throw new HttpError(409, 'Account changed. Refresh and check it again.');
  return json({ ok: true });
}
