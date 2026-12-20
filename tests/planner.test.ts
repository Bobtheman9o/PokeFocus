import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, mkdtempSync, copyFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Saves } from '../desktop/storage'
import { Study } from '../desktop/study'
import { type Command, initial, update } from '../src/session'
import { starter } from '../src/routines'
import { bubbleBox, label } from '../src/touch'
import {
  blankSubject,
  blankTask,
  focusDefaults,
  day,
  weekday,
  shift,
  month,
  monday,
  calendar,
  overdue,
  todayGroups,
  workload,
  goalProgress,
  type Task,
  type JournalEdit,
  type TaskFields,
} from '../src/planner'

process.env.TZ = 'Europe/Berlin'
const monitors = [{ id: 1, width: 1440, height: 840, name: 'Desk', dpi: 1 }]
const base = new Date(2026, 11, 17, 12).getTime(),
  today = day(base),
  minute = 60000
function directory() {
  const root = join('.local', 'tests')
  mkdirSync(root, { recursive: true })
  return mkdtempSync(join(root, 'plan-'))
}
function fixture(t: TestContext, dir = directory()) {
  let saves = new Saves(dir, 1),
    study = new Study(saves)
  const view = () => study.snapshot(monitors),
    p = () => view().planner!
  const send = (c: Command, now = base) => study.dispatch(c, now, monitors)
  const edit = (edit: JournalEdit, now = base) =>
    send({ type: 'plan', edit, demo: !!view().planningDemo }, now)
  const add = (changes: Partial<TaskFields> = {}) => {
    edit({ op: 'task', id: '', fields: { ...blankTask('Momentum', today), ...changes } })
    return p().tasks.at(-1)!
  }
  const start = (task?: Task, now = base, subject?: string) =>
    send(
      {
        type: 'focus',
        demo: !!view().planningDemo,
        value: focusDefaults(p(), study.library, view().collection.equipped, task, subject),
      },
      now,
    )
  const reopen = () => {
    saves.close()
    saves = new Saves(dir, 1)
    study = new Study(saves)
  }
  const sql = (q: string) => {
    const reader = new DatabaseSync(join(dir, 'study.sqlite'), { readOnly: true })
    try {
      return reader.prepare(q).all()
    } finally {
      reader.close()
    }
  }
  t.after(() => saves.close())
  return {
    send,
    view,
    p,
    edit,
    add,
    start,
    reopen,
    sql,
    dir,
    bank: (n: number) => study.checkpoint(n),
    settle: (n: number) => study.settle(n),
  }
}

test('quick entry, edit, duplicate, archive, reopen and delete never invent minutes or berries', (t) => {
  const { edit, p, view } = fixture(t)
  edit({ op: 'quick', scheduled: today, title: '  Revise  ' })
  const task = p().tasks[0]
  assert.equal(task.title, 'Revise')
  edit({
    op: 'task',
    id: task.id,
    fields: { ...task, title: 'Revise vectors', subtasks: [{ title: 'Draw', done: true }], estimate: 45 },
  })
  edit({ op: 'toggle', id: task.id })
  edit({ op: 'duplicate', id: task.id })
  assert.equal(p().tasks[0].completed, base)
  assert.equal(p().tasks[1].subtasks[0].done, false)
  assert.equal(p().tasks[1].status, 'To do')
  edit({ op: 'archive', id: task.id })
  assert.equal(p().tasks[0].status, 'Archived')
  edit({ op: 'archive', id: task.id })
  edit({ op: 'toggle', id: task.id })
  assert.equal(p().tasks[0].completed, null)
  edit({ op: 'delete', id: task.id })
  assert.equal(p().tasks.length, 1)
  assert.deepEqual(p().actual, {})
  assert.equal(view().garden.pantry.berries, 0)
})
test('optional IB list is editable and stable, with subject ordering and custom labels', (t) => {
  const { edit, p, reopen } = fixture(t)
  assert.deepEqual(p().subjects, [])
  edit({ op: 'template' })
  edit({ op: 'template' })
  assert.equal(p().subjects.length, 10)
  const s = p().subjects[1]
  edit({
    op: 'subject',
    id: s.id,
    fields: { ...s, name: 'Motion', level: 'IB', short: 'Phy', icon: 'Planet' },
  })
  edit({ op: 'move', kind: 'subject', id: s.id, date: today, offset: -1 })
  edit({ op: 'archiveSubject', id: s.id })
  reopen()
  assert.equal(p().subjects[0].name, 'Motion')
  assert.equal(p().subjects[0].archived, true)
  edit({ op: 'archiveSubject', id: s.id })
  assert.equal(p().subjects[0].archived, false)
})
test('Top 3 respects manual order across restarts, task ordering and explicit rescheduling preserve due dates', (t) => {
  const { edit, add, p, reopen } = fixture(t)
  const ids = ['a', 'b', 'c', 'd'].map((title) => add({ title, due: today }).id)
  for (const id of ids) edit({ op: 'pin', date: today, id })
  edit({ op: 'move', id: ids[1], date: today, kind: 'top', offset: -1 })
  edit({ op: 'move', id: ids[2], date: today, kind: 'task', offset: 1 })
  edit({ op: 'schedule', ids: [ids[0]], date: shift(today, 1) })
  reopen()
  assert.deepEqual(p().top[today], [ids[1], ids[0], ids[2]])
  assert.equal(p().tasks[0].due, today)
  assert.equal(p().tasks[0].scheduled, shift(today, 1))
  assert.equal(p().tasks[2].id, ids[3])
  assert.equal(p().top[shift(today, 1)], undefined)
})
test('local due times, carried work, rest days and remaining workload are independent', (t) => {
  const { add, p, edit, start, send } = fixture(t)
  const a = add({ due: today, time: '11:59', estimate: 165 })
  assert(!overdue(a, base - minute))
  assert(overdue(a, base))
  assert.equal(todayGroups(p(), base).late[0].id, a.id)
  assert.equal(workload(p(), today).over, 45)
  start(a)
  send({ type: 'end' }, base + minute * 15)
  assert.deepEqual(workload(p(), today), { goal: 120, done: 15 * minute, planned: 150 * minute, over: 45 })
  edit({ op: 'goals', values: [10, 90, 120, 0, 50, 45, 200] })
  assert.equal(workload(p(), today).goal, 0)
  assert.equal(workload(p(), shift(today, 1)).goal, 50)
})
test('calendar alignment across leap days, Sunday, month and year boundaries', () => {
  assert.equal(monday('2027-01-03'), '2026-12-28')
  assert.equal(month('2026-12-31', 1), '2027-01-01')
  assert.equal(shift('2024-02-28', 1), '2024-02-29')
  assert.equal(shift('2026-03-29', 1), '2026-03-30')
  assert.equal(shift('2026-10-25', -1), '2026-10-24')
  const grid = calendar('2027-01-13')
  assert.equal(grid.length, 42)
  assert.equal(grid[0], '2026-12-28')
  assert.equal(weekday(grid.at(-1)!), 6)
})
for (const repeat of ['Daily', 'Weekly', 'Weekdays', 'Custom'] as const) {
  test(repeat + ' occurrences remain distinct, completed and deleted exceptions survive expansion', (t) => {
    const { add, p, edit, reopen } = fixture(t)
    add({ repeat, days: [0, 3], due: shift(today, 2), subtasks: [{ title: 'Page 1', done: true }] })
    const [root, first, second] = p().tasks
    assert.equal(first.scheduled, shift(today, repeat === 'Weekly' ? 7 : repeat === 'Custom' ? 4 : 1))
    assert.equal(first.due, shift(first.scheduled, 2))
    assert.equal(first.subtasks[0].done, false)
    edit({ op: 'toggle', id: first.id })
    edit({ op: 'delete', id: second.id })
    edit({ op: 'task', id: root.id, fields: { ...root, title: 'Updated' } })
    edit({ op: 'through', date: shift(today, 100) })
    reopen()
    assert.equal(p().tasks.find((x) => x.id === first.id)?.status, 'Completed')
    assert.equal(
      p().tasks.some((x) => x.occurrence === second.occurrence),
      false,
    )
    assert.equal(new Set(p().tasks.map((x) => x.occurrence)).size, p().tasks.length)
    assert(p().tasks.every((x) => x.series === root.id))
    assert(
      p()
        .tasks.slice(2)
        .every((x) => x.title === 'Updated'),
    )
    if (repeat === 'Weekdays') assert(p().tasks.every((x) => weekday(x.scheduled) < 5))
  })
}
test('15 genuine minutes kept on early end, excluding pauses and repeated or late callbacks', (t) => {
  const { add, start, send, view, bank, p, sql } = fixture(t)
  const task = add({ estimate: 4 })
  const before = view()
  start(task)
  assert.equal(p().tasks[0].status, 'In progress')
  bank(base + minute)
  bank(base + minute)
  bank(base + 2500)
  send({ type: 'pause' }, base + minute * 5)
  bank(base + minute * 25)
  send({ type: 'start' }, base + minute * 30)
  send({ type: 'end' }, base + minute * 40)
  bank(base + minute * 80)
  assert.equal(p().actual[task.id], minute * 15)
  assert.equal(sql('SELECT count(*) n FROM productive')[0].n, 2)
  assert.deepEqual(view().collection, before.collection)
  assert.deepEqual(view().garden.pantry, before.garden.pantry)
  assert.equal(p().tasks[0].completed, null)
  assert.equal(sql('SELECT status FROM runs')[0].status, 'ended')
  assert.equal(p().reflections.length, 0)
})
test('restored task waits paused, excludes closed time, freezes context through rename, reassignment and archive', (t) => {
  const { edit, add, p, start, bank, reopen, view, send, sql } = fixture(t)
  edit({ op: 'subject', id: '', fields: { ...blankSubject(), name: 'Original' } })
  const sub = p().subjects[0],
    task = add({ subject: sub.id })
  start(task)
  edit({ op: 'subject', id: sub.id, fields: { ...sub, name: 'Renamed' } })
  edit({ op: 'task', id: task.id, fields: { ...task, subject: '', title: 'New' } })
  edit({ op: 'archive', id: task.id })
  bank(base + 4 * minute)
  reopen()
  assert(view().recovery)
  assert.equal(view().context?.name, 'Original')
  assert.equal(view().context?.title, 'Momentum')
  assert.equal(view().session.since, null)
  send({ type: 'recover' }, base + 60 * minute)
  bank(base + 81 * minute)
  bank(base + 90 * minute)
  assert.equal(p().actual[sub.id], 25 * minute)
  assert.equal(p().actual[task.id], 25 * minute)
  assert.equal(p().tasks[0].status, 'Archived')
  assert.equal(sql('SELECT count(*) n FROM harvests')[0].n, 1)
  assert.equal(view().garden.pantry.berries, 5)
  assert.equal(p().reflections[0].context.name, 'Original')
  assert.equal(p().reflections[0].berries, 5)
})
test('restarting a phase retains prior effort, counts the replay once, skips breaks and awards one routine', (t) => {
  const { add, view, p, bank, start, send, edit, sql, settle } = fixture(t)
  const task = add({ routine: starter.id })
  start(task)
  assert.equal(view().library.tab, 'timer')
  assert.equal(view().session.routine?.id, starter.id)
  bank(base + minute * 4)
  send({ type: 'reset' }, base + minute * 7)
  assert.equal(view().session.bank, 3 * minute)
  send({ type: 'start' }, base + minute * 10)
  bank(base + minute * 37)
  bank(base + minute * 38)
  assert.equal(p().actual[task.id], 29 * minute)
  assert.equal(view().garden.pantry.berries, 5)
  assert.equal(view().collection.friends[0].minutes, 25)
  assert.equal(sql("SELECT count(*) n FROM productive WHERE kind='Break'")[0].n, 0)
  assert.equal(sql('SELECT count(distinct attempt) n FROM productive')[0].n, 2)
  assert(settle(base + minute * 38))
  const reflection = p().reflections[0]
  assert.equal(reflection.ms, 29 * minute)
  edit(
    { op: 'reflect', result: 'Made progress', run: reflection.run, note: 'Next time review graphs' },
    base + minute * 38,
  )
  edit({ op: 'reflect', result: 'Finished the task', run: reflection.run, note: '' }, base + minute * 38)
  assert.equal(sql('SELECT note FROM reflections')[0].note, 'Next time review graphs')
  assert.equal(p().tasks[0].status, 'In progress')

  assert.equal(view().session.routine, null)
  assert.equal(view().context, undefined)
  start(p().tasks[0], base + minute * 39)
  bank(base + minute * 69)
  edit(
    { op: 'reflect', result: 'Finished the task', run: p().reflections[0].run, note: '' },
    base + minute * 70,
  )
  assert.equal(p().tasks[0].status, 'Completed')
  assert.equal(p().actual[task.id], 54 * minute)
  assert.equal(view().garden.pantry.berries, 10)
})
test('an ordinary timer, subject only and a task with a timer override remain independent', (t) => {
  const { edit, p, send, view, start, add } = fixture(t)
  edit({ op: 'template' })
  const sub = p().subjects[0]
  send({ type: 'start' })
  send({ type: 'reset' }, base + minute)
  start(undefined, base + 2 * minute, sub.id)
  send({ type: 'end' }, base + 4 * minute)
  assert.equal(p().actual[sub.id], minute * 2)
  send({ type: 'tab', value: 'routines' }, base + minute * 5)
  const task = add()
  const f = focusDefaults(p(), view().library, view().collection.equipped, task)
  assert.equal(f.routine, starter.id)
  send({ type: 'focus', demo: false, value: { ...f, routine: '', minutes: 10 } }, base + 6 * minute)
  send({ type: 'pause' }, base + 7 * minute)
  send({ type: 'start' }, base + 8 * minute)
  send({ type: 'end' }, base + 9 * minute)
  assert.equal(p().daily[today], minute * 5)
  assert.equal(p().actual[task.id], minute * 2)
  assert.equal(view().session.routine?.id, starter.id)
})
test('midnight splits a task at local midnight and records stable timestamps', (t) => {
  const { add, start, send, p, sql } = fixture(t)
  const midnight = new Date(2027, 0, 1).getTime()
  start(add(), midnight - 3 * minute)
  send({ type: 'end' }, midnight + 9 * minute)
  assert.deepEqual(p().daily, { '2026-12-31': 3 * minute, '2027-01-01': 9 * minute })
  assert.equal(sql('SELECT max(started_at) f FROM productive')[0].f, midnight)
})
for (const [month, n] of [
  [2, 29],
  [9, 25],
])
  test('actual elapsed time across Berlin clock change in month ' + (month + 1), (t) => {
    const { add, view, bank, p, sql, send } = fixture(t)
    const from = new Date(2026, month, n, 1, 55).getTime()
    const a = add()
    const f = focusDefaults(p(), view().library, view().collection.equipped, a)
    send({ type: 'focus', demo: false, value: { ...f, minutes: 120 } }, from)
    bank(from + 2 * minute)
    bank(from + 80 * minute)
    send({ type: 'end' }, from + 90 * minute)
    assert.equal(p().actual[a.id], 90 * minute)
    assert.equal(p().daily[day(from)], 90 * minute)
    assert.equal(sql('SELECT count(distinct offset_min) n FROM productive')[0].n, 2)
    const first = sql('SELECT ms FROM productive ORDER BY started_at')[0]
    assert.equal(first.ms, (month === 2 ? 5 : 65) * minute)
  })
for (const enabled of [false, true])
  test(
    'interaction lab and planner restore initial visibility ' + enabled + ' and discard preferences',
    (t) => {
      const { send, view, edit, start, p, bank, sql } = fixture(t)
      if (enabled) send({ type: 'visibility' })
      const original = view()
      let session = update({ ...initial(1), visible: enabled }, { type: 'mode', value: 10 }, base, monitors)
      session = update(session, { type: 'mode', value: 40 }, base, monitors)
      assert.equal(update(session, { type: 'mode', value: 0 }, base, monitors).visible, enabled)
      send({ type: 'mode', value: 10 })
      send({
        type: 'lab',
        value: { id: original.collection.equipped, edge: 0, freeze: true, scene: 'Focus' },
      })
      assert(view().lab)
      send({
        type: 'touch',
        value: { ...original.settings.touch, effects: !original.settings.touch.effects },
      })
      assert.notDeepEqual(view().settings, original.settings)
      send({ type: 'lab', value: null })
      send({ type: 'mode', value: 0 })
      assert.equal(view().session.visible, enabled)
      assert.deepEqual(view().settings, original.settings)
      send({ type: 'mode', value: 10 })
      send({ type: 'journal', demo: true, open: true })
      assert(view().planningDemo)
      const task = p().tasks[0]
      start(task)
      bank(base + 11000)
      assert.equal(p().reflections[0].ms, 10000)
      edit({ op: 'quick', scheduled: today, title: 'Test only' })
      send({ type: 'plan', demo: false, edit: { op: 'template' } })
      send({ type: 'journal', demo: true, open: false })
      send({ type: 'mode', value: 0 })
      assert.equal(view().session.visible, enabled)
      assert.deepEqual(p(), original.planner)
      assert.deepEqual(view().garden.pantry, original.garden.pantry)
      assert.equal(sql('SELECT count(*) n FROM runs')[0].n, 0)
      send({ type: 'start' })
      send({ type: 'end' }, base + minute)
      send({ type: 'mode', value: 10 }, base + minute)
      send({ type: 'mode', value: 0 }, base + minute)
      assert.equal(view().session.visible, false)
      send({ type: 'start' }, base + minute * 2)
      bank(base + 27 * minute)
      send({ type: 'mode', value: 10 }, base + 28 * minute)
      send({ type: 'mode', value: 0 }, base + 28 * minute)
      assert.equal(view().session.visible, false)
    },
  )
test('long linked title, privacy and every screen corner preserve a readable clock', (t) => {
  const { edit, p, add, start, view } = fixture(t)
  edit({ op: 'template' })
  const a = add({ title: 'A'.repeat(180), subject: p().subjects[1].id, routine: starter.id })
  start(a)
  const at = base + minute * 4
  const info = label(view(), at)
  assert.equal(info.subject, 'Physics SL')
  assert.equal(info.task, a.title)
  assert.equal(info.clock, '16:00')
  assert(info.lines.includes('Next: Review'))
  edit({ op: 'privacy', hide: true }, at)
  const hidden = label(view(), at)
  assert.equal(hidden.task, '')
  assert.equal(hidden.clock, info.clock)
  for (const edge of [0, 1, 2, 3])
    for (const x of [0, 592])
      for (const y of [0, 432]) {
        const box = bubbleBox({ x, y, width: 48, height: 48 }, edge, 640, 480, 214, 278)
        assert(box.x >= 6 && box.y >= 6 && box.x + box.width <= 634 && box.y + box.height <= 474)
      }
})
test('untrusted edits and invalid focus requests cannot inject ownership, history or demo data', (t) => {
  const { edit, p, send, view } = fixture(t)
  edit({ op: 'subject', id: '', fields: { ...blankSubject(), name: 'Test', colour: 'nope' } })
  edit({ op: 'task', id: '', fields: { ...blankTask('Task'), due: '2026-02-29' } })
  edit({ op: 'quick', scheduled: today, title: ' ' })
  edit({ op: 'goals', values: [-1] })
  send({ type: 'plan', demo: true, edit: { op: 'template' } })
  send({
    type: 'focus',
    demo: false,
    value: { task: 'invalid', subject: '', routine: '', minutes: 15, partner: 'unknown' },
  })
  assert.equal(view().active, false)
  assert.equal(p().subjects.length + p().tasks.length, 0)
  assert.equal(p().goals.length, 7)
})
test('v5 migration preserves legacy receipts and a paused run, restores verified backup with no invented intervals', (t) => {
  const dir = directory(),
    s = new Saves(dir, 1),
    legacy = new Study(s)
  legacy.dispatch({ type: 'minutes', value: 5 }, base, monitors)
  legacy.dispatch({ type: 'start' }, base, monitors)
  legacy.checkpoint(base + 5 * minute)
  legacy.dispatch({ type: 'start' }, base + 6 * minute, monitors)
  legacy.checkpoint(base + 8 * minute)
  const old = s.load(),
    book = s.collection(),
    pantry = s.pantry()
  s.close()
  const db = new DatabaseSync(join(dir, 'study.sqlite'))
  db.exec(
    'DROP TABLE reflections;DROP TABLE productive;DROP TABLE run_context;DROP TABLE tasks;DROP TABLE subjects;DROP TABLE planner;PRAGMA user_version=5',
  )
  db.close()
  const { p, view, sql, send, bank } = fixture(t, dir)
  assert.equal(sql('PRAGMA user_version')[0].user_version, 8)
  assert.equal(view().session.bank, 2 * minute)
  assert.deepEqual(view().collection, book)
  assert.equal(sql('SELECT count(*) n FROM runs')[0].n, 2)
  assert.deepEqual(p().daily, {})
  send({ type: 'recover' }, base + 10 * minute)
  bank(base + 13 * minute)
  assert.deepEqual(p().daily, { [today]: 3 * minute })
  const folder = join(dir, 'backups'),
    name = readdirSync(folder).find((x) => x.startsWith('migration-'))!
  const restored = directory(),
    path = join(restored, 'study.sqlite')
  copyFileSync(join(folder, name), path)
  const check = new DatabaseSync(path, { readOnly: true })
  assert.equal(check.prepare('PRAGMA quick_check').get()!.quick_check, 'ok')
  assert.equal(check.prepare('PRAGMA user_version').get()!.user_version, 5)
  check.close()
  const copy = new Saves(restored, 1)
  try {
    assert.deepEqual(copy.load(), old)
    assert.deepEqual(copy.collection(), book)
    assert.deepEqual(copy.pantry(), pantry)
    assert.deepEqual(copy.planner().daily, {})
  } finally {
    copy.close()
  }
})
test('a subject can send an owned companion with the preferred routine without changing equipment', (t) => {
  const { send, view, edit, bank, start, p, add, reopen } = fixture(t)
  send({ type: 'incubate', id: 'squirtle' }, base - 32 * minute)
  send({ type: 'minutes', value: 30 }, base - 31 * minute)
  send({ type: 'start' }, base - 31 * minute)
  bank(base - minute)
  const egg = view().collection.egg!.id
  send({ type: 'hatch', egg })
  send({ type: 'welcome', egg, value: 'Pip', equip: false })
  edit({
    op: 'subject',
    id: '',
    fields: { ...blankSubject(), name: 'Biology', routine: starter.id, partner: 'squirtle' },
  })
  const task = add({ subject: p().subjects[0].id })
  start(task)
  assert.equal(view().garden.partner, 'squirtle')
  assert.equal(view().session.routine?.id, starter.id)
  bank(base + minute)
  reopen()
  assert.equal(view().garden.partner, 'squirtle')
  send({ type: 'recover' }, base + minute * 5)
  bank(base + 34 * minute)
  assert.equal(view().collection.equipped, 'pikachu')
  assert.equal(view().garden.returning, 'squirtle')
  assert.equal(view().collection.friends.find((x) => x.id === 'squirtle')?.minutes, 25)
  assert.equal(p().actual[task.id], 25 * minute)
})
test('failed interval write rolls back time, task reflection and rewards before a successful retry', (t) => {
  const { dir, start, add, p, bank, view, sql } = fixture(t)
  const task = add()
  start(task)
  const db = new DatabaseSync(join(dir, 'study.sqlite'))
  try {
    db.exec("CREATE TRIGGER full_disk BEFORE INSERT ON productive BEGIN SELECT RAISE(ABORT,'Full'); END")
    assert.throws(() => bank(base + 25 * minute), /Full/)
    assert.equal(sql('SELECT elapsed_ms FROM runs')[0].elapsed_ms, 0)
    assert.equal(sql('SELECT count(*) n FROM reflections')[0].n, 0)
    assert.equal(view().garden.pantry.berries, 0)
    assert.equal(p().actual[task.id], undefined)
    db.exec('DROP TRIGGER full_disk')
  } finally {
    db.close()
  }
  bank(base + 26 * minute)
  assert.equal(p().actual[task.id], 25 * minute)
  assert.equal(view().garden.pantry.berries, 5)
  assert.equal(p().reflections.length, 1)
})
test('moving an individual weekly task keeps later study dates and deadlines intact', (t) => {
  const { add, p, edit } = fixture(t)
  add({ repeat: 'Weekly', due: shift(today, 3) })
  const [root, next] = p().tasks
  edit({ op: 'schedule', ids: [root.id], date: shift(today, 1) })
  assert.equal(p().tasks[0].due, root.due)
  assert.deepEqual(p().tasks[1], next)
})

test('restart rewinds a linked timer, keeps one session, and banks each attempt exactly once', (t) => {
  const { add, start, view, send, bank, p, reopen, sql, edit } = fixture(t)
  const task = add()
  send({ type: 'minutes', value: 1 })
  start(task)
  const run = view().runId!
  send({ type: 'restart', run, phase: 0 }, base + 31000)
  send({ type: 'restart', run, phase: 0 }, base + 31001)
  assert.equal(view().session.bank, 0)
  assert.equal(view().session.since, null)
  assert.equal(view().runId, run)
  reopen()
  assert(view().recovery)
  send({ type: 'recover' }, base + minute)
  bank(base + 2 * minute)
  bank(base + 3 * minute)
  const review = view().review!
  assert.equal(review.title, task.title)
  assert.equal(review.ms, 91000)
  assert.equal(review.restarted, true)
  assert.equal(review.studyXp, 1)
  assert.deepEqual(review.phases, ['Timer'])
  assert.equal(p().actual[task.id], 91000)
  assert.equal(sql('SELECT attempt FROM run_context')[0].attempt, 1)
  assert.equal(sql('SELECT * FROM runs').length, 1)
  const reflect = { op: 'reflect', run, result: 'Finished the task', note: '' } as const
  edit(reflect, base + 3 * minute)
  const total = view().trainer!.xp
  const notice = view().trainer!.notice!
  edit(reflect, base + 3 * minute)
  reopen()
  assert.equal(view().trainer!.xp, total)
  assert.equal(p().tasks[0].status, 'Completed')
  assert.equal(view().trainer!.notice!.id, notice.id)
  send({ type: 'trainer', demo: false, edit: { op: 'seen', id: notice.id } }, base + 4 * minute)
  reopen()
  assert.equal(view().trainer!.xp, total)
  assert.equal(view().trainer!.notice, undefined)
})

test('old confirmation cannot end another session or rewind the next phase', (t) => {
  const { send, view, bank } = fixture(t)
  send({ type: 'tab', value: 'routines' })
  send({ type: 'start' })
  const run = view().runId!
  send({ type: 'restart', run, phase: 0 }, base + 4 * minute)
  assert.equal(view().session.since, base)
  send({ type: 'end', run, phase: 1 }, base + 4 * minute)
  assert.equal(view().review!.ms, 4 * minute)
  assert.deepEqual(view().review!.phases, ['Preparation'])
  send({ type: 'start' }, base + 5 * minute)
  send({ type: 'end', run, phase: 0 }, base + 5 * minute)
  assert(view().active)
  bank(base + 35 * minute)
  assert.equal(view().review!.studyXp, 25)
  assert.equal(view().review!.berries, 5)
  assert.equal(view().review!.phases.length, 4)
})

test('short efforts do not light a full goal block, including on rest days', () => {
  assert.deepEqual(goalProgress(5299, 180), { blocks: 0, percent: 0 })
  assert.equal(goalProgress(65000, 180).blocks, 0)
  assert.equal(goalProgress(450000, 180).blocks, 1)
  assert.deepEqual(goalProgress(99999999, 180), { blocks: 24, percent: 100 })
  assert.deepEqual(goalProgress(60000, 0), { blocks: 0, percent: 0 })
})
