import { createRemoteJWKSet, importJWK, jwtVerify, SignJWT, calculateJwkThumbprint, type JWK } from 'jose';
interface GateEnv {
  ACCESS_TEAM_DOMAIN: string;
  CREW_SIGNING_KEY: string;
  OFFICE: { eligible(email: string): Promise<boolean> };
}
let accessKeys: ReturnType<typeof createRemoteJWKSet> | undefined;
async function signingKeys(env: GateEnv) {
  const privateJwk = JSON.parse(env.CREW_SIGNING_KEY) as JWK;
  if (privateJwk.kty !== 'RSA' || !privateJwk.d || !privateJwk.n || !privateJwk.e)
    throw Error('Key unavailable');
  const key = { kty: 'RSA', n: privateJwk.n, e: privateJwk.e, alg: 'RS256', use: 'sig' };
  return {
    key: { ...key, kid: await calculateJwkThumbprint(key) },
    signer: await importJWK(privateJwk, 'RS256'),
  };
}
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
export default {
  async fetch(request: Request, env: GateEnv): Promise<Response> {
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    try {
      if (path === '/keys' && request.method === 'GET') {
        const { key } = await signingKeys(env);
        return reply({ keys: [key] });
      }
      if (path !== '/evaluate' || request.method !== 'POST') return reply({}, 404);
      if (!request.body || Number(request.headers.get('Content-Length')) > 65536) return reply({}, 413);
      const reader = request.body.getReader(),
        decoder = new TextDecoder();
      let raw = '',
        length = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 65536) {
          await reader.cancel();
          return reply({}, 413);
        }
        raw += decoder.decode(value, { stream: true });
      }
      const token = JSON.parse(raw + decoder.decode()).token;
      if (typeof token !== 'string') return reply({}, 403);
      // Cloudflare signs external evaluations with this Access team's keys.
      // A regular app assertion has no evaluation nonce and nested identity.
      accessKeys ??= createRemoteJWKSet(new URL(env.ACCESS_TEAM_DOMAIN + '/cdn-cgi/access/certs'), {
        timeoutDuration: 3500,
        cacheMaxAge: 600000,
      });
      const { payload } = await jwtVerify(token, accessKeys, {
        algorithms: ['RS256'],
        requiredClaims: ['nonce', 'exp', 'identity'],
      });
      const { nonce } = payload,
        identity = payload.identity as { email?: unknown };
      if (
        typeof nonce !== 'string' ||
        !nonce.length ||
        nonce.length > 512 ||
        typeof identity?.email !== 'string'
      )
        return reply({}, 403);
      const success = (await env.OFFICE.eligible(identity.email)) === true;
      const { key, signer } = await signingKeys(env);
      const now = Math.floor(Date.now() / 1000);
      const response = await new SignJWT({ success, nonce })
        .setProtectedHeader({ alg: 'RS256', typ: 'JWT', kid: key.kid })
        .setIssuedAt(now)
        .setExpirationTime(Math.min(now + 60, payload.exp!))
        .sign(signer);
      return reply({ token: response });
    } catch {
      return reply({ success: false }, 403);
    }
  },
};
