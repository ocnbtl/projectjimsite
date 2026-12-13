import test from 'node:test';
import assert from 'node:assert/strict';
import { harness } from './harness.mjs';
import { needsCheck } from '../shared/admin.ts';
const email = 'admin-ocean@masonrycolorcorrections.com';
test('Private admin home requires the designated active owner and a verified login', async (t) => {
  const h = await harness();
  t.after(() => h.mf.dispose());
  const op = await h.login(email);
  for (const cookie of [h.cookie, op]) {
    assert.equal((await h.rawRequest('admin', { cookie })).status, 403);
    assert.equal((await h.rawRequest('admin', { method: 'POST', data: {}, cookie })).status, 403);
  }
  assert.equal(
    (await (await h.rawRequest('state?bootstrap=1', { cookie: h.cookie })).json()).me.operator,
    false,
  );
  const { id } = await (
    await h.rawRequest('team', { cookie: h.cookie, method: 'POST', data: { name: 'Test', email } })
  ).json();
  assert.equal((await h.rawRequest('admin', { cookie: op })).status, 403);
  assert.equal((await (await h.rawRequest('state?bootstrap=1', { cookie: op })).json()).me.operator, false);
  await h.db.prepare("UPDATE members SET role='owner' WHERE user_id=?").bind(id).run();
  assert.equal((await h.rawRequest('admin', { cookie: op })).status, 200);
  assert.equal((await h.rawRequest('admin', { cookie: await h.sign(email, { sub: 'wrong' }) })).status, 403);
  await h.db.prepare('UPDATE members SET active=0 WHERE user_id=?').bind(id).run();
  assert.equal((await h.rawRequest('admin', { cookie: op })).status, 403);
});
test('Admin checks are manual, auditable, fresh and distinct from sign-in and office access', async (t) => {
  const h = await harness();
  t.after(() => h.mf.dispose());
  const crew = 'crew@example.invalid';
  await h.db.prepare('UPDATE user SET email=? WHERE id=?').bind(email, h.ownerId).run();
  const cookie = await h.login(email);
  const { id } = await (
    await h.rawRequest('team', { cookie, method: 'POST', data: { name: 'Test crew', email: crew } })
  ).json();
  const read = async () => {
    const res = await h.rawRequest('admin', { cookie });
    assert.equal(res.status, 200);
    return res.json();
  };
  const send = async (data, token = cookie, path = 'admin') =>
    (await h.rawRequest(path, { cookie: token, method: 'POST', data })).status;
  const payload = (p) => ({ user_id: p.id, event_id: p.eventId, active: p.active });
  const person = async () => (await read()).accounts.find((p) => p.id === id);
  assert.equal((await (await h.rawRequest('state?bootstrap=1', { cookie })).json()).me.operator, true);
  assert.equal(await send({ user_id: h.ownerId }), 403);
  const initial = await person();
  assert.equal(needsCheck(initial), true);
  const form = payload(initial);
  assert.equal(await send(form, await h.sign(email, { iat: Math.floor(Date.now() / 1000) - 1000 })), 403);
  assert.equal(await send(form), 200);
  assert.equal(await send(form), 409);
  assert.equal(needsCheck(await person()), false);
  assert.equal((await person()).linked, 0);
  const token = await h.login(crew);
  assert.equal((await h.rawRequest('state?bootstrap=1', { cookie: token })).status, 200);
  assert.equal((await person()).linked, 1);
  const access = 'team/' + id + '/access';
  assert.equal(await send({ active: 0 }, cookie, access), 200);
  assert.equal((await h.rawRequest('state?bootstrap=1', { cookie: token })).status, 403);
  const removed = await person();
  assert.equal(needsCheck(removed), true);
  assert.equal(await send(payload(removed)), 200);
  assert.equal(needsCheck(await person()), false);
  assert.equal(await send({ active: 1 }, cookie, access), 200);
  assert.equal(needsCheck(await person()), true);
  assert.equal(await send(form), 409);
  assert.equal(await send(payload(await person())), 200);
  assert.equal(needsCheck(await person()), false);
  await h.db.batch([
    h.db.prepare("INSERT INTO customers(id,name) VALUES('client','Private customer')"),
    h.db.prepare(
      "INSERT INTO jobs(id,customer_id,title,status) VALUES('job','client','Private job','in_progress')",
    ),
    h.db.prepare("INSERT INTO assignments(job_id,user_id) VALUES('job',?)").bind(id),
    h.db.prepare("INSERT INTO job_shifts(id,user_id,job_id) VALUES('shift',?,'job')").bind(id),
    h.db
      .prepare(
        "INSERT INTO expenses(id,user_id,date,vendor,category,amount_cents) VALUES('expense',?,'2026-12-01','Private vendor','Tools',1234)",
      )
      .bind(id),
  ]);
  const d = await read();
  assert.equal(d.health.open_shifts, 1);
  assert.equal(d.health.open_jobs, 1);
  assert.equal(d.health.waiting, 1);
  assert.equal(d.health.missing_photos, 1);
  assert.equal((await person()).assigned, 1);
  assert.equal(d.events[0].action, 'Confirmed Cloudflare listing');
  assert.doesNotMatch(JSON.stringify(d), /Private|access_subject|token_valid_after|amount_cents/);
});
