import { test } from 'node:test'
import assert from 'node:assert/strict'
import { companions, hitSprite, renderSprite } from '../src/companions'
import { inspectActions, inspectFrame, timing, contacts } from '../src/inspection'
import { plant, stride } from '../src/anatomy'
import { auditPixels } from '../src/pixels'
import { locate } from '../src/route'
import { initial, read } from '../src/session'
import { hit, silhouette, preferences } from '../src/touch'
import { reaction, Gestures } from '../src/gestures'
import { clips } from '../src/clips'

test('all inspection frames stay in bounds, use opaque ink and vary, including delivery and garden', () => {
  let name = ''
  auditPixels((x, y, c) => assert.fail(name + ' invalid or clipped ink ' + [x, y, c]))
  try {
    for (const c of companions)
      for (const a of inspectActions) {
        const [length, ms] = timing(c.id, a)
        assert(ms > 0)
        const variants = new Set<string>()
        for (let i = 0; i < length; i++) {
          name = c.name + ' ' + a + ' ' + i
          const { rgba, mask, width } = inspectFrame(c.id, a, i)
          assert.equal(rgba.length, width * 48)
          assert.equal(mask.length, rgba.length)
          assert(rgba.filter(Boolean).length > 300, name)
          for (let j = 0; j < rgba.length; j++) {
            if (rgba[j]) assert.equal(rgba[j] >>> 24, 255, name)
            if (mask[j]) assert(rgba[j], name)
          }
          if (width === 64) assert(!mask.some(Boolean))
          variants.add(Buffer.from(rgba.buffer).toString('base64'))
        }
        assert(variants.size > 1, name)
      }
  } finally {
    auditPixels()
  }
})

test('wall reactions keep the entire silhouette in bounds in both directions', () => {
  for (const c of companions)
    for (const pose of ['Grabbing', 'Looking down', 'Hanging'] as const) {
      auditPixels((x, y) => assert.fail(c.name + ' ' + pose + ' clipped at ' + [x, y]))
      try {
        for (let i = 0; i < 8; i++)
          for (let accent = 0; accent <= 8; accent++) {
            const px = c.frame(pose, i, false, accent)
            if (pose === 'Grabbing') {
              const other = c.frame(pose, i, true, accent)
              if (c.id === 'charmander') {
                // The flame leans toward world up on both walls. All
                // differences must stay in the local flame rectangle.
                for (let j = 0; j < px.length; j++) {
                  if (px[j] !== other[2303 - j])
                    assert(j % 48 <= 27 && Math.floor(j / 48) >= 27, 'Change outside flame')
                }
              } else assert.equal(other.filter(Boolean).length, px.filter(Boolean).length)
            }
          }
      } finally {
        auditPixels()
      }
    }
})
test('every desktop body is connected, including grips, released paws and the two corner transitions', () => {
  for (const c of companions)
    for (const pose of c.poses) {
      const [length, ms] = c.timing[pose]
      for (let i = 0; i < length; i++) {
        const mask = hitSprite(c.id, pose, i * ms).slice()
        const components = []
        for (let k = 0; k < mask.length; k++) {
          if (!mask[k]) continue
          const q = [k]
          let n = 0
          while (q.length) {
            const j = q.pop()!
            if (!mask[j]) continue
            n++
            mask[j] = 0
            for (let y = -1; y <= 1; y++)
              for (let x = -1; x <= 1; x++) {
                if ((j % 48) + x >= 0 && (j % 48) + x < 48) q.push(j + 48 * y + x)
              }
          }
          components.push(n)
        }
        const [main, next = 0] = components.sort((a, b) => b - a)
        assert(main > 300 && next <= 3, c.id + ' ' + pose + ' ' + i + ' ' + components)
      }
    }
})

test('load-bearing walk, wall and ceiling exposures meet the correct edge and planted toes counter travel', () => {
  for (const c of companions) {
    if (c.id === 'mew') continue
    for (const a of [
      'Walking',
      'Grabbing',
      'Climbing',
      'Traversing',
      'Hanging',
      'Looking down',
      'Descending',
    ] as const) {
      for (let i = 0; i < c.timing[a][0]; i++) {
        const { rgba, width } = inspectFrame(c.id, a, i)
        const edge = contacts(rgba, width)
        assert(
          edge.some((j) =>
            a === 'Walking'
              ? j >= 47 * 48
              : a === 'Descending'
                ? j % 48 === 0
                : a === 'Climbing' || a === 'Grabbing'
                  ? j % 48 === 47
                  : j < 48,
          ),
          c.id + ' ' + a + ' ' + i,
        )
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    assert.equal(stride(i, false).dx + 2 * i, 4)
    assert.equal(stride(i, false).up, 0)
    assert(Math.abs(plant('Climbing', i, false).dx + 2.5 * i - 5) <= 0.5)
    assert(Math.abs(plant('Traversing', i, false).dx + 1.6 * i - 4) <= 0.5)
  }
  for (let i = 0; i < 10; i++) {
    const a = plant('Traversing', i, false),
      b = plant('Traversing', i, true)
    assert.equal(Math.min(a.up, b.up), 0)
    if (i !== 0 && i !== 5) assert(Math.max(a.up, b.up) > 0)
  }
})

test('alpha hit runs match actual body pixels on each surface and omit decorative vines, bubbles and stars', () => {
  for (const c of companions)
    for (const pose of ['Climbing', 'Descending', 'Traversing', 'Celebrating'] as const) {
      for (const i of [0, 3, 6]) {
        const tick = c.timing[pose][1] * i
        const f = { x: 0, y: 0, dpi: 1, scale: 1, pose, tick, accent: 0, leftWall: false }
        const px = renderSprite(c.id, pose, tick)
        const body = hitSprite(c.id, pose, tick)
        const shape = silhouette(f, body, { x: 0, y: 0, width: 48, height: 48 })
        let count = 0,
          omitted = 0
        for (let j = 0; j < px.length; j++) {
          const pos = { x: j % 48, y: Math.floor(j / 48) }
          assert.equal(hit(pos, f, body, 1), !!body[j])
          if (px[j] && !body[j]) omitted++
          if (body[j]) count++
        }
        assert.equal(
          shape.reduce((n, r) => n + r.width * r.height, 0),
          count,
        )
        if (['bulbasaur', 'snivy', 'popplio', 'mew'].includes(c.id) || pose === 'Celebrating')
          assert(omitted > 0, c.id + ' ' + pose)
      }
    }
})

test('basket rim is stationary through approach, lifts as one and keeps both bends covered', () => {
  for (const c of companions)
    for (const a of ['Pickup', 'Carrying'] as const) {
      for (let i = 0; i < timing(c.id, a)[0]; i++) {
        const { rgba } = inspectFrame(c.id, a, i)
        const rim = rgba.indexOf(0xff80d6ff)
        assert(rim >= 0, c.id + ' rim missing')
        const y = Math.floor(rim / 64)
        assert.equal(rim % 64, 5)
        assert(y >= 35 && y <= 40)
        if (a === 'Pickup' && i < 4) assert.equal(y, 39)
        if (c.id === 'mew' || (a === 'Pickup' && i < 3)) continue
        const sway = a === 'Carrying' ? Math.round(Math.sin((i * Math.PI) / 4)) : 0
        for (const d of [-1, 1]) {
          const j = (y - 8) * 64 + 14 - sway + d * 6
          assert(rgba[j] && rgba[j] !== 0xff4793e6, c.name + ' ' + a + ' grip ' + i)
        }
      }
    }
})

test('drag, release and inspection preserve the exact route clock for all eight partners', () => {
  const m = { id: 1, name: 'Test', width: 1440, height: 860, dpi: 1 }
  const s = { ...initial(1), visible: true, minutes: 5, since: 0 }
  const g = new Gestures()
  for (const [kind, x] of [
    ['down', 15],
    ['sample', 130],
    ['up', 130],
  ] as const)
    g.input(
      { kind, x, y: 20, epoch: 1 },
      0,
      true,
      { x: 0, y: 0, width: 48, height: 48 },
      undefined,
      preferences,
      false,
      true,
    )
  for (let i = 0; i < 8; i++) {
    const now = i * 55,
      base = locate(s, m, now),
      f = g.position(base, now, 1, 1000, 700)
    for (const c of companions) {
      assert.deepEqual(
        renderSprite(c.id, f.pose, f.tick, false, f.accent),
        inspectFrame(c.id, 'Falling', i).rgba,
      )
      for (const edge of [0, 1, 2, 3]) {
        const r = reaction(base, edge, { mood: 'hello', start: 0, duration: 440 }, now, false, c.id)
        assert.equal(r.progress, base.progress)
        assert.equal(r.x, base.x)
        assert.equal(r.y, base.y)
      }
      for (const pose of ['Climbing', 'Traversing', 'Descending'] as const)
        assert.deepEqual(c.timing[pose], clips[pose])
    }
    assert.equal(read(s, now).elapsed, now)
    assert.deepEqual(locate(s, m, now), base)
  }
  assert.deepEqual(g.position(locate(s, m, 440), 440, 1, 1000, 700), locate(s, m, 440))
})
