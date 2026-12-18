// Offline release checks. No real account, backup or hosted bucket is accessed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes, randomUUID} from 'node:crypto'
import app from '../dist/server/index.js'
import {verifier} from '../worker/auth.js'

const origin = 'https://portfolio.test'
const state = '/api/studio/state'
const editor = {'x-portfolio-editor': '1', 'content-type': 'application/json'}

async function fixture() {
  const objects = new Map()
  const BUCKET = {
    async get(key) { return objects.get(key) ?? null },
    async head(key) { return objects.get(key) ?? null },
    async put(key, body, {onlyIf} = {}) {
      if (onlyIf?.etagDoesNotMatch === '*' && objects.has(key)) return null
      if (onlyIf?.etagMatches && objects.get(key)?.etag !== onlyIf.etagMatches) return null
      const item = {body, etag: randomUUID(), json: async () => JSON.parse(body)}
      objects.set(key, item)
      return item
    }
  }
  const salt = randomBytes(16).toString('hex')
  const password = randomBytes(24).toString('base64url')
  const env = {BUCKET, PORTFOLIO_AUTH: 'owner:' + salt + ':' + await verifier(password, salt)}
  const get = (path, headers) => app.fetch(new Request(origin + path, {headers}), env)
  const post = (path, body, headers) => app.fetch(new Request(origin + path, {
    method: 'POST', headers: {origin, ...headers}, body
  }), env)
  const signIn = async () => {
    const fields = new URLSearchParams({username: 'owner', password, next: '/admin/'})
    const login = await post('/auth/login', fields)
    assert.equal(login.status, 303)
    return login.headers.get('set-cookie')
  }
  return {env, get, post, signIn}
}

test('missing or invalid configuration closes private routes while live content stays public', async () => {
  const {env, get} = await fixture()
  for (const value of [undefined, 'invalid']) {
    env.PORTFOLIO_AUTH = value
    assert.equal((await get('/')).status, 200)
    for (const path of ['/admin/', state, '/?preview=1']) {
      const response = await get(path)
      assert.equal(response.status, 503)
      assert.match(response.headers.get('cache-control'), /no-store/)
    }
  }
})

test('the Worker does not serve the backup, raw bucket keys or project source', async () => {
  const {get} = await fixture()
  for (const path of ['/backup/snapshot-v1.json', '/studio/snapshot-v1.json', '/private/admin-sessions-v2',
    '/.openai/hosting.json', '/worker/auth.js', '/dist/server/index.js', '/admin.html']) {
    assert.equal((await get(path)).status, 404, path)
  }
})

test('sign-in and portfolio HTML block framing, MIME sniffing and caching', async () => {
  const {get} = await fixture()
  for (const path of ['/', '/admin/', '/?preview=1']) {
    const {headers} = await get(path)
    assert.match(headers.get('cache-control'), /no-store/)
    assert.equal(headers.get('x-content-type-options'), 'nosniff')
    const csp = headers.get('content-security-policy')
    assert.match(csp, /frame-ancestors 'none'/)
    assert.match(csp, /base-uri 'none'/)
    assert.match(csp, /form-action 'self'/)
  }
})

test('session cookie protections and secret rotation', async () => {
  const {env, get, signIn} = await fixture()
  const value = await signIn()
  assert.match(value, /^__Host-portfolio=[0-9a-f]{64};/)
  for (const part of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Max-Age=14400']) {
    assert.ok(value.split('; ').includes(part), part)
  }
  assert.doesNotMatch(value, /domain=/i)
  const headers = {cookie: value.split(';')[0]}
  assert.equal((await get(state, headers)).status, 200)
  env.PORTFOLIO_AUTH = (await fixture()).env.PORTFOLIO_AUTH
  assert.equal((await get(state, headers)).status, 401)
})

test('server expires a session even if the client retains its cookie', async t => {
  const {get, signIn} = await fixture()
  const headers = {cookie: (await signIn()).split(';')[0]}
  const later = Date.now() + 4 * 3600 * 1000 + 1
  t.mock.method(Date, 'now', () => later)
  assert.equal((await get(state, headers)).status, 401)
})

test('studio requires an editor header and rejects stale changes and unapproved uploads', async () => {
  const {get, post, signIn} = await fixture()
  const cookie = (await signIn()).split(';')[0]
  const change = '/api/studio/change'
  const initial = await (await get(state, {cookie})).json()
  const body = JSON.stringify({revision: initial.revision, action: 'save', data: initial.live})
  assert.equal((await post(change, body, {cookie, 'content-type': 'application/json'})).status, 403)
  assert.equal((await post(change, body, {cookie, ...editor})).status, 200)
  assert.equal((await post(change, body, {cookie, ...editor})).status, 409)
  const upload = (type, data) => post('/api/studio/upload', data, {cookie, ...editor, 'content-type': type})
  assert.equal((await upload('text/plain', 'sample')).status, 415)
  assert.equal((await upload('application/pdf', 'incomplete document')).status, 400)
  assert.equal((await upload('image/png', new Uint8Array(6 * 1024 * 1024 + 1))).status, 413)
})
