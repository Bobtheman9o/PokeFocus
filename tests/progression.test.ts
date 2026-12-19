import { species, bonds } from '../src/collection'
import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { Saves } from '../desktop/storage'
import { Study } from '../desktop/study'
import { readBook } from '../desktop/statsData'
import { calculate } from '../desktop/analytics'
import { initialQuery } from '../src/statistics'
import { day, shift, monday, weekday } from '../src/planner'
import { initial } from '../src/session'
import {
  badges,
  thresholds,
  rank,
  meter,
  generate,
  dailyRules,
  balance,
  type Objectives,
} from '../src/progression'
process.env.TZ = 'America/New_York'
const start = new Date(2026, 11, 14, 9).getTime(),
  minute = 60000
function folder() {
  const base = join('.local', 'tests')
  mkdirSync(base, { recursive: true })
  return mkdtempSync(join(base, 'trainer-'))
}
const file = (dir: string) => join(dir, 'study.sqlite')
function fixture(t: TestContext, now = start) {
  const dir = folder()
  let saves = new Saves(dir, 1, false, now)
  const db = new DatabaseSync(file(dir))
  t.after(() => {
    db.close()
    saves.close()
  })
  const total = (sql: string) => Number(Object.values(db.prepare(sql).get()!)[0])
  const study = (minutes: number, id = 'lap', time = now) => {
    saves.save(undefined, {
      run: { id, startedAt: time },
      session: { ...initial(1), since: time, minutes },
      now: time + minutes * minute,
    })
  }
  const reopen = (when = now) => {
    saves.close()
    saves = new Saves(dir, 1, false, when)
    return saves
  }
  return {
    dir,
    db,
    total,
    study,
    reopen,
    get s() {
      return saves
    },
    state: () => saves.trainer!,
    xp: () => total("SELECT coalesce(sum(amount),0) FROM xp_awards WHERE source LIKE 'study:%'"),
  }
}
test('100 level thresholds increase, cap and preserve overflow XP', () => {
  assert.equal(thresholds.length, 100)
  for (const [i, n] of thresholds.entries()) {
    assert.equal(rank(n), i + 1)
    if (i) assert.equal(rank(n - 1), i)
    if (i > 1) assert(n - thresholds[i - 1] > thresholds[i - 1] - thresholds[i - 2])
  }
  assert.equal(meter(1000000).fraction, 1)
  assert.equal(new Set(badges.map((b) => b.id)).size, badges.length)
  assert(badges.length >= 40 && dailyRules.length >= 20)
})
const ctx: Objectives = {
  goals: Array(7).fill(60),
  friends: 1,
  subjects: 1,
  tasks: 0,
  top: false,
  review: false,
  routine: false,
  prep: false,
}
test('three distinct eligible objectives even on rest days, short weeks and empty profiles', () => {
  for (let i = 0; i < 80; i++) {
    const d = shift(day(start), i)
    for (const weekly of [false, true])
      for (const goal of [0, 1, 5, 120]) {
        const opts = { ...ctx, goals: Array(7).fill(goal) }
        const qs = generate(d, weekly, opts)
        assert.deepEqual(qs, generate(d, weekly, opts))
        assert.equal(qs.length, 3)
        assert.equal(new Set(qs.map((q) => q.group)).size, 3)
        for (const q of qs) {
          assert(q.target > 0)
          if (!goal) assert(q.target === 1)
          assert(!['routines', 'partners', 'tasks', 'linked', 'review', 'prep', 'top'].includes(q.metric))
          if (q.metric === 'subjects') assert.equal(q.target, 1)
          if (q.metric === 'days') assert(q.target <= 7 - weekday(d))
        }
      }
  }
})
test('sub-minute efforts across stopped sessions add once, with no credit for downtime or task toggles', (t) => {
  const f = fixture(t)
  for (let i = 0; i < 2; i++) {
    const at = start + i * 3600000
    const p = {
      run: { id: String(i), startedAt: at },
      session: { ...initial(1), since: at },
      now: at + 30500,
      end: true,
    }
    f.s.save(undefined, p)
    f.s.save(undefined, p)
    assert.equal(f.xp(), i)
    f.reopen(at + 3500000)
  }
  assert.equal(f.state().ms, 61000)
  const before = f.state().xp
  const p = f.s.editPlan({ op: 'quick', scheduled: day(start), title: 'Practice' }, start, [])
  f.s.editPlan({ op: 'toggle', id: p.tasks[0].id }, start, [])
  assert.equal(f.state().xp, before)
  assert.equal(f.state().metrics.tasks, 0)
})
test('recovery, restart attempts and a break use banked intervals exactly once', (t) => {
  const f = fixture(t)
  const app = new Study(f.s)
  app.dispatch({ type: 'tab', value: 'routines' }, start, [])
  app.dispatch({ type: 'start' }, start, [])
  app.checkpoint(start + 90000)
  const restored = new Study(f.reopen(start + 300000))
  assert(restored.recovery)
  restored.dispatch({ type: 'recover' }, start + 300000, [])
  restored.dispatch({ type: 'reset' }, start + 330000, [])
  restored.dispatch({ type: 'start' }, start + 330000, [])
  restored.checkpoint(start + 330000 + 30 * minute)
  assert.equal(f.state().ms, 27 * minute)
  assert.equal(f.xp(), 27)
  assert.equal(f.state().metrics.routines, 1)
  assert.equal(f.total('SELECT sum(eligible) FROM harvests'), 25)
})
test('saved quests survive reopening, one swap per date, a Monday reset and a clock rollback', (t) => {
  const f = fixture(t)
  const d = day(start),
    old = f.state().quests
  const q = old[0]
  f.s.refresh(start, { op: 'replace', date: d, id: q.id })
  const changed = f.state().quests
  assert.notEqual(changed[0].id, q.id)
  f.s.refresh(start, { op: 'replace', date: d, id: old[1].id })
  f.reopen()
  assert.deepEqual(f.state().quests, changed)
  for (const offset of [1, 6, 7]) {
    const at = start + offset * 86400000
    f.s.refresh(at)
    assert.equal(f.state().quests[0].date, day(at))
    assert.equal(f.state().quests[3].date, monday(day(at)))
    assert(!f.state().replaced)
  }
  f.s.refresh(start)
  assert(f.state().replaced)
  assert.deepEqual(f.state().quests, changed)
})
test('daily and weekly payouts remain separate from normal harvests, XP and garden growth', (t) => {
  const f = fixture(t)
  f.study(120)
  const before = f.state(),
    p = f.s.pantry()
  const complete = before.quests.filter((q) => q.complete)
  assert(complete.some((q) => q.period === 'daily') && complete.some((q) => q.period === 'weekly'))
  const extra = complete.reduce((n, q) => n + balance[q.period].berries, 0)
  assert.equal(p.berries, 24 + extra)
  assert.equal(p.pending, 24)
  assert.equal(
    before.xp,
    120 +
      complete.reduce((n, q) => n + balance[q.period].xp, 0) +
      badges.filter((b) => before.unlocked[b.id]).reduce((n, b) => n + b.xp, 0),
  )
  f.study(120)
  f.reopen()
  assert.deepEqual(f.state(), before)
  const book = readBook(f.db, start + 180 * minute)
  const r = calculate(
    book,
    { ...initialQuery('Real', start + 180 * minute), period: 'All time' },
    start + 180 * minute,
  )
  assert.equal(r.summary.ms, 120 * minute)
  assert.equal(r.summary.berries, 24)
  assert.equal(r.bonus, extra)
  assert.equal(r.earned, p.berries)
  assert(f.s.feed(1, p.revision, start + 181 * minute))
  assert(f.state().unlocked['eaten-1'])
  assert.equal(f.s.pantry().eaten + f.s.pantry().berries, 24 + extra)
  assert.equal(f.total('SELECT sum(amount) FROM bonus_berries'), extra)
})
test('failed quest credit rolls back effort, XP, harvest, friendship, badge and pending notices together', (t) => {
  const f = fixture(t),
    prior = f.state()
  f.db.exec(
    "CREATE TRIGGER fail_reward BEFORE INSERT ON bonus_berries BEGIN SELECT RAISE(ABORT,'no room');END",
  )
  assert.throws(() => f.study(120), /no room/)
  assert.equal(f.total('SELECT count(*) FROM productive'), 0)
  assert.equal(f.total('SELECT count(*) FROM harvests'), 0)
  assert.equal(f.total('SELECT count(*) FROM trainer_notices'), 0)
  assert.equal(f.s.collection().friends[0].minutes, 0)
  assert.equal(f.xp(), 0)
  assert.deepEqual(f.state(), prior)
  f.db.exec('DROP TRIGGER fail_reward')
  f.study(120)
  assert.equal(f.xp(), 120)
})
test('unseen summaries, privacy, showcases and cosmetics persist and stale acknowledgement is harmless', (t) => {
  const f = fixture(t)
  f.study(120)
  const a = f.state(),
    id = a.notice!.id
  f.s.refresh(start, {
    op: 'look',
    value: { ...a.look, background: 'Moonrise', avatar: 'Mystic', showcase: ['minutes-60'] },
  })
  f.s.refresh(start, { op: 'profile', value: { name: 'Moss', widget: false, notify: false } })
  f.reopen()
  assert.equal(f.state().notice?.id, id)
  assert.deepEqual(f.state().look.showcase, ['minutes-60'])
  assert.equal(f.state().look.avatar, 'Mystic')
  assert.equal(f.state().look.background, 'Moonrise')
  assert.equal(f.state().profile.notify, false)
  f.s.refresh(start, { op: 'look', value: { ...a.look, border: 'Aurora' } })
  assert.equal(f.state().look.avatar, 'Mystic')
  f.s.feed(1, f.s.pantry().revision, start)
  f.s.refresh(start, { op: 'seen', id })
  assert(f.state().notice!.id > id)
  f.s.refresh(start, { op: 'seen', id: f.state().notice!.id })
  f.reopen()
  assert(!f.state().notice)
})
test('migration verifies v7 backup, honours reliable minutes once and leaves harvests and historical dates alone', () => {
  const dir = folder()
  const s = new Saves(dir, 1, false, start)
  s.save(undefined, {
    run: { id: 'earlier', startedAt: start },
    session: { ...initial(1), since: start, minutes: 60 },
    now: start + 60 * minute,
  })
  s.close()
  const legacy = new DatabaseSync(file(dir))
  legacy.exec(`DROP TABLE bonus_berries; DROP TABLE quest_completions; DROP TABLE challenges; DROP TABLE replacements; DROP TABLE trainer; DROP TABLE completed_study;
 DROP TABLE trophies; DROP TABLE trainer_notices; DROP TABLE outfit; DROP TABLE cosmetics; DROP TABLE xp_awards;
 UPDATE garden SET berries=12,revision=1; PRAGMA user_version=7`)
  legacy.close()
  const next = new Saves(dir, 1, false, start + 120 * minute)
  const xp = next.trainer!.xp
  assert(xp >= 60)
  assert.equal(next.trainer!.unlocked['minutes-60'], 'Earlier study')
  assert.equal(next.pantry().berries, 12)
  assert(!next.trainer!.notice)
  assert.equal(next.collection().friends[0].minutes, 60)
  next.close()
  const copy = new DatabaseSync(
    join(
      dir,
      'backups',
      readdirSync(join(dir, 'backups')).find((n) => n.startsWith('migration-'))!,
    ),
    { readOnly: true },
  )
  assert.equal(copy.prepare('PRAGMA user_version').get()!.user_version, 7)
  assert.equal(copy.prepare('PRAGMA quick_check').get()!.quick_check, 'ok')
  copy.close()
  const reopened = new Saves(dir, 1, false, start + 180 * minute)
  assert.equal(reopened.trainer!.xp, xp)
  assert.equal(reopened.pantry().berries, 12)
  reopened.close()
})
test('local midnight and repeated daylight-saving hour do not duplicate XP or quest instances', (t) => {
  const at = new Date(2026, 9, 31, 23, 50).getTime(),
    f = fixture(t, at)
  f.study(160)
  assert.equal(f.xp(), 160)
  assert.equal(f.total('SELECT count(distinct local_date) FROM productive'), 2)
  assert.equal(f.total("SELECT count(*) FROM challenges WHERE period='daily'"), 6)
  f.reopen(at + 160 * minute)
  assert.equal(f.xp(), 160)
  assert.equal(f.total("SELECT count(*) FROM challenges WHERE period='daily'"), 6)
})
test('real progress rejects demo requests and demo dates can move in either direction without saving', (t) => {
  const f = fixture(t),
    app = new Study(f.s)
  const before = f.state()
  assert.throws(() => f.s.previewTrainer(start))
  const preview = (edit: import('../src/progression').TrainerCommand['edit'], demo = true) =>
    app.dispatch({ type: 'trainer', demo, edit }, start, [])
  preview({ op: 'simulate', action: 'complete' }, false)
  app.dispatch({ type: 'mode', value: 10 }, start, [])
  preview({ op: 'open' })
  preview({ op: 'simulate', action: 'complete' })
  assert.equal(Object.keys(app.snapshot([]).trainer!.unlocked).length, badges.length)
  preview({ op: 'simulate', action: 'date', date: '2024-01-14' })
  assert.equal(app.snapshot([]).trainer!.quests[3].date, '2024-01-08')
  preview({ op: 'simulate', action: 'new' })
  assert.equal(app.snapshot([]).trainer!.xp, 0)
  preview({ op: 'simulate', action: 'level' })
  assert.equal(rank(app.snapshot([]).trainer!.xp), 2)
  preview({ op: 'close' })
  app.dispatch({ type: 'mode', value: 0 }, start, [])
  assert.deepEqual(f.state(), before)
})
test('a late callback credits the actual end date, even after the next week begins', (t) => {
  const at = new Date(2026, 11, 20, 23, 53).getTime(),
    f = fixture(t, at)
  const point = {
    run: { id: 'sunday', startedAt: at },
    session: { ...initial(1), since: at, minutes: 5 },
    now: at + 10 * minute,
  }
  f.s.save(undefined, point)
  f.s.save(undefined, point)
  assert.equal(f.xp(), 5)
  assert.equal(f.total("SELECT count(*) FROM completed_study WHERE date='2026-12-20'"), 1)
  assert.equal(f.total("SELECT count(*) FROM trainer_focus WHERE date='2026-12-20'"), 1)
  assert.equal(f.state().date, '2026-12-21')
  assert(f.state().quests.every((q) => q.count === 0))
})
test('rest-day swaps always work, and weekly targets fit the remaining study days', () => {
  const limited = { ...ctx, subjects: 0, goals: [30, 30, 30, 30, 30, 0, 0] }
  const d = '2026-12-20',
    list = generate(d, false, limited)
  assert(generate(d, false, limited, list).length)
  for (const q of generate('2026-12-18', true, limited)) {
    if (q.metric === 'days') assert(q.target <= 1)
    if (q.group === 'time') assert(q.target <= 30)
  }
})
test('a focus phase is credited at its boundary and rests never add study XP', (t) => {
  const f = fixture(t),
    s = new Study(f.s)
  s.dispatch({ type: 'tab', value: 'routines' }, start, [])
  s.dispatch({ type: 'start' }, start, [])
  s.checkpoint(start + 20 * minute)
  assert.equal(f.total('SELECT count(*) FROM trainer_focus'), 1)
  assert.equal(f.total('SELECT count(*) FROM completed_study'), 0)
  s.checkpoint(start + 25 * minute)
  const xp = f.xp()
  s.checkpoint(start + 29 * minute)
  assert.equal(f.xp(), xp)
  assert.equal(f.total('SELECT count(*) FROM trainer_focus'), 1)
})
test('the whole roster can reach every collection, study partner and friendship trophy', (t) => {
  const f = fixture(t)
  let time = start
  for (const [i, d] of species.entries()) {
    if (d.unlock === 'egg') {
      f.s.manage({ type: 'incubate', id: d.id }, time)
      const egg = f.s.collection().egg!
      for (let left = egg.target; left > 0; left -= 180) {
        const n = Math.min(180, left)
        f.study(n, 'egg' + i + '-' + left, time)
        time += (n + 1) * minute
      }
      f.s.manage({ type: 'hatch', egg: egg.id }, time)
      f.s.manage({ type: 'welcome', egg: egg.id, value: '', equip: true }, time)
    }
    assert.equal(f.s.collection().equipped, d.id)
    for (let left = bonds[bonds.length - 1]; left > 0; left -= 150) {
      f.study(150, 'bond' + i + '-' + left, time)
      time += 151 * minute
    }
    for (const weekly of [true, false]) {
      const qs = generate(day(time), weekly, { ...ctx, friends: i + 1 })
      for (const q of qs) if (q.metric === 'partners') assert(q.target <= i + 1)
    }
  }
  f.reopen(time)
  for (const key of ['friends', 'closest', 'partners']) {
    assert.equal(f.state().metrics[key], species.length)
    const trophies = badges.filter((b) => b.metric === key)
    assert.equal(Math.max(...trophies.map((b) => b.target)), species.length)
    for (const trophy of trophies) assert(Object.hasOwn(f.state().unlocked, trophy.id), trophy.id)
  }
})
