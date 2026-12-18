import type { Motion } from './friendPixels'
import { arm, patch, plant, stride, type Arm } from './anatomy'

// A full heel bears weight. The instep, toe cap and claws stay the same
// size throughout the stride even when the knee folds under the belly.
const soles = {
  squirtle: [
    '.33333',
    '.344443',
    '34455443',
    '34444443',
    '344455554',
    '3455555554',
    '34555555554',
    '344444441b4',
    '.2333b3333',
  ],
  charmander: [
    '.33333',
    '3444443',
    '3455443',
    '3444443',
    '34444443',
    '344444443',
    '3444455443',
    '3344444444',
    '..333b33bb',
  ],
  snivy: ['.3333', '.34443', '.34443', '..3443', '..3477', '..37777', '..377777', '...37777', '....333'],
  bulbasaur: [
    '..44444',
    '.4554444',
    '455444443',
    '454444443',
    '444334443',
    '34443443',
    '.3444443',
    '.3444443',
    '.344443',
    '..344443',
    '..3b33b3',
  ],
}
export function heels(m: Motion, near: boolean) {
  const { x, y, pen: p, id, i, run, walk } = m
  if (id === 'popplio' || id === 'mew') return
  const quad = id === 'bulbasaur'
  const stamp = soles[id]
  const tucked = m.wall || m.roof || m.held || m.leap
  const moving = walk && !m.leap
  for (const sign of quad ? [-1, 1] : [near ? -1 : 1]) {
    const { dx, up } = stride(i, quad ? near === (sign === 1) : !near, run)
    const wave = quad && near && sign === 1 && (m.greet || m.wash) && i > 0 && i < 7 && !m.wall && !m.roof
    if (wave) continue
    const hip = x + sign * (quad ? 9 : id === 'snivy' ? 4 : 6) + (quad ? (near ? -2 : 2) : 0)
    const lift = tucked ? (quad ? 5 : 3) + Number(!near) : moving ? up : 0
    const bottom = tucked ? Math.min(46, y + 13 - lift) : 46 - lift
    const delta = moving ? dx : tucked ? (near ? -2 : 1) : 0
    const a = hip - (id === 'snivy' ? 3 : 4)
    const colors = near ? undefined : [0, 1, 2, 2, 3, 4, 5, 8, 8, 9, 10, 7]
    const top = bottom - stamp.length + 1
    for (let j = 0; j < stamp.length; j++) {
      const u = Math.round(delta * Math.min(1, (j + 2) / (stamp.length - 1))) + (quad && j > 6 ? -sign : 0)
      patch(p, a + u, top + j, [stamp[j]], 1, colors)
    }
    p.flush()
    if (near) {
      p.box(a + 2 + Math.round(delta / 3), top - 1, 4, 3, 4)
      p.flush(0)
    }
  }
}

function choice(m: Motion, d: number): Arm {
  if (m.held) return 'down'
  if (m.accent === 5 || m.accent === 4) return 'curl'
  if (m.wash && m.i > 0 && m.i < 7) return 'wash'
  if (m.greet && (d < 0 || m.id === 'snivy') && m.i > 0 && m.i < 7) return m.i % 3 === 0 ? 'reach' : 'wave'
  if (m.happy || m.leap) return m.beat * d >= 0 ? 'wave' : 'reach'
  if (m.walk) return m.beat * d > 0 ? 'reach' : m.beat * d < 0 ? 'down' : 'rest'
  if (d === 1) return 'down'
  return 'rest'
}
export function fore(m: Motion, d: number) {
  if (m.carry) return
  const style = choice(m, d)
  const away = d === 1
  const open = style === 'wave' || style === 'reach'
  const x = m.x + (away ? (m.id === 'snivy' ? 6 : 8) : -4) + (style === 'curl' ? -d * 2 : 0)
  const y =
    m.y -
    2 -
    (m.greet && open ? 2 : 0) +
    (style === 'wash' ? -2 + Math.sign(m.beat) * d : m.walk ? 1 : Math.sign(m.beat) * d)
  if (m.id === 'snivy') {
    // Slim leaf-like forearms. No thumb, no knuckles.
    const rows = open
      ? ['.....55', '..44554', '.455543', '445433', '3333']
      : style === 'down'
        ? ['44', '454', '454', '344', '344', '343', '.3']
        : ['...444', '.45554', '445443', '34433', '33']
    patch(m.pen, x - (open ? 1 : 4) * d, y - (open ? 3 : 1), rows, d, away ? [0, 1, 2, 2, 3, 4] : undefined)
    m.pen.flush(away ? 1 : 2)
  } else arm(m.pen, m.id === 'squirtle' ? 'turtle' : 'ember', style, x, y, d, away)
}

const fold = [
  '...3333',
  '..344554',
  '.34555544',
  '.34554444',
  '344444443',
  '344444443',
  '344444443',
  '3444444443',
  '34444444443',
  '34444434443',
  '.344333343',
  '..33...33',
]
const fan = [
  '...........44',
  '.........44554',
  '.......4455544',
  '....4445554443',
  '..445555444443',
  '.445544444443',
  '344444444443',
  '34444444333',
  '34444333',
  '.3333',
]
export function flippers(m: Motion) {
  if (m.carry) return
  const { x, y, beat, pen: p } = m
  for (const d of [1, -1]) {
    const wave = m.happy || m.leap || m.wall || m.roof || (m.greet && d > 0 && m.i > 0 && m.i < 7)
    const swim = wave || m.wash || (m.held && d === -1)
    const dx = swim ? Math.sign(beat) * d : 0
    const pad = swim ? fan : fold
    const a = x + d * (swim ? 6 : 11) + dx
    const b = swim ? y - 8 + dx * 2 : y - 1
    const base = m.walk ? 46 - stride(m.i, d === 1, m.run).up : Math.min(46, y + 12)
    const n = swim ? pad.length : base - b + 1
    for (let j = 0; j < n; j++) {
      const line = pad[Math.round((j * (pad.length - 1)) / (n - 1))]
      const drift = swim
        ? 0
        : Math.round((j / (n - 1)) * (5 + (m.walk ? stride(m.i, d === 1, m.run).dx * d : 0)))
      patch(p, a + (swim ? 0 : drift - 8) * d, b + j, [line], d, d === 1 ? [0, 1, 2, 2, 3, 4] : undefined)
    }
    p.flush()
  }
}

// A highlight, a hollow centre and a reflected rim. These small bubbles
// sit behind the swimmer and never enter the contact window.
export function foam(m: Motion) {
  const { pen: p, wall, roof, beat, step } = m
  if (!wall && !roof) return
  for (const d of [-1, 1]) {
    const big = beat * d >= 0
    const r = big ? 6 : 3
    const u = 22 + d * 12 - step
    const a = wall ? 47 - r : u,
      b = wall ? u : r
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const dist = x * x + y * y
        if (dist > (r + 0.4) ** 2 || dist < (r - 1.6) ** 2) continue
        p.dot(a + x, b + y, dist > (r - 0.6) ** 2 ? 15 : y < 0 ? 17 : 16)
      }
    p.box(a - 2, b - r + 1, 3, 1, 11)
    p.dot(a - r + 1, b - 1, 11)
    p.box(a, b + r - 1, 2, 1, 13)
    p.flush(0, true)
  }
  const n = wall ? 43 : 24 + beat
  p.oval(n, wall ? 23 + beat : 3, 1, 1, 17)
  p.flush(0, true)
}

// A paired tendril coils back through a narrow hook. Released tips tuck
// inward. One outline surrounds each continuous, two-tone strip.
export function tendrils(m: Motion, front = false) {
  const { pen: p, id, wall, roof, x, y, pose, i, beat } = m
  if (!wall && !roof) return
  const bulb = id === 'bulbasaur',
    shade = bulb ? 15 : 3,
    light = bulb ? 17 : 5
  for (const d of [-1, 1]) {
    // Swing the upper tendril over first, then release the lower one.
    const side = wall && !(d < 0 && m.transfer >= 1 && m.transfer <= 2)
    const crosses = !side && d > 0
    if (front !== (crosses && bulb)) continue
    const { dx, up } = plant(pose, i, d === 1)
    const shift = (pose === 'Descending' ? 1 : -1) * dx
    const end = 23 + d * 12 + shift
    const ax = side ? 46 - up : end,
      ay = side ? end : 1 + up
    const startX = x - (bulb ? 9 : 4),
      startY = y - (bulb ? 9 : 6)
    const bend = side ? (d < 0 ? 1 : 44) : d < 0 ? 3 : 43
    const midX = side ? x + 8 : bend,
      midY = side ? bend : 6
    const cx = side ? startX + (d < 0 ? 1 : 4) : bend,
      cy = side ? bend : startY + beat
    const ex = side ? ax - 3 : ax + (d < 0 ? -5 : 5),
      ey = side ? ay + d * 5 : ay + 3
    for (let j = 0; j <= 48; j++) {
      const t = j / 48,
        v = 1 - t
      const pos = (a: number, b: number, c: number, e: number, f: number) =>
        Math.round(
          a * v ** 4 + 4 * b * t * v ** 3 + 6 * c * t * t * v * v + 4 * e * v * t ** 3 + f * t ** 4,
        )
      const u = crosses ? pos(x - 3, x - 1, x + 1, ax - 3, ax) : pos(startX, cx, midX, ex, ax)
      const w = crosses ? pos(y - (bulb ? 16 : 9), 7, 1, 6 + up, ay) : pos(startY, cy, midY, ey, ay)
      p.box(u - 1, w, 2, 2, shade)
      p.dot(u - 1, w, light)
    }
    const dir = d > 0 && end > 36 ? -1 : 1
    for (let j = 0; j < 5; j++) {
      const a = ax + (side ? (j === 4 ? -1 : 0) : dir * j),
        b = ay + (side ? dir * j : j === 4 ? 1 : 0)
      p.box(a - 1, b, 2, 2, shade)
      p.dot(a - 1, b, light)
    }
    p.flush(bulb ? 14 : 1, true)
  }
}
