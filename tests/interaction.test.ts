import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { Study } from '../desktop/study'
import { Saves } from '../desktop/storage'
import { initial, read, update, type Snapshot } from '../src/session'
import { defaults } from '../src/environment'
import { starter } from '../src/routines'
import { geometry, locate } from '../src/route'
import { companions, renderSprite } from '../src/companions'
import { Gestures, reaction } from '../src/gestures'
import {
  bubbleBox,
  hit,
  inside,
  interactive,
  label,
  menuItems,
  menuKey,
  place,
  preferences,
  silhouette,
  validPreferences,
  type EventKind,
  type Preferences,
} from '../src/touch'
const monitor = { id: 1, name: 'Test', width: 1440, height: 860, dpi: 1 }
const real = { ...initial(1), visible: true, minutes: 5, since: 0 }
const b = { x: 0, y: 0, width: 100, height: 100 }
const event = (
  g: Gestures,
  kind: EventKind,
  now: number,
  x = 50,
  y = 40,
  p: Preferences = preferences,
  over = true,
  box = b,
) => g.input({ kind, x, y, epoch: 1 }, now, over, box, undefined, p, false, true)
function click(g: Gestures, now: number, p = preferences) {
  event(g, 'down', now, 50, 40, p)
  event(g, 'up', now + 20, 51, 41, p)
}
const fixture = () => {
  const root = join('.local', 'tests')
  mkdirSync(root, { recursive: true })
  return mkdtempSync(join(root, 'touch-'))
}
test('all walking and running masks match alpha at integral scales and never fill holes at fractional DPI', () => {
  for (const c of companions)
    for (const pose of ['Walking', 'Running'] as const)
      for (const dpi of [1, 1.25, 1.5, 1.75, 2])
        for (const size of [1, 2, 3, 4]) {
          const { scale } = geometry({ ...monitor, dpi }, size)
          const pixels = renderSprite(c.id, pose, 225)
          const f = { x: 3, y: 2, scale, dpi, pose, tick: 225, leftWall: false, accent: 0 }
          const shape = silhouette(f, pixels, { ...b, width: 260, height: 260 })
          assert(shape.length > 0)
          let area = 0
          for (const r of shape) {
            area += r.width * r.height
            for (let y = Math.floor(r.y * dpi); y < Math.ceil((r.y + r.height) * dpi); y++) {
              for (let x = Math.floor(r.x * dpi); x < Math.ceil((r.x + r.width) * dpi); x++) {
                const i = Math.floor((x - f.x) / scale),
                  j = Math.floor((y - f.y) / scale)
                if (i < 0 || i > 47 || j < 0 || j > 47 || !(pixels[i + j * 48] >>> 24))
                  assert.fail('native shape included transparency')
              }
            }
          }
          if (dpi === 1) assert.equal(area, pixels.filter((v) => v >>> 24).length * scale * scale)
          for (let i = 0; i < 48 * 48; i += 7) {
            const p = { x: (f.x + (i % 48) * scale) / dpi, y: (f.y + Math.floor(i / 48) * scale) / dpi }
            assert.equal(hit(p, f, pixels, dpi), !!(pixels[i] >>> 24))
          }
          assert(!hit({ x: -2, y: 4 }, f, pixels, dpi))
        }
})
test('bubbles face inward and stay inside all corners, including offset menu work areas', () => {
  const f = { ...b, x: 350, y: 250 }
  for (let e = 0; e < 4; e++) {
    const box = bubbleBox(f, e, 800, 600, 180, 112)
    assert(
      [box.y + box.height < f.y, box.x + box.width < f.x, box.y > f.y + f.height, box.x > f.x + f.width][e],
    )
    for (const x of [0, 700])
      for (const y of [0, 500]) {
        const r = bubbleBox({ ...b, x, y }, e, 800, 600, 206, 140)
        assert(r.x >= 0 && r.y >= 0 && r.x + r.width <= 800 && r.y + r.height <= 600)
      }
  }
  const area = { x: -1920, y: -245, width: 1920, height: 1024 }
  const menu = place({ x: -5, y: 1000 }, 232, 350, area)
  assert(inside(menu, area) && menu.x + menu.width === 0 && menu.y + menu.height === 779)
})
test('dwell, forgiving exit, reading over a pass-through bubble and Ghost', () => {
  const g = new Gestures()
  event(g, 'sample', 0)
  event(g, 'sample', 199)
  assert(!g.bubble)
  event(g, 'sample', 200)
  assert.equal(g.bubble, true)
  g.input({ x: 30, y: 30, kind: 'sample', epoch: 0 }, 650, false, b, b, preferences, false, true)
  event(g, 'sample', 1000, 200, 300, preferences, false)
  assert.equal(g.bubble, true)
  event(g, 'sample', 1300, 200, 300, preferences, false)
  assert.equal(g.bubble, false)
  click(g, 1500, { ...preferences, mode: 'Ghost' })
  assert(!g.current(2000))
})
test('single taps alternate, doubles replace singles and rapid clicks hit a bounded cooldown', () => {
  const g = new Gestures()
  click(g, 0)
  assert(!g.current(220))
  assert.equal(g.current(330)?.mood, 'hello')
  click(g, 1200)
  assert.equal(g.current(1600)?.mood, 'peek')
  click(g, 2500)
  click(g, 2630)
  assert.equal(g.current(2660)?.mood, 'joy')
  click(g, 2800)
  assert.equal(g.current(2840)?.mood, 'confused')
  click(g, 2920)
  click(g, 3050)
  assert.equal(g.current(3100)?.mood, 'huff')
  click(g, 3400)
  assert(!g.current(4750))
  click(g, 5400, { ...preferences, mode: 'Study' })
  assert.equal(g.current(5450)?.mood, 'notice')
})
test('petting needs reversals in screen and local coordinates, with head bounds and cooldown', () => {
  for (const scenario of ['stroke', 'still', 'lower', 'straight', 'disabled']) {
    const g = new Gestures()
    for (const [i, x] of [30, 56, 31, 55].entries()) {
      event(
        g,
        'sample',
        i * 135,
        scenario === 'still' ? 50 : scenario === 'straight' ? 25 + i * 12 : x,
        scenario === 'lower' ? 85 : 37,
        { ...preferences, petting: scenario !== 'disabled' },
        true,
        { ...b, x: scenario === 'still' ? x - 50 : 0 },
      )
    }
    assert.equal(g.current(410)?.mood, scenario === 'stroke' ? 'pet' : undefined)
    assert(!g.current(3100))
  }
})
test('threshold, drag release, interruption and smooth return to the current projected route', () => {
  for (const end of ['up', 'cancel'] as const) {
    const g = new Gestures()
    event(g, 'down', 100)
    event(g, 'sample', 111, 53)
    assert(!g.dragging)
    event(g, 'sample', 150, 290, -20)
    assert(g.dragging)
    const f = locate(real, monitor, 150)
    const moved = g.position(f, 150, 1, 1344, 764)
    assert(moved.x > 140 && moved.y === 0)
    event(g, end, 200, 290, -20)
    assert(!g.holding && g.falling)
    const halfway = g.position(locate(real, monitor, 420), 420, 1, 1344, 764)
    assert(halfway.y > 0 && halfway.y < 764)
    const route = locate(real, monitor, 645)
    assert.deepEqual(g.position(route, 645, 1, 1344, 764), route)
    assert.equal(g.current(650)?.mood, 'land')
    assert.equal(read(real, 645).elapsed, 645)
  }
  const quiet = new Gestures(),
    p = { ...preferences, mode: 'Study' as const }
  event(quiet, 'down', 0, 40, 40, p)
  event(quiet, 'sample', 20, 120, 40, p)
  assert(!quiet.dragging)
})
test('animated variations across eight partners preserve route coordinates and session phases', () => {
  const s = { ...real, routine: starter }
  for (const id of companions.map((c) => c.id))
    for (const edge of [0, 1, 2, 3])
      for (const mood of ['hello', 'joy', 'pet', 'huff', 'confused'] as const) {
        const frames = new Set<string>()
        for (let i = 0; i < 8; i++) {
          const now = 179600 + i * 100,
            base = locate(s, monitor, now)
          const r = reaction(base, edge, { mood, start: 179600, duration: 800 }, now, false, id)
          assert.equal(r.x, base.x)
          assert.equal(r.y, base.y)
          const pixels = renderSprite(id, r.pose, r.tick, r.leftWall, r.accent)
          assert.equal(pixels.length, 2304)
          frames.add(Buffer.from(pixels.buffer).toString('base64'))
          assert.equal(read(s, now).phaseIndex, i < 4 ? 0 : 1)
        }
        assert(frames.size >= 2, id + ' ' + edge + ' ' + mood)
      }
})
test('legacy v5 settings, validation, persistent preferences and test isolation', () => {
  const dir = fixture(),
    first = new Saves(dir, 1)
  first.close()
  const legacy = new DatabaseSync(join(dir, 'study.sqlite'))
  const { touch, ...old } = defaults
  legacy.prepare('INSERT OR REPLACE INTO environment VALUES (1,?)').run(JSON.stringify(old))
  legacy.close()
  const db = new Saves(dir, 1),
    study = new Study(db),
    view = () => study.snapshot([monitor])
  assert.deepEqual(view().settings.touch, touch)
  assert(!validPreferences({ ...touch, delay: 0 }))
  const ghost = { ...touch, mode: 'Ghost' as const }
  study.dispatch({ type: 'touch', value: ghost }, 1, [monitor])
  study.dispatch({ type: 'mode', value: 10 }, 2, [monitor])
  const before = view()
  study.dispatch({ type: 'touch', value: touch }, 3, [monitor])
  for (const c of companions)
    for (const edge of [0, 1, 2, 3]) {
      study.dispatch({ type: 'lab', value: { id: c.id, scene: 'Focus', freeze: true, edge } }, 4, [monitor])
      assert.equal(view().garden.partner, c.id)
      assert.equal(view().lab?.edge, edge)
    }
  study.dispatch({ type: 'lab', value: null }, 100, [monitor])
  study.dispatch({ type: 'mode', value: 0 }, 101, [monitor])
  assert.deepEqual(view().settings.touch, ghost)
  assert.deepEqual(view().garden.pantry, before.garden.pantry)
  assert.deepEqual(view().collection, before.collection)
  db.close()
  const reopened = new Saves(dir, 1)
  assert.deepEqual(reopened.settings(0).touch, ghost)
  reopened.close()
})
test('menu projections follow pause, restart and custom phase boundaries without skipping or granting time', () => {
  const db = new Saves(fixture(), 1),
    study = new Study(db)
  const view = (): Snapshot => study.snapshot([monitor])
  const plan = structuredClone(starter)
  plan.phases[1].name = 'Read chapter seven'
  study.dispatch({ type: 'saveRoutine', value: plan }, 0, [monitor])
  study.dispatch({ type: 'start' }, 0, [monitor])
  const key = menuKey(view(), 179950)
  assert.notEqual(key, menuKey(view(), 180000))
  assert.equal(label(view(), 180000).detail, 'Read chapter seven')
  assert.equal(label(view(), 180000).clock, '17:00')
  assert(menuItems(view(), 180000).includes('pause'))
  study.dispatch({ type: 'pause' }, 181000, [monitor])
  const paused = view()
  assert.equal(label(paused, 182000).state, 'Paused')
  assert.equal(label(paused, 182000).clock, label(paused, 900000).clock)
  assert(menuItems(paused, 182000).includes('start'))
  study.dispatch({ type: 'reset' }, 185000, [monitor])
  assert.equal(read(view().session, 185000).phaseIndex, 1)
  study.dispatch({ type: 'end' }, 186000, [monitor])
  assert.equal(view().productiveMinutes, 0)
  assert.equal(view().garden.pantry.berries, 0)
  assert.deepEqual(menuItems(view(), 187000), [])
  db.close()
})
test('repeated completion checkpoints credit exactly once and suspend input during delivery', () => {
  const db = new Saves(fixture(), 1),
    study = new Study(db)
  study.dispatch({ type: 'minutes', value: 5 }, 0, [monitor])
  study.dispatch({ type: 'start' }, 0, [monitor])
  const s = study.session
  for (let i = 0; i < 10; i++) study.checkpoint(300000 + i)
  const v = study.snapshot([monitor])
  assert.equal(v.garden.pantry.berries, 1)
  assert.equal(v.productiveMinutes, 5)
  assert(!interactive(v, 300050))
  assert.deepEqual(menuItems(v, 300050), [])
  assert.equal(read(s, 300001).complete, true)
  const fresh = update(initial(1), { type: 'visibility' }, 1, [monitor])
  const idle = { ...v, session: fresh, garden: { ...v.garden, trip: null } }
  assert.equal(label(idle, 300050).state, 'Idle')
  assert(
    !interactive(
      { ...idle, settings: { ...v.settings, touch: { ...preferences, mode: 'Ghost' } } },
      300050,
    ),
  )
  db.close()
})
