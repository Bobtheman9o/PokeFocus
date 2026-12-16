import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { initial, styles, update, read, exitMs } from '../src/session'
import { locate, geometry, pace } from '../src/route'
import { sprite } from '../src/pikachu'
import { clips } from '../src/clips'

const m = { id: 1, name: 'Study', width: 1920, height: 1080, dpi: 1 }
test('measure all four edges at real session durations every 50 ms, including pixel rounding', () => {
  const results = []
  for (const style of styles)
    for (const minutes of [3, 5, 17, 25, 50]) {
      const s = update({ ...initial(1), style, minutes }, { type: 'start' }, 0, [m])
      const { w, h, perimeter } = geometry(m, s.size)
      const duration = minutes * 60000
      let lastGesture = '',
        lastPose = ''
      let x = -1,
        y = -1,
        still = 0,
        longest = 0,
        walk = 0,
        run = 0,
        floor = 0,
        maxError = 0,
        hops = 0
      for (let ms = 0; ms <= duration; ms += 50) {
        const f = locate(s, m, ms)
        assert.equal(f.progress, ms / duration)
        assert(f.x >= 0 && f.x <= w && f.y >= 0 && f.y <= h)
        const ideal = f.progress * perimeter
        const actual =
          ideal < w
            ? f.x
            : ideal < w + h
              ? w + h - f.y
              : ideal < 2 * w + h
                ? 2 * w + h - f.x
                : 2 * w + h + f.y
        maxError = Math.max(maxError, Math.abs(actual - ideal))
        still = x === f.x && y === f.y ? still + 50 : 0
        x = f.x
        y = f.y
        longest = Math.max(still, longest)
        if (ms >= exitMs && ideal < w) {
          if (
            f.pose !== lastPose &&
            !['Walking', 'Perking up', 'Running', 'Hopping', 'Jumping'].includes(f.pose)
          ) {
            assert.notEqual(f.pose, lastGesture)
            lastGesture = f.pose
          }
          lastPose = f.pose
          floor++
          if (f.pose === 'Walking') walk++
          if (f.pose === 'Running') run++
          if (f.pose === 'Hopping') hops++
        }
      }
      assert(x === 0 && y === h)
      assert.equal(read(s, duration - 1).remaining, 1)
      assert.equal(read(s, duration).remaining, 0)
      results.push({
        style,
        minutes,
        walkPct: Math.round((walk / floor) * 1000) / 10,
        runSeconds: run / 20,
        hopSeconds: hops / 20,
        maxStill: longest / 1000,
        maxOffset: Math.ceil(maxError),
      })
    }
  console.table(results)
  for (const r of results) {
    assert(r.maxStill <= 4.05)
    assert(r.maxOffset <= 55)
    if (r.style === 'Natural') assert(r.walkPct > 50 && r.runSeconds > 0)
    if (r.style === 'Energetic') assert(r.hopSeconds > 0)
  }
})

test('garden exit and return share the timer and preserve pauses', () => {
  const s = update(initial(1), { type: 'start' }, 0, [m])
  assert(read(s, 100).leaving)
  const paused = update(s, { type: 'pause' }, 250, [m])
  assert.equal(read(paused, 4000).elapsed, 250)
  assert(read(paused, 4000).leaving)
  const resumed = update(paused, { type: 'start' }, 5000, [m])
  assert.equal(read(resumed, 5390).elapsed, exitMs)
  assert(!read(resumed, 5390).leaving)
  const finish = 5000 + 25 * 60000 - 250
  assert(read(resumed, finish).complete)
  assert(!read(resumed, finish + 1200).returned)
  assert(read(resumed, finish + 2100).returned)
  const pet = update(initial(1), { type: 'visibility' }, 0, [m])
  assert(!read(update(pet, { type: 'start' }, 0, [m]), 1).leaving)
  assert.equal(update(s, { type: 'style', value: 'Energetic' }, 600, [m]), s)
})
test('continuous progress is linear and all styles advance monotonically within each edge', () => {
  for (const style of styles)
    for (const speed of [1.8, 3.7, 5.51, 19, 32, 49, 94]) {
      const seconds = 1800 / speed
      let prev = 0
      for (let i = 0; i <= 20000; i++) {
        const expected = (1800 * i) / 20000
        const { distance } = pace(1800, seconds, (seconds * i) / 20000, 0, style)
        if (style === 'Continuous') assert(Math.abs(distance - expected) < 1e-6)
        assert(distance >= prev - 1e-6 && Math.abs(distance - expected) < 55)
        prev = distance
      }
      assert(Math.abs(prev - 1800) < 1e-6)
    }
})
test('ten different gallop silhouettes, liftoff, walk contacts, one supporting paw overhead', () => {
  const silhouettes = new Set<string>()
  for (const pose of ['Running', 'Walking', 'Traversing', 'Hanging', 'Looking down'] as const) {
    let airborne = 0
    for (let i = 0; i < clips[pose][0]; i++) {
      const pixels = sprite(pose, i * clips[pose][1])
      if (pose === 'Running')
        silhouettes.add(
          pixels
            .map(Number)
            .map((v) => +!!v)
            .join(''),
        )
      if (!pixels.slice(-48).some(Boolean)) airborne++
      if (pose !== 'Running' && pose !== 'Walking') assert(pixels.slice(0, 48).some(Boolean))
    }
    if (pose === 'Running') assert(airborne >= 1 && airborne < 9)
    if (pose === 'Walking') assert.equal(airborne, 0)
  }
  assert.equal(silhouettes.size, 10)
})
