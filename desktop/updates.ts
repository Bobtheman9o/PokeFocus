import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { gt, valid, prerelease } from 'semver'
import type { UpdateCommand, UpdateState } from '../src/updates'

const day = 86400000
const repo = 'Bobtheman9o/PokeFocus'
const api = 'https://api.github.com/repos/' + repo + '/releases?per_page=100'
export const page = (version: string) => 'https://github.com/' + repo + '/releases/tag/v' + version
const versionOf = (v: unknown): v is string => typeof v === 'string' && v.length <= 64 && valid(v) === v
function lines(body: unknown) {
  if (typeof body !== 'string') return []
  return body
    .slice(0, 4000)
    .split(/\r?\n/)
    .filter((s) => /^\s*[-*] /.test(s))
    .map((s) =>
      s
        .replace(/^\s*[-*] /, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\s+by @.*$/, '')
        .replace(/[\p{Cc}\p{Cf}*_`]/gu, '')
        .trim(),
    )
    .filter((s) => s && !/[<>]|https?:|www\./i.test(s))
    .slice(0, 2)
    .map((s) => (s.length > 68 ? s.slice(0, 65) + '…' : s))
}
type Result = Pick<UpdateState, 'status' | 'notes' | 'latest'>

export function selectRelease(data: unknown, installed: string, beta: boolean): Result {
  const empty: Result = { status: 'empty', notes: [], latest: undefined }
  if (!Array.isArray(data) || data.length > 100) return { ...empty, status: 'invalid' }
  let best: Result = empty
  for (const item of data) {
    if (item?.draft === true) continue
    const version =
      typeof item?.tag_name === 'string' && item.tag_name.startsWith('v')
        ? item.tag_name.slice(1)
        : undefined
    if (
      item?.draft !== false ||
      !versionOf(version) ||
      typeof item.prerelease !== 'boolean' ||
      item.html_url !== page(version) ||
      !Array.isArray(item.assets)
    ) {
      if (!best.latest && best.status === 'empty') best = { ...empty, status: 'invalid' }
      continue
    }
    if (!beta && (item.prerelease || prerelease(version))) continue
    const name = 'PokeFocus-v' + version + '-Windows-x64.zip'
    if (
      !item.assets.some(
        (a: { name?: unknown; state?: unknown; size?: number }) =>
          a?.name === name &&
          a.state === 'uploaded' &&
          typeof a.size === 'number' &&
          Number.isSafeInteger(a.size) &&
          a.size > 0,
      )
    ) {
      if (!best.latest) best = { ...empty, status: 'missing' }
      continue
    }
    if (!best.latest || gt(version, best.latest))
      best = {
        status: gt(version, installed) ? 'available' : 'current',
        latest: version,
        notes: lines(item.body),
      }
  }
  return best
}

async function request(fetcher: typeof fetch, installed: string, beta: boolean): Promise<Result> {
  const signal = AbortSignal.timeout(8000)
  const failure = (status: UpdateState['status']): Result => ({ status, notes: [] })
  try {
    const response = await fetcher(api, {
      signal,
      redirect: 'error',
      credentials: 'omit',
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'PokeFocus' },
    })
    if (
      response.status === 429 ||
      (response.status === 403 &&
        (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after')))
    )
      return failure('limited')
    if (!response.ok) return failure('unavailable')
    if (!response.body) return failure('invalid')
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let text = ''
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      text += decoder.decode(chunk.value, { stream: true })
      if (text.length > 2000000) {
        await reader.cancel()
        return failure('invalid')
      }
    }
    return selectRelease(JSON.parse(text + decoder.decode()), installed, beta)
  } catch (error) {
    if (signal.aborted || (error instanceof Error && error.name === 'TimeoutError'))
      return failure('timeout')
    return failure(error instanceof SyntaxError ? 'invalid' : 'offline')
  }
}

function load(file: string, installed: string, now: number): UpdateState {
  const initial: UpdateState = {
    automatic: false,
    beta: !!prerelease(installed),
    notes: [],
    status: 'idle',
  }
  const time = (v: number) => (Number.isSafeInteger(v) && v > 0 && v <= now ? v : undefined)
  try {
    const saved = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof saved.automatic !== 'boolean' || typeof saved.beta !== 'boolean') return initial
    const beta = saved.explicitChannel === true ? saved.beta : initial.beta
    const checked = beta === saved.beta ? time(saved.checked) : undefined
    const latest =
      checked && versionOf(saved.latest) && (beta || !prerelease(saved.latest)) ? saved.latest : undefined
    const fresh = checked && now - checked < (saved.later ? 7 * day : day)
    const status = latest ? (gt(latest, installed) ? 'available' : 'current') : 'empty'
    return {
      automatic: saved.automatic,
      beta,
      explicitChannel: saved.explicitChannel === true,
      checked,
      attempted: time(saved.attempted),
      latest,
      notes: Array.isArray(saved.notes)
        ? lines(
            saved.notes
              .slice(0, 2)
              .map((s: unknown) => '- ' + s)
              .join('\n'),
          )
        : [],
      skipped: versionOf(saved.skipped) ? saved.skipped : undefined,
      viewed: versionOf(saved.viewed) ? saved.viewed : undefined,
      later: Number.isSafeInteger(saved.later) && saved.later <= now + day ? saved.later : undefined,
      status: fresh && ['current', 'available', 'empty'].includes(saved.status) ? status : 'idle',
    }
  } catch {
    return initial
  }
}

export class Updates {
  state: UpdateState
  private file: string
  constructor(
    root: string,
    private installed: string,
    private changed: () => void,
    private open: (url: string) => Promise<void>,
    private fetcher: typeof fetch = fetch,
    private now = Date.now,
  ) {
    this.file = join(root, 'updates.json')
    this.state = load(this.file, installed, now())
  }

  private publish() {
    const tmp = this.file + '.' + crypto.randomUUID() + '.tmp'
    try {
      writeFileSync(tmp, JSON.stringify(this.state), { flag: 'wx', flush: true })
      renameSync(tmp, this.file)
    } catch {
      this.state.warning = 'Could not save update preferences.'
    }
    this.changed()
  }

  async check(manual = false) {
    const s = this.state,
      now = this.now()
    if (
      s.status === 'checking' ||
      (!manual && (!s.automatic || (s.attempted !== undefined && now - s.attempted < day)))
    )
      return
    s.attempted = now
    s.status = 'checking'
    delete s.warning
    this.publish()
    const result = await request(this.fetcher, this.installed, s.beta)
    if (['current', 'available', 'empty'].includes(result.status)) {
      if (s.latest !== result.latest) delete s.later
      Object.assign(s, result, { checked: this.now() })
    } else s.status = result.status
    this.publish()
  }

  async handle(c: UpdateCommand) {
    const s = this.state
    if (c.action === 'check') return this.check(true)
    if (
      'enabled' in c &&
      typeof c.enabled === 'boolean' &&
      (c.action === 'automatic' || c.action === 'beta')
    ) {
      if (c.action === 'beta' && (s.status === 'checking' || c.enabled === s.beta)) return
      s[c.action] = c.enabled
      if (c.action === 'beta')
        Object.assign(s, {
          explicitChannel: true,
          status: 'idle',
          latest: undefined,
          checked: undefined,
          notes: [],
          later: undefined,
        })
      this.publish()
      if (c.action === 'automatic' && c.enabled) await this.check()
      return
    }
    if (s.status !== 'available' || !s.latest || !('version' in c) || c.version !== s.latest) return
    if (c.action === 'skip') s.skipped = s.latest
    else if (c.action === 'later') s.later = this.now() + day
    else if (c.action === 'view') {
      const version = s.latest
      try {
        await this.open(page(version))
        s.viewed = version
      } catch {
        s.warning = 'Could not open the release page. Check your default browser.'
      }
    } else return
    this.publish()
  }
}
