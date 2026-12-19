import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Saves } from '../desktop/storage'
import { Study } from '../desktop/study'
import { initial, read, type Command } from '../src/session'
import {
  bonds,
  level,
  friend,
  percent,
  rarities,
  incubation,
  starterChoices,
  starterId,
} from '../src/collection'
import { companions, renderSprite, frameKey, sheetFrames } from '../src/companions'
import { pickupFrame } from '../src/harvestArt'
import { starter } from '../src/routines'

const pick = 'squirtle'
const min = 60000
function folder() {
  mkdirSync('.local/tests', { recursive: true })
  return mkdtempSync('.local/tests/collection-')
}
const database = (dir: string) => new DatabaseSync(join(dir, 'study.sqlite'))
function open(dir = folder(), choose = true) {
  const saves = new Saves(dir, 1)
  const app = new Study(saves)
  const send = (c: Command, now = 0) => app.dispatch(c, now, [])
  const book = () => app.snapshot([]).collection
  if (choose && book().friends.length === 1 && !book().egg) send({ type: 'incubate', id: pick })
  const finish = (n: number, time = 0) => {
    send({ type: 'minutes', value: n }, time)
    send({ type: 'start' }, time)
    app.checkpoint(time + n * min)
    return time + n * min + 6000
  }
  const unlock = () => {
    const now = finish(30)
    const egg = book().egg!.id
    send({ type: 'hatch', egg }, now)
    send({ type: 'welcome', egg, value: 'Pip', equip: true }, now)
    return now
  }
  return { dir, saves, app, send, book, finish, unlock }
}
test('first egg, partial minutes, interrupted progress and rejected early hatch', () => {
  const a = open()
  assert.equal(a.book().equipped, starterId)
  assert.deepEqual(a.book().egg, { id: 1, species: pick, rarity: 'Common', target: 30, minutes: 0 })
  a.send({ type: 'equip', id: pick })
  a.send({ type: 'hatch', egg: 1 })
  assert.equal(a.book().equipped, starterId)
  assert.equal(a.book().friends.length, 1)
  a.finish(3)
  assert.equal(a.saves.pantry().minutes, 3)
  assert.equal(a.book().egg!.minutes, 3)
  a.saves.close()
  const b = open(a.dir)
  b.finish(17)
  assert.equal(b.book().egg!.minutes, 20)
  assert.equal(percent(b.book().egg!), 66)
  assert.equal(b.book().friends[0].minutes, 20)
  assert.equal(b.book().friends[0].sessions, 2)
  assert.equal(b.saves.pantry().berries, 4)
  b.saves.close()
})
test('overdue callbacks, resets, breaks, pauses and duplicate saves use one frozen plan', () => {
  const { app, send, book, saves } = open()
  send({ type: 'tab', value: 'routines' })
  send({ type: 'start' })
  const { run } = saves.load().pending!
  send({ type: 'pause' }, 9 * min)
  send({ type: 'reset' }, 12 * min)
  send({ type: 'start' }, 15 * min)
  app.checkpoint(41 * min)
  assert.equal(book().egg!.minutes, 0)
  const point = { session: app.session, run, now: 90 * min }
  app.checkpoint(point.now)
  saves.save(undefined, point)
  assert.equal(book().egg!.minutes, 25)
  assert.equal(saves.collection().friends[0].sessions, 1)
  assert.equal(saves.pantry().berries, 5)
  send({ type: 'saveRoutine', value: { ...starter, phases: [starter.phases[3]] } }, 91 * min)
  send({ type: 'start' }, 92 * min)
  app.checkpoint(97 * min)
  assert.equal(book().egg!.minutes, 25)
  assert.equal(book().friends[0].sessions, 1)
  saves.close()
})
test('discard, end and interrupted runs grant nothing until completion', () => {
  const a = open()
  a.send({ type: 'start' })
  a.send({ type: 'end' }, 10 * min)
  a.send({ type: 'start' }, 11 * min)
  a.app.checkpoint(25 * min)
  a.saves.close()
  const b = open(a.dir)
  b.send({ type: 'discard' }, 90 * min)
  assert.equal(b.book().egg!.minutes, 0)
  assert.equal(b.book().friends[0].sessions, 0)
  b.saves.close()
})
test('hatch receipt survives a quit before animation, stale welcomes and repeated commands', () => {
  const a = open()
  const now = a.finish(45)
  const egg = a.book().egg!.id
  assert.equal(percent(a.book().egg!), 100)
  a.send({ type: 'hatch', egg }, now - 5000)
  assert.equal(a.book().friends.length, 1)
  a.send({ type: 'start' }, now)
  a.send({ type: 'hatch', egg }, now + 50)
  assert.equal(a.book().friends.length, 1)
  a.send({ type: 'end' }, now + 100)
  a.send({ type: 'hatch', egg }, now + 200)
  a.send({ type: 'hatch', egg }, now + 300)
  assert.equal(a.book().egg, null)
  assert.equal(a.book().discovery!.result, pick)
  a.saves.close()
  const b = open(a.dir)
  assert.equal(b.book().discovery!.started, 0)
  assert.equal(b.book().friends.length, 2)
  b.send({ type: 'welcome', egg: 3, value: 'Oops', equip: true })
  assert(b.book().discovery)
  b.send({ type: 'welcome', egg, value: '  Pip  ', equip: true })
  b.send({ type: 'welcome', egg, value: 'Oops', equip: false })
  b.send({ type: 'hatch', egg })
  b.send({ type: 'favourite', id: pick })
  b.send({ type: 'nickname', id: pick, value: 'x'.repeat(21) })
  assert.equal(b.book().discovery, null)
  assert.equal(b.book().equipped, pick)
  assert.deepEqual(friend(b.book(), pick), {
    id: pick,
    nickname: 'Pip',
    favourite: true,
    minutes: 0,
    sessions: 0,
    obtained: now + 200,
  })
  const db = database(a.dir)
  assert.equal(db.prepare('SELECT count(*) n FROM eggs WHERE result IS NOT NULL').get()!.n, 1)
  assert.equal(db.prepare('PRAGMA integrity_check').get()!.integrity_check, 'ok')
  db.close()
  b.saves.close()
  const c = open(a.dir)
  assert.deepEqual(c.book(), b.book())
  c.saves.close()
})
test('switches during study preserve the original partner across recovery and apply to the next lap', () => {
  const a = open()
  const now = a.unlock()
  a.send({ type: 'start' }, now)
  const at = now + 3 * min
  const clock = read(a.app.session, at)
  a.send({ type: 'equip', id: starterId }, at)
  assert.deepEqual(read(a.app.session, at), clock)
  assert.equal(a.app.snapshot([]).garden.partner, pick)
  a.app.checkpoint(at)
  a.saves.close()
  const b = open(a.dir)
  assert.equal(b.app.snapshot([]).garden.partner, pick)
  assert.equal(b.book().equipped, starterId)
  b.send({ type: 'recover' }, at)
  b.app.checkpoint(now + 30 * min)
  assert.equal(friend(b.book(), pick)!.minutes, 30)
  assert.equal(b.app.snapshot([]).garden.returning, pick)
  assert.equal(b.app.snapshot([]).garden.partner, starterId)
  assert.equal(friend(b.book(), starterId)!.minutes, 30)
  b.send({ type: 'start' }, now + 30 * min + 1)
  assert.equal(b.app.snapshot([]).garden.partner, starterId)
  b.app.checkpoint(now + 61 * min)
  assert.equal(friend(b.book(), starterId)!.minutes, 60)
  assert.equal(friend(b.book(), pick)!.sessions, 1)
  b.saves.close()
})
test('version 3 migration preserves a real-shaped garden, edited plan and active run, with restorable backup', () => {
  const a = open()
  const end = a.finish(25)
  a.send({ type: 'feed', count: 5, demo: false, revision: 1 }, end)
  a.send({ type: 'saveRoutine', value: { ...starter, name: 'Custom workshop', id: 'custom' } }, end + 6000)
  a.send({ type: 'start' }, end + 7000)
  a.send({ type: 'pause' }, end + 7000 + 5 * min)
  const old = a.saves.load(),
    pantry = a.saves.pantry()
  a.saves.close()
  const db = database(a.dir)
  db.exec(
    'DROP TABLE environment;DROP TABLE run_partners;DROP TABLE eggs;DROP TABLE equipment;DROP TABLE friends;PRAGMA user_version=3',
  )
  const rows = (d: DatabaseSync) =>
    ['library', 'runs', 'phases', 'garden', 'harvests'].map((t) => d.prepare('SELECT * FROM ' + t).all())
  const before = rows(db)
  db.close()
  const b = open(a.dir)
  assert.deepEqual(b.saves.load(), old)
  assert.deepEqual(b.saves.pantry(), pantry)
  assert.equal(b.book().friends[0].minutes, 0)
  assert.equal(b.book().egg, null)
  b.saves.close()
  const restore = folder(),
    backup = join(a.dir, 'backups')
  copyFileSync(
    join(
      backup,
      readdirSync(backup).find((f) => f.startsWith('migration-'))!,
    ),
    join(restore, 'study.sqlite'),
  )
  const copy = database(restore)
  assert.equal(copy.prepare('PRAGMA user_version').get()!.user_version, 3)
  assert.deepEqual(rows(copy), before)
  copy.close()
  const c = open(restore)
  assert(c.app.recovery)
  c.send({ type: 'recover' }, 0)
  c.app.checkpoint(25 * min)
  c.app.checkpoint(27 * min)
  assert.equal(c.book().friends[0].minutes, 25)
  assert.equal(c.book().egg, null)
  assert.equal(c.saves.pantry().berries, 5)
  assert.equal(c.saves.pantry().eaten, 5)
  c.saves.close()
})
test('database failures roll back berries, incubation, friendship and the complete hatch', () => {
  const a = open()
  a.send({ type: 'minutes', value: 30 })
  a.send({ type: 'start' })
  const db = database(a.dir)
  db.exec("CREATE TRIGGER fail AFTER UPDATE ON eggs BEGIN SELECT RAISE(ABORT,'Full'); END")
  assert.throws(() => a.app.checkpoint(30 * min), /Full/)
  assert.equal(a.saves.pantry().berries, 0)
  assert.equal(a.saves.collection().friends[0].minutes, 0)
  assert(a.saves.load().pending)
  db.exec('DROP TRIGGER fail')
  a.app.checkpoint(30 * min)
  db.exec("CREATE TRIGGER fail AFTER UPDATE ON eggs BEGIN SELECT RAISE(ABORT,'Full'); END")
  assert.throws(() => a.send({ type: 'hatch', egg: 1 }, 31 * min), /Full/)
  assert.equal(a.saves.collection().friends.length, 1)
  assert.equal(a.saves.collection().egg!.minutes, 30)
  db.exec('DROP TRIGGER fail')
  a.send({ type: 'hatch', egg: 1 }, 31 * min)
  assert.equal(a.book().friends.length, 2)
  db.close()
  a.saves.close()
})
test('all five shells, friendship levels, desktop practice and demo hatch are isolated', () => {
  const a = open()
  a.finish(30)
  const original = a.book(),
    garden = a.saves.pantry(),
    library = a.saves.load()
  a.send({ type: 'mode', value: 10 }, 31 * min)
  a.send({ type: 'practice', action: 'open' })
  for (const [index, kind] of rarities.entries()) {
    a.send({ type: 'practice', action: 'egg', value: index })
    const target = [30, 60, 180, 360, 720][index]
    assert.equal(incubation[kind], target)
    for (const n of [0, 25, 50, 75, 95, 100]) {
      a.send({ type: 'practice', action: 'percent', value: n })
      assert.equal(percent(a.book().egg!), n)
    }
    a.send({ type: 'practice', action: 'level', value: index })
    assert.equal(level(a.book().friends[0].minutes), index + 1)
    if (index) assert.equal(level(bonds[index] - 1), index)
  }
  const egg = a.book().egg!.id
  a.send({ type: 'hatch', egg, practice: true })
  assert(a.book().discovery)
  a.send({ type: 'welcome', egg, value: 'Practice', equip: true, practice: true })
  a.send({ type: 'practice', action: 'lap' }, 1000)
  a.app.checkpoint(11000)
  a.send({ type: 'practice', action: 'reset' }, 12000)
  assert.equal(a.book().egg!.minutes, 0)
  a.send({ type: 'practice', action: 'back' })
  a.send({ type: 'mode', value: 0 })
  a.send({ type: 'hatch', egg: 1, practice: true })
  assert.deepEqual(a.book(), original)
  assert.deepEqual(a.saves.collection(), original)
  assert.deepEqual(a.saves.load(), library)
  assert.deepEqual(a.saves.pantry(), garden)
  a.saves.close()
})
test('companion artwork has independent frames, cache keys and a bounded pickup', () => {
  for (const d of companions) {
    for (const pose of d.poses) {
      const [count, step] = d.timing[pose]
      for (let i = 0; i < count; i++) {
        const px = renderSprite(d.id, pose, i * step)
        assert.equal(px.length, 48 * 48)
        assert(px.filter((v) => v).length > 300)
      }
    }
    for (let ms = 0; ms < 2200; ms += 20)
      pickupFrame(
        {
          fillStyle: '',
          fillRect(x, y, w, h) {
            assert(x >= 0 && y >= 0 && x + w <= 64 && y + h <= 48)
          },
        },
        ms,
        5,
        0,
        d.id,
      )
  }
  assert.notEqual(frameKey(pick, 'Idle', 0), frameKey(starterId, 'Idle', 0))
  assert.notDeepEqual(renderSprite(pick, 'Running', 10), renderSprite(starterId, 'Running', 10))
})
test('packed 48-pixel sheet adapter validates frames and falls back to an idle tile', () => {
  const timing = companions[0].timing
  const tiles = new Uint32Array(48 * 48 * timing.Idle[0])
  tiles[48 * 48 + 3] = 0xff778899
  const render = sheetFrames(tiles, { Idle: 0 }, timing)
  assert.equal(render('Walking', 1, false, 0)[3], 0xff778899)
  assert.equal(render('Idle', 1, true, 0)[44], 0xff778899)
  assert.throws(() => sheetFrames(tiles, { Idle: 1 }, timing))
})
test('all remaining choices hatch once after the starter, with persistent equipment and friendship', () => {
  let a = open()
  a.send({ type: 'incubate', id: 'squirtle' })
  assert.equal(a.book().egg!.species, pick)
  let at = a.unlock()
  for (const id of ['unknown', starterId, pick]) {
    a.send({ type: 'incubate', id }, at)
    assert.equal(a.book().egg, null)
  }
  const choices = ['mew', 'bulbasaur', 'charmander', 'snivy', 'popplio']
  for (const [index, id] of choices.entries()) {
    a.send({ type: 'incubate', id }, at)
    const egg = a.book().egg!
    assert.equal(egg.species, id)
    assert.equal(egg.target, [720, 60, 60, 180, 360][index])
    a.send({ type: 'incubate', id: 'squirtle' }, at)
    assert.deepEqual(a.book().egg, egg)
    let left = egg.target
    while (left > 0) {
      const n = Math.min(180, left)
      at = a.finish(n, at)
      left -= n
      assert.equal(a.book().egg!.minutes, egg.target - left)
    }
    a.saves.close()
    a = open(a.dir)
    assert.equal(a.book().egg!.species, id)
    a.send({ type: 'hatch', egg: egg.id }, at)
    a.send({ type: 'hatch', egg: egg.id }, at)
    assert.equal(a.book().discovery!.result, id)
    a.send({ type: 'welcome', egg: egg.id, value: '', equip: true }, at)
    a.send({ type: 'incubate', id }, at)
    assert.equal(a.book().egg, null)
    assert.equal(a.book().equipped, id)
    assert.equal(a.book().friends.length, 3 + index)
    at = a.finish(5, at)
    assert.equal(friend(a.book(), id)!.minutes, 5)
    assert.equal(a.app.snapshot([]).garden.returning, id)
  }
  const book = a.book()
  assert.equal(book.friends.length, companions.length)
  a.saves.close()
  const b = open(a.dir)
  assert.deepEqual(b.book(), book)
  b.saves.close()
})
test('incubation is idle-only, rolls back failed inserts and never replaces an egg', () => {
  const a = open()
  const at = a.unlock()
  a.send({ type: 'start' }, at)
  a.send({ type: 'incubate', id: 'snivy' }, at + 20)
  assert.equal(a.book().egg, null)
  a.send({ type: 'end' }, at + 40)
  const db = database(a.dir)
  db.exec("CREATE TRIGGER full AFTER INSERT ON eggs BEGIN SELECT RAISE(ABORT,'Full'); END")
  assert.throws(() => a.send({ type: 'incubate', id: 'snivy' }, at + 60), /Full/)
  assert.equal(a.saves.collection().egg, null)
  db.exec('DROP TRIGGER full')
  db.close()
  a.send({ type: 'incubate', id: 'snivy' }, at + 100)
  const end = a.finish(15, at + 200)
  a.send({ type: 'incubate', id: 'mew' }, end)
  assert.equal(a.book().egg!.species, 'snivy')
  assert.equal(a.book().egg!.minutes, 15)
  a.saves.close()
})
test('every practice hatch and garden courier stays separate from the equipped companion', () => {
  const a = open()
  const original = a.book()
  const garden = a.saves.pantry()
  a.send({ type: 'mode', value: 10 })
  a.send({ type: 'practice', action: 'open' })
  for (const { id } of companions.slice(1)) {
    a.send({ type: 'equip', id, practice: true })
    a.send({ type: 'incubate', id })
    a.send({ type: 'practice', action: 'percent', value: 100 })
    const egg = a.book().egg!.id
    a.send({ type: 'hatch', egg, practice: true })
    assert.equal(a.book().discovery!.result, id)
    a.send({ type: 'welcome', egg, value: '', equip: true, practice: true })
    assert.equal(a.book().equipped, id)
  }
  a.send({ type: 'practice', action: 'back' })
  a.send({ type: 'demo', action: 'open' })
  for (const [index, d] of companions.entries()) {
    const time = index * 6000
    a.send({ type: 'demo', action: 'courier', index }, time)
    a.send({ type: 'demo', action: 'deliver' }, time)
    a.send({ type: 'demo', action: 'courier', index: (index + 1) % companions.length }, time + 1000)
    assert.equal(a.app.snapshot([]).garden.partner, d.id)
  }
  a.send({ type: 'demo', action: 'back' }, 60000)
  a.send({ type: 'mode', value: 0 }, 60000)
  assert.deepEqual(a.book(), original)
  assert.deepEqual(a.saves.collection(), original)
  assert.deepEqual(a.saves.pantry(), garden)
  a.saves.close()
})

test('only the three starters can be the first choice, each costs 30 productive minutes', () => {
  for (const id of starterChoices) {
    const a = open(folder(), false)
    for (const other of ['mew', 'snivy', 'popplio', starterId, 'bad'])
      a.send({ type: 'incubate', id: other })
    assert.equal(a.book().egg, null)
    a.send({ type: 'incubate', id })
    assert.equal(a.book().egg?.target, 30)
    a.unlock()
    assert.equal(a.book().equipped, id)
    a.saves.close()
  }
})
