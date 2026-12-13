import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { generateKeyPair, jwtVerify, importJWK } from 'jose';
import { harness } from './harness.mjs';

test('Cloudflare sign-in decisions follow active crew membership through the private binding', async (t) => {
  const h = await harness({ gate: true });
  t.after(() => h.mf.dispose());
  const worker = await h.mf.getWorker('crew-test');
  const base = 'https://mock.invalid';
  const {
    keys: [jwk],
  } = await (await worker.fetch(base + '/keys')).json();
  assert.deepEqual(Object.keys(jwk).sort(), ['alg', 'e', 'kid', 'kty', 'n', 'use']);
  const publicKey = await importJWK(jwk, 'RS256');
  const post = (token) =>
    worker.fetch(base + '/evaluate', { method: 'POST', body: JSON.stringify({ token }) });
  async function evaluate(address, expected) {
    const nonce = randomUUID();
    const req = await h.sign('irrelevant@example.invalid', {
      identity: { email: address },
      nonce,
      type: undefined,
      sub: undefined,
      aud: undefined,
      iss: undefined,
    });
    const res = await post(req);
    assert.equal(res.status, 200);
    const { token } = await res.json();
    const { payload, protectedHeader } = await jwtVerify(token, publicKey, { algorithms: ['RS256'] });
    assert.equal(protectedHeader.kid, jwk.kid);
    assert.equal(payload.success, expected);
    assert.equal(payload.nonce, nonce);
    assert.ok(payload.exp - payload.iat <= 60);
    assert.deepEqual(Object.keys(payload).sort(), ['exp', 'iat', 'nonce', 'success']);
  }
  const crew = 'worker@example.invalid';
  const call = (path, data) => h.rawRequest(path, { method: 'POST', data, cookie: h.cookie });
  await evaluate('owner@example.invalid', false);
  await evaluate(crew, false);
  const { id } = await (await call('team', { name: 'Testing', email: crew })).json();
  await evaluate(crew.toUpperCase(), true);
  await evaluate('other@example.invalid', false);
  const token = await h.login(crew);
  assert.equal((await h.rawRequest('state?bootstrap=1', { cookie: token })).status, 200);
  assert.equal((await h.rawRequest('admin', { cookie: token })).status, 403);
  const access = 'team/' + id + '/access';
  assert.equal((await call(access, { active: 0 })).status, 200);
  await evaluate(crew, false);
  assert.equal((await h.rawRequest('state?bootstrap=1', { cookie: token })).status, 403);
  assert.equal((await call(access, { active: 1 })).status, 200);
  await evaluate(crew, true);
  assert.equal((await h.rawRequest('state?bootstrap=1', { cookie: token })).status, 401);
  const claims = { identity: { email: crew }, nonce: randomUUID() };
  for (const invalid of [
    'invalid',
    token,
    await h.sign(crew, { identity: claims.identity }),
    await h.sign(crew, { ...claims, exp: 1 }),
    await h.sign(crew, claims, (await generateKeyPair('RS256')).privateKey),
  ]) {
    const r = await post(invalid);
    assert.equal(r.status, 403);
    assert.deepEqual(await r.json(), { success: false });
  }
  assert.equal((await worker.fetch(base + '/evaluate')).status, 404);
  await h.db.exec('ALTER TABLE members RENAME TO unavailable');
  assert.equal((await post(await h.sign(crew, claims))).status, 403);
});
