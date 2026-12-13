import { id } from '../shared/validation';
import type { Env, Member } from './env';
import { body, HttpError, json } from './security';

export async function clock(request: Request, env: Env, actor: Member, start: boolean) {
  if (actor.role !== 'crew') throw new HttpError(403, 'Only crew members can use this clock.');
  const data = await body(request);
  const shift = start ? crypto.randomUUID() : id(data.shift_id);
  // Check the assignment and job status in the same write as the clock-in.
  // A worker must still be able to finish after a job is closed or reassigned.
  const change = start
    ? env.DB.prepare(
        `
 INSERT INTO job_shifts(id,user_id,job_id)
 SELECT ?,a.user_id,a.job_id FROM assignments a
 JOIN jobs j ON j.id=a.job_id JOIN members m ON m.user_id=a.user_id
 WHERE a.job_id=? AND a.user_id=? AND m.active=1 AND j.status IN ('scheduled','in_progress')
 ON CONFLICT DO NOTHING`,
      ).bind(shift, id(data.job_id), actor.id)
    : env.DB.prepare(
        'UPDATE job_shifts SET ended_at=unixepoch() WHERE id=? AND user_id=? AND ended_at IS NULL',
      ).bind(shift, actor.id);
  const log = env.DB.prepare(
    `INSERT INTO activity(id,actor_id,action,entity_id,job_id)
 SELECT ?,user_id,?,id,job_id FROM job_shifts WHERE id=? AND changes()=1`,
  ).bind(crypto.randomUUID(), start ? 'Clocked in' : 'Clocked out', shift);
  const [result] = await env.DB.batch([change, log]);
  if (!result.meta.changes)
    throw new HttpError(
      409,
      start ? 'Check your assignment or finish your open shift first.' : 'That shift is no longer open.',
    );
  return json({ id: shift }, start ? 201 : 200);
}
