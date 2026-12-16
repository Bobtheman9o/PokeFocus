import test from 'node:test'
import { strict as assert } from 'node:assert'
import { actions, initial, read, update, type Command, type Session } from '../src/session'
import { cell, locate, pace } from '../src/route'
import { sprite, frameKey } from '../src/pikachu'

const display = { id: 1, name: 'Primary', width: 1920, height: 1040, dpi: 1 }
const fresh = initial(1)
const change = (s: Session, c: Command, now = 0) => update(s, c, now, [display])

test('a late frame does not slow the clock, pause and resume retain exact milliseconds', () => {
  let s = change(fresh, { type: 'start' }, 100)
  assert.equal(read(s, 1434).elapsed, 1334)
  s = change(s, { type: 'pause' }, 1434)
  assert.deepEqual(locate(s, display, 1434), locate(s, display, 90_000))
  assert.equal(read(s, 90_000).elapsed, 1334)
  s = change(s, { type: 'start' }, 100_000)
  const deadline = 100_000 + 1_500_000 - 1334
  assert.equal(read(s, deadline - 1).remaining, 1)
  assert.equal(read(s, deadline).remaining, 0)
  assert.equal(locate(s, display, deadline).y, 944)
  assert.equal(locate(s, display, deadline + 320).pose, 'Celebrating')
  assert.equal(read(s, deadline + 20_000).progress, 1)
  assert.equal(read(change(s, { type: 'start' }, deadline + 100), deadline + 101).elapsed, 1)
})
test('input validation, monitor changes, visibility, reset and end', () => {
  for (const c of [
    { type: 'minutes', value: -1 },
    { type: 'minutes', value: Infinity },
    { type: 'minutes', value: 181 },
    { type: 'size', value: 0 },
    { type: 'monitor', value: 23 },
    { type: 'mode', value: 25 },
    { type: 'seek', value: 1 },
  ] as Command[])
    assert.equal(change(fresh, c), fresh)
  const s = change(change(fresh, { type: 'minutes', value: 17 }), { type: 'start' })
  assert.equal(read(s, 0).duration, 1020000)
  assert.equal(change(s, { type: 'minutes', value: 2 }, 500), s)
  assert.equal(change(s, { type: 'mode', value: 10 }, 500), s)
  const hidden = change(s, { type: 'visibility' }, 500)
  assert(!hidden.visible && read(hidden, 520).running)
  const moved = update(hidden, { type: 'monitor', value: 2 }, 501, [display, { ...display, id: 2 }])
  assert.equal(moved.monitor, 2)
  assert.equal(read(moved, 502).elapsed, 502)
  const end = change(moved, { type: 'end' }, 502)
  assert(!end.visible && read(end, 600).elapsed === 0)
  const reset = change(end, { type: 'reset' })
  assert(!reset.visible && !reset.fromGarden && reset.minutes === 17 && reset.monitor === 2)
})
test('test lap slider holds position, all manual animations loop, start releases preview', () => {
  for (const value of [10, 30, 60]) {
    let s = change(fresh, { type: 'mode', value })
    s = change(change(s, { type: 'start' }), { type: 'seek', value: 0.75 }, 200)
    assert.equal(read(s, 50000).progress, 0.75)
    for (const action of actions) {
      s = change(s, { type: 'preview', value: action }, 50000)
      assert.equal(locate(s, display, 50001).pose, action)
    }
    s = change(s, { type: 'start' }, 50200)
    assert(!s.preview && !s.scrubbing)
    assert(read(s, 50200 + value * 250).complete)
  }
})
test('landscape, portrait, short and fractional DPI work areas keep each lap inside the edges', () => {
  for (const [width, height, dpi] of [
    [1920, 1040, 1],
    [1280, 680, 1.5],
    [1536, 826, 1.25],
    [950, 1700, 1.75],
    [1920, 1032, 2],
    [800, 540, 1],
  ]) {
    const m = { ...display, width, height, dpi }
    for (const mode of [0, 10, 30, 60] as const)
      for (const size of [1, 2, 3, 4]) {
        const s = { ...fresh, mode, size, since: 0 }
        const { duration } = read(s, 0)
        const w = Math.floor(width * dpi) - cell * Math.round(size * dpi)
        const h = Math.floor(height * dpi) - cell * Math.round(size * dpi)
        for (let i = 0; i <= 2000; i++) {
          const f = locate(s, m, (duration * i) / 2000)
          assert(f.x >= 0 && f.x <= w && f.y >= 0 && f.y <= h)
          assert(Number.isInteger(f.scale) && Number.isInteger(f.x) && Number.isInteger(f.y))
          assert(f.x === 0 || f.x === w || f.y === 0 || f.y === h || f.pose === 'Jumping')
          if (i === 0 || i === 2000) assert(f.x === 0 && f.y === h)
        }
      }
  }
})
test('short lap follows the required pose order, left grab is mirrored', () => {
  const s = { ...fresh, mode: 10 as const, since: 0 }
  const seen: string[] = []
  for (let ms = 0; ms < 11000; ms += 10) {
    const f = locate(s, display, ms)
    if (seen.at(-1) !== f.pose) seen.push(f.pose)
    if (f.pose === 'Grabbing') assert.equal(f.leftWall, f.x === 0)
  }
  assert.deepEqual(seen, [
    'Running',
    'Jumping',
    'Grabbing',
    'Climbing',
    'Ceiling grab',
    'Traversing',
    'Wall turn',
    'Descending',
    'Landing',
    'Celebrating',
  ])
})
test('natural rests vary and stay within one stride of the clock', () => {
  const poses = new Set<string>()
  for (const seconds of [28, 450, 3600])
    for (let edge = 0; edge < 4; edge++) {
      let previous = 0
      for (let i = 0; i <= 18000; i++) {
        const p = pace(1200, seconds, (seconds * i) / 18000, edge)
        assert(p.distance + 1e-8 >= previous)
        assert(Math.abs(p.distance - (1200 * i) / 18000) <= 50)
        previous = p.distance
        poses.add(p.pose)
      }
      assert.equal(previous, 1200)
    }
  for (const name of ['Sitting', 'Looking', 'Blinking', 'Walking', 'Running', 'Grabbing', 'Hanging'])
    assert(poses.has(name))
})
test('each action has multiple pixel frames and transparent margins, cache keys are consistent', () => {
  for (const pose of actions) {
    const frames = new Map<string, Uint32Array>()
    for (let i = 0; i < 1800; i += 37) {
      const pixels = sprite(pose, i)
      assert.equal(pixels.length, cell * cell)
      assert(!pixels[0] && !pixels[cell - 1])
      const key = frameKey(pose, i, false)
      if (frames.has(key)) assert.deepEqual(frames.get(key), pixels)
      frames.set(key, pixels)
    }
    const variants = new Set([...frames.values()].map((p) => Buffer.from(p.buffer).toString('base64')))
    assert(variants.size > 1, pose)
  }
})
