import { species } from '../src/collection'
import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Saves } from '../desktop/storage'
import { Study } from '../desktop/study'
import { readBook } from '../desktop/statsData'
import { example } from '../desktop/statsDemo'
import { calculate, goalOn, streaks } from '../desktop/analytics'
import { csv, csvCell } from '../desktop/statExports'
import { blankSubject, blankTask, focusDefaults, day, shift, type JournalEdit } from '../src/planner'
import { starter } from '../src/routines'
import type { Command } from '../src/session'
import {
  initialQuery,
  periodsFor,
  minute,
  hour,
  fullDay,
  validRequest,
  brief,
  exact,
  strength,
  dayCount,
  type Query,
} from '../src/statistics'

process.env.TZ = 'Europe/Berlin'
const monitors = [{ id: 1, width: 1440, height: 840, name: 'Desk', dpi: 1 }]
const base = new Date(2026, 11, 16, 12).getTime(),
  today = day(base)
const query = (now: number, extra: Partial<Query> = {}): Query => ({
  ...initialQuery('Real', now),
  period: 'All time',
  view: 'History',
  ...extra,
})
function directory() {
  const root = join('.local', 'tests')
  mkdirSync(root, { recursive: true })
  return mkdtempSync(join(root, 'statistics-'))
}
function fixture(t: TestContext, dir = directory()) {
  let saves = new Saves(dir, 1),
    study = new Study(saves)
  const send = (c: Command, now = base) => study.dispatch(c, now, monitors)
  const edit = (edit: JournalEdit, now = base) => send({ type: 'plan', demo: false, edit }, now)
  const p = () => study.snapshot(monitors).planner!
  const start = (routine = '', subject = '', title = 'Algebra', estimate = 20) => {
    edit({ op: 'task', fields: { ...blankTask(title, today), subject, routine, estimate }, id: '' })
    const task = p().tasks.at(-1)!
    send({
      type: 'focus',
      demo: false,
      value: focusDefaults(p(), study.library, study.snapshot(monitors).collection.equipped, task),
    })
    return task.id
  }
  const book = (now = base + 2 * hour) => {
    const db = new DatabaseSync(join(dir, 'study.sqlite'), { readOnly: true })
    try {
      return readBook(db, now)
    } finally {
      db.close()
    }
  }
  const report = (q: Partial<Query> = {}, now = base + 2 * hour) => calculate(book(now), query(now, q), now)
  const reopen = () => {
    saves.close()
    saves = new Saves(dir, 1)
    study = new Study(saves)
  }
  t.after(() => saves.close())
  return {
    view: () => study.snapshot(monitors),
    send,
    edit,
    p,
    start,
    book,
    report,
    reopen,
    saves,
    bank: (n: number) => study.checkpoint(n),
  }
}

test('disjoint milliseconds add before display rounding, repeated callbacks never multiply a receipt', (t) => {
  const { send, bank, report } = fixture(t)
  send({ type: 'start' })
  bank(base + 1023)
  bank(base + 1023)
  send({ type: 'pause' }, base + 30100)
  send({ type: 'start' }, base + 3 * minute)
  send({ type: 'end' }, base + 3 * minute + 30333)
  bank(base + hour)
  const r = report()
  assert.equal(r.summary.ms, 60433)
  assert.equal(r.summary.count, 1)
  assert.equal(r.summary.interrupted, 1)
  assert.equal(r.history[0].entry.spans.length, 2)
  assert.equal(r.bars.find((b) => b.from === today)!.ms, 60433)
  assert.equal(brief(r.summary.ms), '1m')
  assert.equal(exact(r.summary.ms), '1m 0.433s')
  assert.equal(r.subjects.find((x) => x.id === '_')!.ms, 60433)
})
test('15 minutes of an interrupted 25-minute timer earn no harvest or friendship', (t) => {
  const { start, send, report } = fixture(t)
  start()
  send({ type: 'end' }, base + 15 * minute)
  const r = report({ outcome: 'Interrupted' })
  assert.equal(r.summary.ms, 900000)
  assert.equal(r.summary.interrupted, 1)
  assert.equal(r.summary.berries, 0)
  assert.equal(r.friends[0].minutes, 0)
  assert.equal(report({ outcome: 'Completed' }).matches, 0)
  assert.equal(r.history[0].entry.elapsed, 900000)
})
test('3/17/5/5 plan has exactly three productive spans, four receipts and one harvest', (t) => {
  const { start, report, bank, saves } = fixture(t)
  const task = start(starter.id)
  bank(base + 30 * minute)
  bank(base + 31 * minute)
  const r = report({ task, partner: 'pikachu', routine: starter.id })
  assert.equal(r.summary.ms, 1500000)
  assert.equal(r.summary.berries, 5)
  assert.equal(r.summary.completed, 1)
  assert.deepEqual(r.bars.find((b) => b.from === today)!.phases, {
    Preparation: 180000,
    Focus: 1020000,
    Review: 300000,
  })
  const e = r.history[0].entry
  assert.equal(e.elapsed, 1800000)
  assert.equal(e.phases[3].elapsed, 300000)
  assert.equal(e.spans.length, 3)
  assert.equal(r.history.length, 1)
  assert.equal(r.friends[0].minutes, 25)
  const revision = saves.pantry().revision
  assert(saves.feed(5, revision, base + 32 * minute))
  assert(!saves.feed(5, revision, base + 33 * minute))
  assert.deepEqual(report().growth, [{ stage: 1, date: today }])
  assert.equal(report().inventory + report().eaten, r.earned)
})
test('restart plus crash recovery retain both attempts, never downtime or extra rewards', (t) => {
  const { start, send, bank, reopen, report } = fixture(t)
  start(starter.id)
  bank(base + 4 * minute)
  send({ type: 'reset' }, base + 7 * minute)
  send({ type: 'start' }, base + 10 * minute)
  bank(base + 12 * minute)
  reopen()
  assert.equal(report().summary.ms, 9 * minute)
  send({ type: 'recover' }, base + hour)
  bank(base + 85 * minute)
  const r = report()
  assert.equal(r.summary.ms, 29 * minute)
  assert.equal(r.history[0].entry.attempt, 1)
  assert.deepEqual(r.bars.find((b) => b.from === today)!.phases, {
    Preparation: 3 * minute,
    Focus: 21 * minute,
    Review: 5 * minute,
  })
  assert.equal(r.summary.berries, 5)
  assert.equal(r.friends[0].minutes, 25)
})
test('subject rename and archival retain frozen labels, linked tasks, exact estimates and editable note only', (t) => {
  const { start, p, edit, report, bank, saves } = fixture(t)
  edit({ op: 'subject', id: '', fields: { ...blankSubject(), name: 'Original' } })
  const sub = p().subjects[0]
  const task = start('', sub.id, 'A "quoted", task')
  bank(base + 25 * minute)
  const id = p().reflections[0].run
  assert(!saves.editNote(id, 'premature'))
  edit({ op: 'reflect', run: id, result: 'Finished the task', note: 'first' }, base + 26 * minute)
  edit({ op: 'subject', id: sub.id, fields: { ...sub, name: 'Renamed' } }, base + 27 * minute)
  edit({ op: 'archiveSubject', id: sub.id }, base + 28 * minute)
  edit({ op: 'archive', id: task }, base + 29 * minute)
  assert(saves.editNote(id, 'Private\nsecond'))
  assert(!saves.editNote(id, 'a'.repeat(601)))
  assert(!saves.editNote('absent', 'x'))
  const r = report({ subject: sub.id, search: 'original' })
  assert.equal(r.history[0].entry.name, 'Original')
  assert.equal(r.history[0].entry.note, 'Private\nsecond')
  assert.equal(r.history[0].entry.result, 'Finished the task')
  assert.equal(r.subjects[0].name, 'Renamed')
  assert.equal(r.subjects[0].ms, 25 * minute)
  assert(r.catalog.find((s) => s.id === sub.id)?.archived)
  assert.equal(report({ search: 'RENAME' }).matches, 1)
  assert.equal(report({ search: 'quoted' }).matches, 1)
  assert.equal(r.summary.berries, 5)
  assert.deepEqual(r.estimates, { count: 1, difference: 5 * minute })
  const redacted = csv(r, 'Sessions', false, false)
  assert(!redacted.includes('quoted') && !redacted.includes('Private'))
  const included = csv(r, 'Sessions', true, true)
  assert(included.includes('"A ""quoted"", task"') && included.includes('"Private\nsecond"'))
})
test('midnight over a month boundary splits time while assigning a single terminal outcome', (t) => {
  const { send, report } = fixture(t)
  const midnight = new Date(2027, 0, 1).getTime()
  send({ type: 'start' }, midnight - 3 * minute)
  send({ type: 'end' }, midnight + 9 * minute)
  const now = midnight + hour
  const a = report({ period: 'Last month' }, now),
    b = report({ period: 'This month' }, now)
  assert.equal(a.summary.ms, 180000)
  assert.equal(b.summary.ms, 540000)
  assert.equal(a.summary.interrupted, 0)
  assert.equal(b.summary.interrupted, 1)
  assert.equal(b.history[0].ms, 540000)
  assert.equal(
    report({ group: 'Month' }, now).bars.reduce((n, x) => n + x.ms, 0),
    720000,
  )
})
for (const [m, d, expected] of [
  [2, 29, [5, 0, 60, 25]],
  [9, 25, [5, 85, 0, 0]],
] as const)
  test(
    'stored Berlin offsets distribute clock change across actual occupied hours in month ' + (m + 1),
    (t) => {
      const { send, report } = fixture(t)
      const at = new Date(2026, m, d, 1, 55).getTime()
      send({ type: 'minutes', value: 120 }, at)
      send({ type: 'start' }, at)
      send({ type: 'end' }, at + 90 * minute)
      const r = report({ period: 'Today' }, at + 91 * minute)
      assert.equal(r.summary.ms, 90 * minute)
      assert.deepEqual(
        r.hours.slice(145, 149).map((n) => n / minute),
        expected,
      )
      assert.equal(
        r.hours.reduce((s, n) => s + n, 0),
        90 * minute,
      )
    },
  )
test('Monday through Wednesday afternoon compares through the same Wednesday minute', () => {
  const now = new Date(2026, 11, 16, 15, 12).getTime()
  const { current, previous } = periodsFor(query(now, { period: 'This week' }), now, today)
  assert.equal(current.from, '2026-12-14')
  assert.equal(current.to, today)
  assert.deepEqual(previous, { from: '2026-12-07', to: '2026-12-09', cut: 912 * minute })
  const b = example('Empty', now)
  const e = example('First week', now).entries[0]
  b.entries = [
    {
      ...e,
      date: '2026-12-09',
      start: 910 * minute,
      endDay: '2026-12-09',
      end: 920 * minute,
      spans: [
        { date: '2026-12-09', kind: 'Focus', ordinal: 0, attempt: 0, ms: 600000, start: 910 * minute },
      ],
    },
  ]
  const r = calculate(b, query(now, { period: 'This week' }), now)
  assert.equal(r.prior.ms, 120000)
  assert.equal(r.prior.completed + r.prior.interrupted, 0)
  assert.equal(r.summary.ms, 0)
})
test('leap day, uneven months and equivalent custom periods use calendar days', () => {
  const now = new Date(2024, 1, 29, 14).getTime()
  const year = periodsFor(query(now, { period: 'This year' }), now, today)
  assert.equal(year.previous.to, '2023-02-28')
  assert.equal(year.previous.cut, fullDay)
  assert.equal(dayCount(year.current.from, year.current.to), 60)
  const march = new Date(2024, 2, 31, 10).getTime()
  const prev = periodsFor(query(march, { period: 'This month' }), march, today).previous
  assert.deepEqual(prev, { from: '2024-02-01', to: '2024-02-29', cut: fullDay })
  const shifted = periodsFor(
    query(march, { period: 'Custom', step: -1, from: '2024-03-01', to: '2024-03-03' }),
    march,
    today,
  )
  assert.equal(shifted.current.from, '2024-02-27')
  assert.equal(shifted.current.to, '2024-02-29')
  const leap = calculate(example('Empty', now), query(now, { view: 'Activity' }), now)
  assert.equal(leap.daily.length, 366)
  assert.equal(leap.daily[59].date, '2024-02-29')
})
test('six heatmap levels include positive sub-minute durations and exact bounds', () => {
  assert.deepEqual(
    [0, 1, 1799999, 1800000, 3600000, 7200000, 10800000].map(strength),
    [0, 1, 1, 2, 3, 4, 5],
  )
})
test('streaks ignore a rest day even with activity, wait until tomorrow and skip missing goals', () => {
  const log = [5, 4, 20, 5, 0].map((n, i) => ({
    date: shift(today, i - 4),
    goal: [null, 0, 10, 5, 20][i],
    ms: n * minute,
  }))
  assert.deepEqual(streaks(log, today), { active: 3, best: 3, goals: 2, bestGoals: 2 })
  assert.deepEqual(streaks(log, shift(today, 1)), { active: 0, best: 3, goals: 0, bestGoals: 2 })
})
test('goals begin on their actual effective date, weekly overrides persist and derived target is 16 hours', (t) => {
  const { edit, book, report, reopen } = fixture(t)
  const initial = book().goals[0].date,
    one = new Date(initial + 'T11:00').getTime()
  assert.equal(report({}, one).target, 960)
  const values = [30, 30, 30, 30, 30, 0, 0]
  const two = new Date(shift(initial, 1) + 'T11:00').getTime()
  edit({ op: 'goals', values, weekly: 260 }, two)
  edit({ op: 'goals', values, weekly: -2 }, two)
  reopen()
  const goals = book(two).goals
  assert.equal(goalOn(goals, shift(initial, -1)), null)
  assert([120, 180].includes(goalOn(goals, initial)!))
  assert.equal(report({}, one).target, 960)
  assert.equal(report({}, two).target, 260)
  edit({ op: 'goals', values, weekly: null }, two + 1)
  assert.equal(report({}, two + 2).target, 150)
  assert.equal(book(two).goals.length, 2)
})
test('migration protects v6 intervals and legacy receipts without inferring old dates or goals', (t) => {
  const dir = directory(),
    s = new Saves(dir, 1),
    study = new Study(s)
  study.dispatch({ type: 'start' }, base, monitors)
  study.checkpoint(base + 25 * minute)
  s.close()
  const db = new DatabaseSync(join(dir, 'study.sqlite'))
  db.exec('DROP TABLE run_clock; DROP TABLE growth_dates; DROP TABLE goal_history; PRAGMA user_version=6')
  db.prepare("INSERT INTO runs VALUES('old',?,?,?,?,'completed')").run(
    base - 2 * fullDay,
    base - 2 * fullDay + minute,
    '{"minutes":1}',
    60000,
  )
  db.prepare("INSERT INTO phases VALUES('old',0,'Focus','Timer',60000,60000,'completed')").run()
  db.exec('UPDATE garden SET berries=0,eaten=5')
  db.close()
  const { book, report } = fixture(t, dir)
  const r = report()
  assert.equal(r.legacy, 1)
  assert.equal(r.summary.completed, 2)
  assert.equal(r.summary.ms, 25 * minute)
  assert.equal(r.summary.avg, 25 * minute)
  assert.equal(r.eaten, 5)
  assert.deepEqual(r.growth, [])
  assert.equal(report({ outcome: 'Legacy' }).history[0].entry.phases[0].elapsed, 60000)
  assert.equal(goalOn(book().goals, shift(day(), -1)), null)
  const file = readdirSync(join(dir, 'backups')).find((n) => n.startsWith('migration-'))!
  const copy = new DatabaseSync(join(dir, 'backups', file), { readOnly: true })
  assert.equal(copy.prepare('PRAGMA user_version').get()!.user_version, 6)
  assert.equal(copy.prepare('PRAGMA quick_check').get()!.quick_check, 'ok')
  assert.equal(copy.prepare('SELECT sum(ms) total FROM productive').get()!.total, 1500000)
  copy.close()
})
test('missing estimates and check-offs without tracked time are excluded', () => {
  const b = example('One month', base)
  const t = b.tasks.find((t) => t.completed)!
  b.tasks = [
    { ...t, estimate: 0 },
    { ...t, id: 'no-spans', estimate: 100000 },
  ]
  const r = calculate(b, query(base), base)
  assert.equal(r.summary.tasks, 2)
  assert.deepEqual(r.estimates, { count: 0, difference: 0 })
})
test('practice is deterministic, respects initial pet settings and cannot change real receipts', (t) => {
  const { send, book } = fixture(t)
  const before = book()
  send({ type: 'mode', value: 10 })
  send({ type: 'journal', demo: true, open: true, statistics: true })
  const a = example('One year', base)
  assert.deepEqual(a, example('One year', base))
  assert(a.entries.some((e) => e.endDay !== e.date))
  assert(a.entries.some((e) => e.status === 'Interrupted'))
  assert.equal(a.friends.length, species.length)
  const weekly = calculate(a, query(base, { view: 'Weekly' }), base)
  assert(weekly.observations.length <= 3)
  send({ type: 'journal', demo: true, open: false, statistics: true })
  send({ type: 'mode', value: 0 })
  assert.deepEqual(book(), before)
  assert.throws(() => example('Real', base))
})
test('no-data reports omit patterns, false comparisons and fabricated weekly leaders', () => {
  const r = calculate(example('Empty', base), query(base, { view: 'Weekly' }), base)
  assert.equal(r.summary.ms, 0)
  assert.equal(r.matches, 0)
  assert.equal(r.least, '—')
  assert.equal(r.favourite, '—')
  assert.equal(r.top, '—')
  assert.equal(r.prior.ms, 0)
  assert.deepEqual(r.observations, [])
})
test('export includes all matched sessions, preserves UTF-8, quotes and formula protection', () => {
  const b = example('One month', base)
  const q = query(base)
  const r = calculate(b, q, base, true)
  assert.equal(calculate(b, q, base).history.length, 20)
  assert.equal(r.history.length, b.entries.length)
  const text = csv(r, 'Sessions', false, false)
  assert(text.startsWith('\ufeff"Start date"'))
  assert.equal(text.split('\r\n').length, r.matches + 2)
  for (const x of ['=SUM(A1)', ' +1', '-2', '@key', '\t=cmd', '\ncmd', '＝test'])
    assert.equal(csvCell(x)[1], "'")
  assert.equal(csvCell('Poké, "A"'), '"Poké, ""A"""')
  assert.equal(csv(r, 'Daily totals', false, false).split('\r\n').length, 32)
  assert(csv(r, 'Subject summary', false, false).includes('"Uncategorised"'))
})
test('IPC rejects invalid date ranges, oversized exports, fake sources and mismatched mode', () => {
  const q = query(base)
  assert(validRequest({ op: 'read', query: q }, false))
  assert(!validRequest({ op: 'read', query: q }, true))
  assert(!validRequest({ op: 'read', query: { ...q, source: 'Large' } }, false))
  assert(!validRequest({ op: 'read', query: { ...q, from: '2026-02-29' } }, false))
  assert(!validRequest({ op: 'read', query: { ...q, step: Infinity } }, false))
  assert(
    !validRequest(
      {
        op: 'export',
        kind: 'Weekly report',
        titles: false,
        notes: false,
        pixels: new Uint8ClampedArray(1),
        query: q,
      },
      false,
    ),
  )
  assert(!validRequest({ op: 'note', id: '', query: q, note: '' }, false))
})

test('field notes, filtered subjects and time by partner reconcile over a full week', () => {
  const b = example('One year', base)
  const q = query(base, { view: 'Weekly', week: -1 })
  const r = calculate(b, q, base)
  assert.equal(r.range.from, '2026-12-07')
  assert.equal(r.range.to, '2026-12-13')
  const ms = b.entries
    .flatMap((e) => e.spans)
    .filter((s) => s.date >= '2026-12-07' && s.date < '2026-12-14')
    .reduce((n, s) => n + s.ms, 0)
  assert.equal(r.summary.ms, ms)
  assert.equal(
    r.partners.reduce((n, g) => n + g.ms, 0),
    ms,
  )
  assert.equal(
    r.subjects.reduce((n, g) => n + g.ms, 0),
    ms,
  )
  assert.equal(r.observations.length, 3)
  const selected = r.subjects[0]
  assert.equal(calculate(b, { ...q, subject: selected.id }, base).summary.ms, selected.ms)
})

test('practice and real requests cannot cross modes with either initial visibility setting', (t) => {
  const { send, book, view } = fixture(t)
  for (const visible of [false, true]) {
    if (visible) send({ type: 'visibility' })
    const before = book()
    send({ type: 'mode', value: 10 })
    send({ type: 'journal', demo: true, open: true, statistics: true })
    assert(view().statisticsDemo)
    send({ type: 'plan', demo: false, edit: { op: 'template' } })
    send({ type: 'start' })
    send({ type: 'journal', demo: true, open: false, statistics: true })
    send({ type: 'mode', value: 0 })
    assert.equal(view().session.visible, visible)
    assert(!view().journal)
    assert.deepEqual(book(), before)
  }
})
