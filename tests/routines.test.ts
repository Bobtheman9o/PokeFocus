import test from 'node:test'
import { strict as assert } from 'node:assert'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { initial, read, update, type Command, type Session } from '../src/session'
import { starter, validRoutine } from '../src/routines'
import { locate } from '../src/route'
import { Study } from '../desktop/study'
import { firstLibrary, Saves } from '../desktop/storage'

const display = { id: 1, name: 'Study', width: 1920, height: 1080, dpi: 1 }
const screens = [display, { ...display, id: 2 }]
const change = (s: Session, c: Command, now = 0) => update(s, c, now, screens)
const plan = { ...initial(1), routine: starter }
const current = change(plan, { type: 'start' })
const folder = () => {
  const home = join(process.cwd(), '.local', 'tests')
  mkdirSync(home, { recursive: true })
  return mkdtempSync(join(home, 'save-'))
}
function rows(dir: string, table: 'runs' | 'phases') {
  const db = new DatabaseSync(join(dir, 'study.sqlite'), { readOnly: true })
  try {
    return db.prepare('SELECT * FROM ' + table + ' ORDER BY rowid').all()
  } finally {
    db.close()
  }
}

test('study session has exact boundaries, one exit and a single final celebration', () => {
  for (const [index, minutes] of [3, 20, 25, 30].entries()) {
    const at = minutes * 60000
    const before = read(current, at - 1)
    assert.equal(before.phaseIndex, index)
    assert.equal(before.remaining, 1)
    for (const time of [at, at + 1]) {
      const t = read(current, time)
      assert.equal(t.totalDuration, 1800000)
      assert.equal(t.phaseIndex, Math.min(index + 1, 3))
      assert.equal(t.complete, index === 3)
      assert.equal(t.elapsed, index === 3 ? 300000 + time - at : time - at)
      assert(!t.leaving && !t.returned)
      const f = locate(current, display, time)
      assert.equal(f.x, 0)
      assert.equal(f.y, 984)
      if (index < 3) assert.notEqual(f.pose, 'Celebrating')
    }
  }
  assert(read(current, 639).leaving)
  assert(!read(current, 640).leaving)
  assert.equal(locate(current, display, 1800400).pose, 'Celebrating')
  assert(read(current, 1802100).returned)
  const alreadyOut = change({ ...plan, visible: true }, { type: 'start' })
  assert(!read(alreadyOut, 0).leaving)
})

test('delayed updates, pause across deadlines, reset phase and end', () => {
  const paused = change(current, { type: 'pause' }, 1200123)
  assert.equal(paused.bank, 1200123)
  assert.equal(read(paused, 9e6).elapsed, 123)
  const resume = change(paused, { type: 'start' }, 9e6)
  assert.equal(read(resume, 9e6 + 700).elapsed, 823)
  const reset = change(resume, { type: 'reset' }, 9e6 + 700)
  const t = read(reset, 10e6)
  assert.equal(t.phaseIndex, 2)
  assert.equal(t.totalRemaining, 600)
  assert(!t.running && !t.leaving && !t.elapsed)
  const end = change(reset, { type: 'end' }, 10e6)
  assert(!end.bank && !end.visible)
  assert.equal(read(end, 10e6).phaseIndex, 0)
})

test('single-phase routines and four 10-second test laps use the same timeline', () => {
  const one = change({ ...plan, routine: { ...starter, phases: [starter.phases[0]] } }, { type: 'start' })
  assert(!read(one, 179999).complete)
  assert(read(one, 180000).complete)
  const test = change(change(plan, { type: 'mode', value: 40 }), { type: 'start' })
  for (let i = 0; i < 4; i++) {
    const t = read(test, 10000 * i)
    assert.equal(t.phaseIndex, i)
    assert.equal(t.remaining, 10)
    assert.equal(t.leaving, i === 0)
  }
  assert(read(test, 40000).complete)
  const preview = change(test, { type: 'seek', value: 0.875 }, 100)
  assert.equal(read(preview, 50000).phaseIndex, 3)
  assert.equal(read(preview, 50000).remaining, 5)
})

test('routine validation, editing and deletion preserve order and never reseed', () => {
  const dir = folder(),
    store = new Saves(dir, 1),
    app = new Study(store)
  assert.equal(app.library.tab, 'timer')
  const copy = {
    ...starter,
    id: 'custom',
    name: 'Custom',
    phases: [starter.phases[1], starter.phases[1], starter.phases[0]],
  }
  assert(validRoutine(copy))
  for (const bad of [
    { ...copy, name: '  ' },
    { ...copy, phases: [] },
    ...[-1, 0, 1.5, 181, Infinity].map((minutes) => ({
      ...copy,
      phases: [{ ...copy.phases[0], minutes }],
    })),
  ]) {
    app.dispatch({ type: 'saveRoutine', value: bad }, 0, screens)
    assert.equal(app.library.routines.length, 1)
  }
  app.dispatch({ type: 'saveRoutine', value: copy }, 1, screens)
  app.dispatch({ type: 'saveRoutine', value: { ...copy, name: 'Edited' } }, 2, screens)
  assert.deepEqual(
    store.load().library.routines.map((r) => r.name),
    ['Study Session', 'Edited'],
  )
  for (const value of [copy.id, starter.id]) app.dispatch({ type: 'deleteRoutine', value }, 3, screens)
  app.dispatch({ type: 'start' }, 4, screens)
  assert(!app.session.since)
  store.close()
  const reopened = new Saves(dir, 1)
  assert.deepEqual(reopened.load().library.routines, [])
  reopened.close()
})

test('delayed checkpoint and relaunch recover the frozen plan, clock and stable ID only once', () => {
  const dir = folder(),
    store = new Saves(dir, 1),
    app = new Study(store)
  app.dispatch({ type: 'tab', value: 'routines' }, 0, screens)
  app.dispatch({ type: 'start' }, 10, screens)
  app.dispatch({ type: 'start' }, 12, screens)
  app.dispatch({ type: 'saveRoutine', value: { ...starter, phases: [starter.phases[0]] } }, 13, screens)
  assert.deepEqual(app.session.routine, starter)
  assert.notEqual(app.session.routine, app.library.routines[0])
  app.checkpoint(1200011)
  assert.equal(rows(dir, 'phases').length, 2)
  app.dispatch({ type: 'reset' }, 1200100, screens)
  app.dispatch({ type: 'start' }, 1300000, screens)
  app.checkpoint(1304567)
  const run = store.load().pending!.run
  store.close()
  const next = new Saves(dir, 2),
    restored = new Study(next)
  assert(restored.recovery)
  restored.dispatch({ type: 'mode', value: 40 }, 7e6, screens)
  assert.equal(restored.session.mode, 0)
  assert.equal(read(restored.session, 8e6).elapsed, 4567)
  assert(!restored.session.visible && restored.session.since === null)
  restored.dispatch({ type: 'recover' }, 9e6, screens)
  assert.equal(read(restored.session, 9e6 + 2).elapsed, 4569)
  restored.checkpoint(10e6)
  restored.checkpoint(11e6)
  next.save(undefined, { run, session: restored.session, now: 12e6 })
  assert(!next.load().pending)
  assert.deepEqual(
    rows(dir, 'runs').map((r) => [r.id, r.status]),
    [[run.id, 'completed']],
  )
  assert.deepEqual(
    rows(dir, 'phases').map((r) => r.status),
    Array(4).fill('completed'),
  )
  next.close()
})

test('real timer, discard and end cannot turn into completions', () => {
  const dir = folder(),
    store = new Saves(dir, 1)
  const app = new Study(store)
  app.dispatch({ type: 'start' }, 1, screens)
  app.dispatch({ type: 'pause' }, 1002, screens)
  const second = new Study(store)
  second.dispatch({ type: 'discard' }, 9e6, screens)
  second.dispatch({ type: 'discard' }, 9e6, screens)
  second.dispatch({ type: 'start' }, 9e6, screens)
  second.dispatch({ type: 'end' }, 9e6 + 21, screens)
  second.dispatch({ type: 'start' }, 10e6, screens)
  second.checkpoint(12e6)
  assert.deepEqual(
    rows(dir, 'runs').map((r) => r.status),
    ['ended', 'ended', 'completed'],
  )
  assert.deepEqual(
    rows(dir, 'phases').map((p) => p.elapsed_ms),
    [1001, 21, 1500000],
  )
  store.close()
})

test('preferences, fallback and test-mode changes stay separate', () => {
  const dir = folder(),
    store = new Saves(dir, 1),
    app = new Study(store)
  const command = (c: Command) => app.dispatch(c, 10, screens)
  command({ type: 'style', value: 'Energetic' })
  command({ type: 'size', value: 3 })
  command({ type: 'minutes', value: 38 })
  command({ type: 'monitor', value: 2 })
  command({ type: 'tab', value: 'routines' })
  const saved = structuredClone(app.library)
  app.display([display], 1)
  assert.equal(app.session.monitor, 1)
  assert.equal(app.library.monitor, 2)
  app.display(screens, 1)
  assert.equal(app.session.monitor, 2)
  for (const value of [10, 30, 40, 60]) {
    command({ type: 'mode', value })
    command({ type: 'size', value: 4 })
    command({ type: 'style', value: 'Continuous' })
    command({ type: 'monitor', value: 1 })
    command({ type: 'start' })
    command({ type: 'seek', value: 0.5 })
    command({ type: 'preview', value: 'Walking' })
    command({ type: 'deleteRoutine', value: starter.id })
    command({ type: 'start' })
    app.checkpoint(1e6)
    app.dispatch({ type: 'mode', value: 0 }, 1e6, screens)
    assert.equal(app.session.size, 3)
    assert.equal(app.session.routine?.id, starter.id)
  }
  assert.deepEqual(store.load().library, saved)
  assert(!rows(dir, 'runs').length)
  store.close()
  const reopened = new Saves(dir, 1)
  assert.deepEqual(reopened.load().library, saved)
  reopened.close()
})

test('migrates a v1 file with a pre-migration backup, restores an interrupted run to a separate directory', () => {
  const dir = folder(),
    l = firstLibrary(1)
  l.minutes = 49
  const file = join(dir, 'study.sqlite')
  const old = new DatabaseSync(file)
  old.exec('CREATE TABLE library (id INTEGER PRIMARY KEY, data TEXT NOT NULL);PRAGMA user_version=1')
  old.prepare('INSERT INTO library VALUES (1,?)').run(JSON.stringify(l))
  old.close()
  const store = new Saves(dir, 1)
  assert.equal(store.load().library.minutes, 49)
  const migration = readdirSync(join(dir, 'backups')).find((f) => f.startsWith('migration-'))!
  const before = new DatabaseSync(join(dir, 'backups', migration), { readOnly: true })
  assert.equal(before.prepare('PRAGMA user_version').get()!.user_version, 1)
  before.close()
  const app = new Study(store)
  app.dispatch({ type: 'start' }, 0, screens)
  app.checkpoint(12345)
  const copy = folder()
  copyFileSync(store.backup(), join(copy, 'study.sqlite'))
  app.dispatch({ type: 'end' }, 99999, screens)
  store.close()
  const restored = new Saves(copy, 2)
  assert.equal(restored.load().pending?.session.bank, 12345)
  assert.deepEqual(restored.load().library, l)
  restored.close()
})

test('a failed transaction leaves both the previous preferences and active session intact', () => {
  const dir = folder(),
    store = new Saves(dir, 1),
    app = new Study(store)
  app.dispatch({ type: 'start' }, 0, screens)
  const previous = store.load()
  const db = new DatabaseSync(join(dir, 'study.sqlite'))
  db.exec("CREATE TRIGGER reject_update BEFORE UPDATE ON runs BEGIN SELECT RAISE(ABORT,'disk error'); END")
  assert.throws(() => app.dispatch({ type: 'size', value: 4 }, 100, screens), /disk error/)
  assert.deepEqual(store.load(), previous)
  assert.equal(app.session.size, 2)
  db.close()
  store.close()
})

test('normal timer reset permits a fresh duration and final zero is recorded even before a callback', () => {
  const dir = folder(),
    store = new Saves(dir, 1),
    app = new Study(store)
  app.dispatch({ type: 'start' }, 10, screens)
  app.dispatch({ type: 'reset' }, 4000, screens)
  app.dispatch({ type: 'minutes', value: 1 }, 4001, screens)
  app.dispatch({ type: 'start' }, 5000, screens)
  app.dispatch({ type: 'reset' }, 65000, screens)
  app.checkpoint(70000)
  assert.deepEqual(
    rows(dir, 'runs').map((r) => [r.status, r.elapsed_ms]),
    [
      ['ended', 3990],
      ['completed', 60000],
    ],
  )
  assert.equal(rows(dir, 'phases').length, 2)
  assert(!store.load().pending)
  store.close()
})

test('reset preserves each earlier completed lap even if no earlier checkpoint ran', () => {
  const dir = folder(),
    store = new Saves(dir, 1),
    app = new Study(store)
  app.dispatch({ type: 'tab', value: 'routines' }, 0, screens)
  app.dispatch({ type: 'start' }, 0, screens)
  app.dispatch({ type: 'reset' }, 1500123, screens)
  app.dispatch({ type: 'reset' }, 1500124, screens)
  assert.equal(store.load().pending?.session.bank, 1500000)
  app.dispatch({ type: 'start' }, 2e6, screens)
  app.dispatch({ type: 'end' }, 2e6 + 7000, screens)
  assert.deepEqual(
    rows(dir, 'phases').map((r) => [r.status, r.elapsed_ms]),
    [
      ['completed', 180000],
      ['completed', 1020000],
      ['completed', 300000],
      ['ended', 7000],
    ],
  )
  assert.equal(rows(dir, 'runs')[0].status, 'ended')
  store.close()
})
