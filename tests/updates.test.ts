import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Updates, selectRelease, page } from '../desktop/updates'
import { shouldNotify } from '../src/updates'

const day = 86400000
function release(v = '1.10.0', extra: Record<string, unknown> = {}) {
  return {
    draft: false,
    prerelease: v.includes('-'),
    tag_name: 'v' + v,
    html_url: page(v),
    assets: [{ name: 'PokeFocus-v' + v + '-Windows-x64.zip', state: 'uploaded', size: 1 }],
    body: '- Clearer timers',
    ...extra,
  }
}
function fixture(installed = '1.9.0') {
  mkdirSync('.local/tests', { recursive: true })
  const root = mkdtempSync('.local/tests/updates-')
  const config = {
    now: Date.now(),
    calls: 0,
    opened: [] as string[],
    response: async () => Response.json([release()]),
  }
  const create = () =>
    new Updates(
      root,
      installed,
      () => {},
      async (url) => {
        config.opened.push(url)
      },
      async (url, options) => {
        config.calls++
        assert.equal(url, 'https://api.github.com/repos/Bobtheman9o/PokeFocus/releases?per_page=100')
        assert.equal(options?.credentials, 'omit')
        assert.equal(options?.redirect, 'error')
        assert.equal(new Headers(options?.headers).get('authorization'), null)
        assert(options?.signal)
        return config.response()
      },
      () => config.now,
    )
  return { config, root, create, u: create() }
}
for (const [current, latest, beta, status] of [
  ['1.0.0', '1.0.0', false, 'current'],
  ['1.10.0', '1.9.0', false, 'current'],
  ['1.9.0', '1.10.0', false, 'available'],
  ['0.9.0-beta.2', '0.9.0-beta.10', true, 'available'],
  ['0.9.0-beta.2', '0.9.0', true, 'available'],
  ['1.0.0', '1.1.0-beta.1', false, 'empty'],
  ['1.0.0', '1.1.0-beta.1', true, 'available'],
] as const)
  test('compare ' + current + ' with ' + latest + ' beta=' + beta, () => {
    assert.equal(selectRelease([release(latest)], current, beta).status, status)
  })

test('filters drafts and mislabeled previews and chooses the newest usable release independent of order', () => {
  const rows = [
    release('1.10.0'),
    release('1.11.0', { draft: true }),
    release('1.9.1'),
    release('2.0.0-beta.4', { prerelease: false }),
    release('3.0.0', { prerelease: true }),
  ]
  assert.equal(selectRelease(rows, '1.9.0', false).latest, '1.10.0')
  assert.equal(selectRelease(rows.reverse(), '1.9.0', true).latest, '3.0.0')
  assert.equal(selectRelease([release('1.10.0', { draft: true })], '1.0.0', true).status, 'empty')
})
test('untrusted links, malformed versions and markup never turn into external commands', async () => {
  for (const url of [
    'https://evil.example/',
    'javascript:alert(1)',
    page('1.10.0') + '?next=__',
    page('1.9.0'),
  ]) {
    assert.equal(selectRelease([release('1.10.0', { html_url: url })], '1.0.0', true).status, 'invalid')
  }
  for (const v of ['v1.1.0', '01.1.0', '1.2.3/../../', '1.1.0\n', '1.2', '2.3.4+bad/'])
    assert.equal(selectRelease([release(v)], '1.0.0', true).status, 'invalid')
  const row = release('1.10.0', {
    body: '- <img src=x>\n- [Fixed](https://evil.example)\n- **Clean**\u202e\n- extra',
  })
  assert.deepEqual(selectRelease([row], '1.0.0', true).notes, ['Fixed', 'Clean'])
  const { u, config, create } = fixture()
  await u.handle({ type: 'updates', action: 'check' })
  await u.handle({ type: 'updates', action: 'view', version: '1.11.0' })
  assert.deepEqual(config.opened, [])
  await u.handle({ type: 'updates', action: 'view', version: '1.10.0' })
  assert.deepEqual(config.opened, ['https://github.com/Bobtheman9o/PokeFocus/releases/tag/v1.10.0'])
  assert(!shouldNotify(create().state, config.now))
})
test('skipping is persistent, still visible in Settings and limited to the exact version', async () => {
  const { u, config, create } = fixture()
  assert(!u.state.beta)
  await u.check(true)
  assert(shouldNotify(u.state, config.now))
  await u.handle({ type: 'updates', action: 'skip', version: '1.10.0' })
  const restarted = create()
  await restarted.check(true)
  assert.equal(restarted.state.status, 'available')
  assert(!shouldNotify(restarted.state, config.now))
  config.response = async () => Response.json([release('1.11.0')])
  await restarted.check(true)
  assert(shouldNotify(restarted.state, config.now))
})
test('Later holds the notice for a day across restarts', async () => {
  const { u, config, create } = fixture()
  await u.check(true)
  await u.handle({ type: 'updates', action: 'later', version: '1.10.0' })
  config.now += day - 1
  assert(!shouldNotify(create().state, config.now))
  config.now++
  assert(shouldNotify(create().state, config.now))
})
test('automatic checks are opt-in, throttled even after failure and do not block manual checks', async () => {
  const { u, config, create } = fixture('0.9.0-beta.1')
  assert(u.state.beta)
  await u.check()
  assert.equal(config.calls, 0)
  await u.handle({ type: 'updates', action: 'automatic', enabled: true })
  assert.equal(config.calls, 1)
  config.now += day - 1
  await create().check()
  assert.equal(config.calls, 1)
  config.response = async () => {
    throw new TypeError('no network')
  }
  config.now++
  const next = create()
  await next.check()
  assert.equal(config.calls, 2)
  assert.equal(next.state.checked, u.state.checked)
  assert.equal(next.state.latest, u.state.latest)
  assert(!shouldNotify(next.state, config.now))
  await create().check()
  assert.equal(config.calls, 2)
  await next.handle({ type: 'updates', action: 'check' })
  assert.equal(config.calls, 3)
})
test('single request in flight and changing channels clears a stale result', async () => {
  const { u, config, create } = fixture()
  const request = u.check(true)
  assert.equal(u.state.status, 'checking')
  await u.check(true)
  await request
  assert.equal(config.calls, 1)
  await u.handle({ type: 'updates', action: 'beta', enabled: true })
  assert(create().state.beta)
  assert.equal(u.state.latest, undefined)
  assert.equal(u.state.status, 'idle')
})
test('corrupt preferences never opt someone into a network request', async () => {
  const { root, create, config } = fixture()
  writeFileSync(join(root, 'updates.json'), '{"automatic":"yes","beta":false}')
  await create().check()
  assert.equal(config.calls, 0)
})
for (const [status, response] of [
  [
    'offline',
    async () => {
      throw new TypeError('offline')
    },
  ],
  [
    'timeout',
    async () => {
      throw new DOMException('timeout', 'TimeoutError')
    },
  ],
  ['limited', async () => new Response(null, { status: 429 })],
  ['limited', async () => new Response(null, { status: 403, headers: { 'x-ratelimit-remaining': '0' } })],
  ['unavailable', async () => new Response(null, { status: 404 })],
  ['unavailable', async () => new Response(null, { status: 403 })],
  ['unavailable', async () => new Response(null, { status: 401 })],
  ['unavailable', async () => new Response(null, { status: 500 })],
  ['invalid', async () => new Response('{oops')],
  ['invalid', async () => new Response(' '.repeat(2000001))],
  ['invalid', async () => Response.json([null])],
  ['invalid', async () => Response.json({})],
  ['empty', async () => Response.json([])],
  ['missing', async () => Response.json([release('2.0.0', { assets: [] })])],
  [
    'missing',
    async () =>
      Response.json([release('2.0.0', { assets: [{ name: 'mac.zip', state: 'uploaded', size: 5 }] })]),
  ],
] as const)
  test('GitHub response → ' + status, async () => {
    const { u, config } = fixture()
    config.response = response
    await u.check(true)
    assert.equal(u.state.status, status)
    assert(!shouldNotify(u.state, config.now))
  })
test('deleting a release clears the cached notice after a successful check', async () => {
  const { u, config, create } = fixture()
  await u.check(true)
  config.response = async () => Response.json([])
  await u.check(true)
  assert.equal(create().state.latest, undefined)
})
test('stable upgrades inherit beta previews only after an explicit selection', async () => {
  const { u, root } = fixture('1.0.0-beta.1')
  await u.check(true)
  const stable = () =>
    new Updates(
      root,
      '1.0.0',
      () => {},
      async () => {},
    )
  assert(!stable().state.beta)
  await u.handle({ type: 'updates', action: 'beta', enabled: false })
  await u.handle({ type: 'updates', action: 'beta', enabled: true })
  assert(stable().state.beta)
})
