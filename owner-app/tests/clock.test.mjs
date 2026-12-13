import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { harness } from './harness.mjs';

test('crew clock is scoped to one job and one worker, with an atomic history', async (t) => {
  const h = await harness();
  t.after(() => h.mf.dispose());
  const send = (path, data, cookie = h.cookie) => h.rawRequest(path, { method: 'POST', data, cookie });
  const get = async (collection, cookie = h.cookie, cursor = '') =>
    (await h.rawRequest('state?collection=' + collection + '&cursor=' + cursor, { cookie })).json();
  const crew = await h.login('alex@example.invalid'),
    other = await h.login('second@example.invalid');
  const member = await (await send('team', { name: 'Alex', email: 'alex@example.invalid' })).json();
  await send('team', { name: 'Alex', email: 'second@example.invalid' });
  const customer_id = randomUUID(),
    job_id = randomUUID();
  await send('customers', { id: customer_id, name: 'Customer' });
  await send('jobs', { id: job_id, customer_id, title: 'Brick', status: 'scheduled' });
  assert.equal((await send('clock/in', { job_id }, crew)).status, 409);
  await send('jobs/' + job_id + '/assignments', { users: [member.id] });
  assert.equal((await send('clock/in', { job_id })).status, 403);
  const attempts = await Promise.all(
    [1, 2].map(() => send('clock/in', { job_id, started_at: 1, user_id: h.ownerId }, crew)),
  );
  assert.deepEqual(attempts.map((a) => a.status).sort(), [201, 409]);
  const shift_id = (await attempts.find((a) => a.ok).json()).id;
  const row = (await get('shifts')).rows[0];
  assert.equal(row.user_id, member.id);
  assert.ok(row.started_at > 100);
  assert.equal(row.ended_at, null);
  assert.equal((await get('shifts', other)).rows.length, 0);
  assert.equal((await send('clock/out', { shift_id }, other)).status, 409);
  await send('jobs/' + job_id + '/assignments', { users: [] });
  assert.equal((await send('clock/out', { shift_id }, crew)).status, 200);
  assert.equal((await send('clock/out', { shift_id }, crew)).status, 409);
  const actions = (await get('activity', crew)).rows;
  assert.equal(actions.length, 2);
  assert.ok(actions.every((a) => a.actor_id === member.id && a.job_id === job_id));
  assert.ok((await get('shifts', crew)).rows[0].ended_at >= row.started_at);
  await send('jobs/' + job_id + '/assignments', { users: [member.id] });
  for (let i = 0; i < 10; i++) {
    const { id } = await (await send('clock/in', { job_id }, crew)).json();
    assert.notEqual(id, undefined);
    assert.equal((await send('clock/out', { shift_id: id }, crew)).status, 200);
  }
  const recent = await get('activity', crew);
  const earlier = await get('activity', crew, recent.next);
  assert.equal(recent.rows[0].action, 'Clocked out');
  assert.equal(recent.rows[1].action, 'Clocked in');
  assert.ok(recent.rows.at(-1).position > earlier.rows[0].position);
  const first = await get('shifts', crew),
    second = await get('shifts', crew, first.next);
  assert.equal(first.rows.length, 10);
  assert.equal(second.rows.length, 1);
  assert.equal(second.rows[0].id, shift_id);
  await h.db.prepare("UPDATE jobs SET status='archived' WHERE id=?").bind(job_id).run();
  assert.equal((await send('clock/in', { job_id }, crew)).status, 409);
});
