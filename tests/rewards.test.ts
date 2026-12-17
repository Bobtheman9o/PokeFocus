import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { Saves } from '../desktop/storage'
import { Study } from '../desktop/study'
import {
  emptyPantry,
  growth,
  harvest,
  mealEnd,
  stage,
  tripAge,
  desktopMs,
  deliveryMs,
} from '../src/rewards'
import { initial, read, type Command } from '../src/session'
import { starter, type Routine } from '../src/routines'
import { pickupFrame } from '../src/harvestArt'
import { carrying } from '../src/pikaCarry'
import { frame } from '../tools/raster'

const folder = () => {
  const root = join('.local', 'tests')
  mkdirSync(root, { recursive: true })
  return mkdtempSync(join(root, 'garden-'))
}
const minute = 60000
function setup(dir = folder()) {
  const saves = new Saves(dir, 1)
  const app = new Study(saves)
  const send = (c: Command, now = 0) => app.dispatch(c, now, [])
  const earn = (minutes: number, start = 0) => {
    send({ type: 'minutes', value: minutes }, start)
    send({ type: 'start' }, start)
    app.checkpoint(start + minute * minutes)
    return start + minute * minutes + deliveryMs
  }
  const feed = (count: number, time: number, revision = saves.pantry().revision) =>
    send({ type: 'feed', count, revision, demo: false }, time)
  return { dir, app, saves, send, earn, feed }
}
const query = (dir: string) => new DatabaseSync(join(dir, 'study.sqlite'))
test('whole timers and frozen plans count eligible types only', () => {
  const s = initial(1)
  for (const routine of [null, starter])
    assert.deepEqual(harvest({ ...s, routine }, 0), { eligible: 25, amount: 5, minutes: 0 })
  assert.deepEqual(harvest({ ...s, minutes: 17 }, 0), { eligible: 17, amount: 3, minutes: 2 })
  assert.equal(harvest({ ...s, mode: 40, routine: starter }, 3).amount, 0)
  const r: Routine = {
    ...starter,
    phases: [
      { kind: 'Review', minutes: 1, name: 'Rest' },
      { kind: 'Break', minutes: 12, name: 'Focus' },
      { kind: 'Preparation', minutes: 3, name: 'Make tea' },
      { kind: 'Review', minutes: 5, name: 'Break' },
      { kind: 'Focus', minutes: 1, name: 'Part 1' },
    ],
  }
  const { app, send, saves } = setup()
  send({ type: 'saveRoutine', value: r })
  send({ type: 'start' })
  r.phases[0].minutes = 180
  app.checkpoint(21 * minute)
  assert.deepEqual(saves.pantry(), emptyPantry())
  app.checkpoint(42 * minute)
  assert.equal(saves.pantry().berries, 2)
  const before = saves.pantry()
  send({ type: 'saveRoutine', value: { ...r, phases: [r.phases[1]] } }, 43 * minute)
  send({ type: 'start' }, 43 * minute)
  app.checkpoint(55 * minute)
  assert.deepEqual(saves.pantry(), before)
  saves.close()
})
test('3 + 2 minutes across restart, duplicate callbacks, replay, stale and current acknowledgements', () => {
  const a = setup()
  a.earn(3)
  assert.equal(a.saves.pantry().minutes, 3)
  assert.equal(a.app.garden.real.trip, null)
  a.saves.close()
  const b = setup(a.dir)
  b.send({ type: 'minutes', value: 2 })
  b.send({ type: 'start' })
  const { run } = b.saves.load().pending!
  const point = { run, session: b.app.session, now: 2 * minute }
  b.app.checkpoint(point.now)
  b.app.checkpoint(point.now + 100)
  assert.equal(b.saves.save(undefined, point), 0)
  assert.deepEqual(b.saves.pantry(), { ...emptyPantry(), berries: 1, pending: 1, revision: 2 })
  b.saves.close()
  const c = setup(a.dir)
  c.app.replay(0)
  assert.equal(tripAge(c.app.garden.real.trip, 0), desktopMs)
  c.send({ type: 'seen', revision: 2 }, 1)
  c.send({ type: 'seen', revision: 1 }, 5000)
  assert.equal(c.saves.pantry().pending, 1)
  c.send({ type: 'seen', revision: 2 }, 5500)
  assert.deepEqual(c.saves.pantry(), { ...emptyPantry(), berries: 1, revision: 2 })
  c.saves.close()
})
test('reset and pause time, missed boundaries and aborted attempts cannot inflate earnings', () => {
  const { app, saves, send, dir } = setup()
  send({ type: 'start' })
  send({ type: 'reset' }, 20 * minute)
  send({ type: 'start' }, 21 * minute)
  send({ type: 'end' }, 40 * minute)
  send({ type: 'tab', value: 'routines' }, 41 * minute)
  send({ type: 'start' }, 41 * minute)
  send({ type: 'pause' }, 60 * minute)
  send({ type: 'reset' }, 160 * minute)
  send({ type: 'start' }, 161 * minute)
  app.checkpoint(187 * minute)
  assert.deepEqual(saves.pantry(), emptyPantry())
  app.checkpoint(200 * minute)
  assert.equal(saves.pantry().berries, 5)
  send({ type: 'start' }, 201 * minute)
  app.checkpoint(225 * minute)
  saves.close()
  const b = setup(dir)
  b.send({ type: 'discard' }, 300 * minute)
  assert.equal(b.saves.pantry().berries, 5)
  b.saves.close()
})
test('migrates and restores a v2 library, history and paused custom routine exactly once', () => {
  const a = setup()
  a.earn(25)
  const routine = { ...starter, name: 'Custom plan', id: 'custom' }
  a.send({ type: 'style', value: 'Continuous' }, 26 * minute)
  a.send({ type: 'saveRoutine', value: routine }, 26 * minute)
  a.send({ type: 'start' }, 26 * minute)
  a.send({ type: 'pause' }, 31 * minute)
  const old = a.saves.load()
  a.saves.close()
  const db = query(a.dir)
  db.exec(
    'DROP TABLE environment;DROP TABLE run_partners;DROP TABLE eggs;DROP TABLE equipment;DROP TABLE friends;DROP TABLE harvests;DROP TABLE garden;PRAGMA user_version=2',
  )
  const history = db.prepare("SELECT * FROM runs WHERE status='completed'").get()!
  db.close()
  const upgraded = setup(a.dir)
  assert.equal(upgraded.saves.productiveMinutes(), 25)
  assert.deepEqual(upgraded.saves.load(), old)
  assert.deepEqual(upgraded.saves.pantry(), emptyPantry())
  upgraded.saves.close()
  const backups = join(a.dir, 'backups')
  const file = join(
    backups,
    readdirSync(backups).find((n) => n.startsWith('migration-'))!,
  )
  const copy = folder()
  copyFileSync(file, join(copy, 'study.sqlite'))
  const db2 = query(copy)
  assert.equal(db2.prepare('PRAGMA integrity_check').get()!.integrity_check, 'ok')
  assert.equal(db2.prepare('PRAGMA user_version').get()!.user_version, 2)
  assert.deepEqual(db2.prepare("SELECT * FROM runs WHERE status='completed'").get(), history)
  db2.close()
  const b = setup(copy)
  assert(b.app.recovery)
  assert.deepEqual(b.saves.load(), old)
  assert.deepEqual(b.saves.pantry(), emptyPantry())
  b.send({ type: 'recover' }, 100 * minute)
  b.app.checkpoint(125 * minute)
  b.app.checkpoint(150 * minute)
  assert.equal(b.saves.pantry().berries, 5)
  b.saves.close()
  const c = setup(copy)
  assert(!c.app.recovery)
  assert.equal(c.saves.pantry().berries, 5)
  c.saves.close()
})
test('atomic feed blocks insufficient, duplicate, malformed and stale input, survives a quit mid-bite', () => {
  const { dir, saves, feed, earn, send } = setup()
  feed(1, 0)
  assert.deepEqual(saves.pantry(), emptyPantry())
  const end = earn(17)
  feed(1, end - 1)
  for (const n of [0, -1, 2, 1.2, NaN, 4, 5]) feed(n, end)
  send({ type: 'feed', count: 1, demo: true, revision: 1 }, end)
  assert.equal(saves.pantry().berries, 3)
  feed(1, end)
  feed(1, end)
  feed(1, end + 9000, 1)
  assert.equal(saves.pantry().berries, 2)
  feed(2, end + 9010)
  saves.close()
  const b = setup(dir)
  assert.deepEqual(b.saves.pantry(), { ...emptyPantry(), minutes: 2, eaten: 3, revision: 3 })
  assert.equal(b.app.garden.real.meal, null)
  b.saves.close()
})
test('permanent sizes, including feeding after the last stage, conserve all granted berries', () => {
  const { saves, feed, earn, dir } = setup()
  let now = 0
  for (let i = 0; i < 11; i++) now = earn(180, now)
  for (let n = 0; n < 365; n += 5) {
    assert.equal(stage(saves.pantry().eaten), growth.filter((v) => v <= n).length - 1)
    feed(5, now)
    now += 5000
    const { berries, eaten } = saves.pantry()
    assert.equal(eaten, n + 5)
    assert.equal(berries + eaten, 396)
  }
  const db = query(dir)
  assert.equal(db.prepare('SELECT sum(amount) total FROM harvests').get()!.total, 396)
  db.close()
  saves.close()
  const b = setup(dir)
  assert.equal(stage(b.saves.pantry().eaten), 4)
  assert.equal(b.saves.pantry().eaten, 365)
  b.saves.close()
})
test('failed reward and feeding transactions leave the previous state intact for retry', () => {
  const { app, send, dir, saves, feed } = setup()
  send({ type: 'start' })
  const db = query(dir)
  db.exec("CREATE TRIGGER fail BEFORE UPDATE ON garden BEGIN SELECT RAISE(ABORT,'Full'); END")
  assert.throws(() => app.checkpoint(25 * minute), /Full/)
  assert(saves.load().pending)
  assert.deepEqual(saves.pantry(), emptyPantry())
  assert.equal(db.prepare('SELECT count(*) n FROM harvests').get()!.n, 0)
  db.exec('DROP TRIGGER fail')
  app.checkpoint(25 * minute)
  db.exec("CREATE TRIGGER fail AFTER UPDATE ON garden BEGIN SELECT RAISE(ABORT,'Full'); END")
  const before = saves.pantry()
  assert.throws(() => feed(5, 26 * minute), /Full/)
  assert.deepEqual(saves.pantry(), before)
  assert.equal(app.garden.real.meal, null)
  db.exec('DROP TRIGGER fail')
  feed(5, 26 * minute)
  assert.equal(saves.pantry().eaten, 5)
  db.close()
  saves.close()
})

test('a hidden finish during a bite credits immediately, queues visuals and permits a new lap', () => {
  const { app, saves, earn, feed, send } = setup()
  const now = earn(25)
  send({ type: 'start' }, now)
  send({ type: 'visibility' }, now + 2000)
  const end = now + 25 * minute
  feed(5, end - 500)
  app.checkpoint(end)
  const g = app.garden.real
  assert.equal(g.trip!.start, mealEnd(g.meal))
  assert(g.trip!.start > end)
  assert.deepEqual(g.pantry, { berries: 5, eaten: 5, revision: 3, pending: 5, minutes: 0 })
  assert(!app.session.visible)
  send({ type: 'start' }, end + 1)
  assert.equal(g.trip, null)
  assert.equal(app.session.since, end + 1)
  assert(read(app.session, end + 1).running)
  assert.equal(saves.pantry().pending, 5)
  saves.close()
})
test('practice laps, scrubbing, stage jumps, slow playback and demo feeding cannot change real saves', () => {
  const { app, saves, earn, send, dir } = setup()
  const now = earn(25)
  const db = query(dir)
  const stored = () =>
    ['library', 'runs', 'phases', 'harvests', 'garden'].map((t) => db.prepare('SELECT * FROM ' + t).all())
  const before = stored()
  for (const value of [10, 30, 40, 60]) {
    send({ type: 'mode', value }, now)
    send({ type: 'seek', value: 1 }, now)
    send({ type: 'start' }, now)
    app.checkpoint(now + minute)
    send({ type: 'end' }, now + minute)
  }
  send({ type: 'demo', action: 'open' })
  send({ type: 'demo', action: 'stage', index: 4 })
  send({ type: 'demo', action: 'speed' })
  send({ type: 'demo', action: 'deliver' })
  assert.equal(app.garden.lab.pantry.eaten, 360)
  assert.equal(app.garden.lab.trip!.rate, 0.5)
  send({ type: 'feed', count: 5, demo: true, revision: app.garden.lab.pantry.revision }, 12000)
  assert.equal(app.garden.lab.pantry.eaten, 365)
  send({ type: 'demo', action: 'reset' }, 17000)
  send({ type: 'demo', action: 'back' }, 18000)
  send({ type: 'mode', value: 0 }, 19000)
  send({ type: 'demo', action: 'grow' }, 20000)
  assert.deepEqual(stored(), before)
  db.close()
  saves.close()
})
test('pickup pixels fit the native tile on every frame until the deliberate exit', () => {
  for (let ms = 0; ms < 2200; ms += 10) {
    const g = {
      fillStyle: '',
      fillRect(x: number, y: number, w: number, h: number) {
        assert(
          x >= 0 && y >= 0 && x + w <= 64 && y + h <= 48,
          'at ' + ms + ' ms, rectangle ' + [x, y, w, h],
        )
      },
    }
    pickupFrame(g, ms, 5, 0)
  }
})

test('both paws curl over the basket below Pikachu’s cheeks throughout the lift and walk', () => {
  for (const walking of [false, true]) {
    for (let key = walking ? 0 : 3; key < (walking ? 8 : 9); key++) {
      const { g, image } = frame(64, 48)
      carrying(g, 31, 47, key, walking, 1, 1)
      const at = (x: number, y: number) => image.data.readUInt32BE(4 * (y * 64 + x)) >>> 8
      // The centre of the wicker arch is visible above a single blue berry.
      const handle = Array.from({ length: 48 }, (_, y) => y).find((y) => at(14, y) === 0xe69347)
      assert(handle)
      const cheeks = []
      for (let x = 0; x < 64; x++) {
        for (let y = 0; y < handle; y++) if (at(x, y) === 0xed3931) cheeks.push(x)
      }
      assert(cheeks.length)
      for (const side of [-1, 1]) {
        const grip = 14 + 6 * side
        assert(grip > Math.min(...cheeks) && grip < Math.max(...cheeks))
        assert.equal(at(grip, handle + 1), 0xffdf32)
      }
    }
  }
})
