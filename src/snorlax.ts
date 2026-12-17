import { berry, brush, type Surface } from './harvestArt'
import { biteMs, grew, stage, stretchMs, type Meal } from './rewards'

const line = '#2f3852',
  shade = '#434e74',
  blue = '#537193',
  lit = '#749aaf'
const cream = '#fff3cd',
  light = '#fff9df',
  tan = '#e7c39f'
const clamp = (n: number) => Math.max(0, Math.min(n, 1))
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const lerp = (a: number, b: number, u: number) => Math.round(a + (b - a) * u)

// Resting points are relative to the same patch of ground. Larger forms
// grow toward the left to keep the paw, bowl and path on the right free.
// body X, half width, height, face X, cheek radius, heel Xs, heel radius, wrist X
const forms = [
  [79, 33, 20, 99, 15, 45, 82, 7, 115],
  [78, 36, 21, 100, 16, 41, 83, 8, 116],
  [76, 40, 22, 101, 17, 36, 85, 9, 116],
  [74, 44, 23, 102, 18, 31, 86, 10, 117],
  [72, 49, 24, 103, 19, 25, 87, 11, 117],
]
export function snorlax(
  g: Surface,
  off: number,
  now: number,
  eaten: number,
  meal: Meal | null,
  stir: boolean,
  night = false,
) {
  const { box, oval, line: stroke } = brush(g, 0, off)
  const time = meal ? (now - meal.start) * meal.rate : Infinity
  const bite = time >= 0 && time < biteMs
  const stretch =
    meal && grew(meal) && time >= biteMs
      ? Math.round(Math.sin(Math.PI * clamp((time - biteMs) / stretchMs)) * 4)
      : 0
  const tier = stage(meal && time < biteMs + 260 ? meal.before : eaten)
  const [cx, rx, height, face, cheek, heel, toe, foot, wrist] = forms[tier]
  const extra = off ? 2 * tier : 0
  const rhythm = Math.floor(now / 295) % 16
  const breath = [0, 0, 1, 1, 2, 2, 3, 3, 3, 2, 2, 1, 1, 0, 0, 0][rhythm]
  const dream = Math.floor(now / 200) % 62
  const waking = bite ? ease(time / 480) * (1 - ease((time - 2940) / 570)) : 0
  const chew = bite && time > 1660 && time < 2530
  const puff = chew ? [0, 1, 2, 1, 0, 1, 2, 1][Math.floor(time / 92) % 8] : 0
  const swallow = time > 2400 && time < 2820 ? Math.round(Math.sin(((time - 2400) * Math.PI) / 420) * 3) : 0
  const sigh = stretch + swallow
  const head =
    23 -
    Math.floor(tier / 2) -
    extra -
    Number(breath === 3) -
    Math.round(waking * 3) -
    Math.min(stretch, off ? 4 : 1) +
    Number(puff === 2)
  const hx = face + Math.round(waking * 3)
  const belly = height + extra + Math.floor(stretch / 2)
  const cy = 65 - belly
  const tilt = Math.round(waking * 3)
  oval(cx, 62, rx + 9, 7, '#93c05e')
  oval(cx, 62, rx + 3, 6, '#719f5c')
  oval(cx, 59, rx, 7, '#578564')
  // Rear paw, shoulder and the reclining outline.
  oval(cx - rx + 7, cy - 7, 10, 8, line)
  oval(cx - rx + 7, cy - 7, 9, 7, blue)
  oval(cx, cy, rx, belly, line)
  oval(cx, cy - 1, rx - 1, belly - 1, shade)
  oval(cx, cy - 3, rx - 2, belly - 3, blue)
  oval(cx - 1, cy - 4 - breath, rx - 4, belly - 5, lit)
  oval(cx - 1, cy - 4 - breath, rx - 6, belly - 6, tan)
  oval(cx - 1, cy - 5 - breath, rx - 7, belly - 7, cream)
  oval(cx - 2, cy - 7 - breath, rx - 10, belly - 9, light)
  // The face lifts toward the handful. Ears stay tucked against the crown.
  for (const side of [-1, 1]) {
    const u = hx + side * (cheek - 4),
      v = head - (side === 1 ? 10 : 15) - Math.floor(tier / 3)
    const tip = side === 1 ? u + 7 : u + 3
    for (let j = 0; j <= 9; j++) {
      const a = tip - (side === 1 ? j : Math.floor(j / 2))
      box(a, v + j, j + 1, 1, line)
      if (j >= 3) box(a + 1, v + j, j - 1, 1, blue)
    }
  }
  oval(hx, head, cheek, 12 + Math.floor(tier / 2), line)
  oval(hx, head, cheek - 1, 11 + Math.floor(tier / 2), blue)
  oval(hx - 1, head + 1, cheek - 3, 8 + Math.floor(tier / 2), cream)
  oval(hx - 6, head - 1, 5 + tier, 5, light)
  oval(hx + 4, head + 1, 5 + tier, 5, light)
  box(hx - 3, head - 7, 5, 2, blue)
  box(hx - 2, head - 5, 3, 1, blue)
  box(hx - 1, head - 4, 1, 1, blue)
  const happy = (bite && time > 2420) || stretch > 0
  for (const d of [-1, 1]) {
    const x = hx - 1 + d * (5 + Math.floor(tier / 2)),
      y = head + (d === -1 ? -2 : 1)
    if (d === 1 && (stir || (bite && time > 340 && time < 1510))) {
      oval(x, y, 2, 2, line)
      box(x - 1, y - 1, 2, 1, '#ffffff')
    } else if (happy) {
      box(x - 2, y, 1, 1, line)
      box(x - 1, y - 1, 3, 1, line)
      box(x + 2, y, 1, 1, line)
    } else {
      box(x - 2, y - 1, 2, 1, line)
      box(x, y, 3, 1, line)
    }
    if (happy || chew) oval(x + d * 2, y + 3, 2 + puff, 1, '#efaa8a')
  }
  const mx = hx - 2,
    my = head + 4
  if (bite && time >= 1170 && time < 1850) {
    oval(mx, my, 5, 3, '#552b43')
    oval(mx, my + 1, 3, 1, '#ef8b79')
    box(mx - 3, my - 2, 1, 2, 'white')
    box(mx + 2, my - 2, 1, 2, 'white')
  } else {
    box(mx - 4, my - 1, 3, 1, line)
    box(mx - 1, my, 6, 1, line)
    if (happy) box(mx + 4, my - 1, 2, 1, line)
    if (chew) oval(mx, my, 2, 1, '#663944')
    box(mx - 3, my, 1, 1, 'white')
    box(mx + 3, my + 1, 1, 1, 'white')
  }
  // Hind feet retain a ground contact while the belly rises.
  for (const [a, base, r] of [
    [heel, 64, foot],
    [toe, 70, foot + 1],
  ]) {
    const b = base - r - 2
    oval(a, b, r + 1, r + 2, line)
    oval(a, b, r, r + 1, tan)
    oval(a, b - 1, r - 1, r, cream)
    oval(a - 1, b + 1, r - 3, r - 2, '#ac6456')
    oval(a - 2, b, r - 4, r - 3, '#cf836b')
    for (let i = -1; i <= 1; i++) {
      const x = a + i * Math.round(r * 0.55),
        y = b - r - 3 + Math.abs(i)
      box(x - 1, y, 3, 4, line)
      box(x, y, 1, 3, light)
      box(x - 1, y + 2, 2, 1, cream)
    }
  }
  if (swallow) oval(cx + 9, cy - 6, 6 + swallow, 4, '#fffdf0')
  // Sniff, reach, raise on a curved path, bite, chew and relax.
  const reach = ease((time - 320) / 490)
  const raise = ease((time - 850) / 730)
  const release = ease((time - 1660) / 680)
  const twitch = dream === 10 || dream === 11 || stir ? 3 : 0
  const handX = bite
    ? lerp(lerp(wrist, 131, reach), mx + 6, raise) -
      Math.round((mx + 6 - wrist) * release) +
      Math.round(Math.sin(raise * Math.PI) * 4)
    : wrist + stretch
  const handY = bite
    ? lerp(lerp(52, 56, reach), my + 5, raise) + Math.round((52 - my - 5) * release)
    : 52 - twitch - stretch * 3
  const elbowX = Math.round((handX + cx + rx - 6) / 2) + tilt + 2
  const elbowY = Math.round((handY + cy) / 2) + Math.round(waking * 5) - 2
  const plump = Math.floor((tier + 1) / 2)
  for (const [c, r] of [
    [line, 7],
    [shade, 6],
    [blue, 5],
  ] as const) {
    const offset = c === blue ? -1 : 0
    stroke(cx + rx - 11, cy - 3 + offset, elbowX, elbowY + offset, r + plump, c)
    stroke(elbowX, elbowY + offset, handX, handY + offset, r - 1 + plump, c)
    oval(handX, handY + offset, r + plump, r - 1 + plump, c)
  }
  box(elbowX - 3, elbowY - 4 - plump, 4, 1, lit)
  for (let i = -1; i <= 1; i++) {
    const x = handX + i * 3,
      y = handY + (bite && time > 730 && time < 1880 ? -4 - plump : 5 + plump) - Math.abs(i)
    box(x - 1, y, 2, 2, line)
    box(x - 1, y, 1, 2, light)
  }
  if (bite && meal && time > 790 && time < 1650) {
    const x = lerp(134, mx, raise) + Math.round(Math.sin(Math.PI * raise) * 6)
    const y = lerp(56, my, raise)
    berry(g, x, off + y, meal.before)
    if (meal.count > 1 && time < 1470) berry(g, x + 5, off + y + 2, meal.before + 1)
  }
  if (bite && time > 1720 && time < 2080)
    for (let i = 0; i < 3; i++) {
      box(
        mx + 7 + i * 2,
        my + Math.round((time - 1720) / 22) - i * 3,
        2,
        2,
        i === 1 ? '#de484a' : '#ffc561',
      )
    }
  if (happy) {
    const x = hx + 16,
      y = Math.max(4 - off, head - 9 - Math.floor((time - 2420) / 150))
    for (const [i, w] of [2, 3, 3, 2, 1, 0].entries()) box(x - w, y + i, w * 2 + 1, 1, '#ac354a')
    box(x, y, 1, 1, blue)
    box(x - 2, y + 1, 5, 2, '#ff6166')
    box(x - 1, y + 3, 3, 1, '#ff6166')
    box(x - 2, y + 1, 1, 1, '#ffdad0')
  } else if (!stir && (!bite || time < 300)) {
    for (let i = 0; i < 3; i++) {
      const age = (now + 9500 - i * 760) % (night ? 4900 : 9500)
      const x = off ? hx + 21 - Math.floor(age / 580) + i : hx + 22 + Math.floor(age / 260) + i * 2
      const y = head - 4 - Math.floor(age / 155)
      if (age > 3300 || y < 2 - off) continue
      const r = (age > 1450 ? 5 : 3) + Number(night)
      for (const dy of [1, 0]) {
        const c = night ? (dy ? line : '#f8f6df') : dy ? light : bite || age > 2900 ? lit : line
        box(x, y + dy, r, 1, c)
        box(x, y + dy + r - 1, r, 1, c)
        for (let j = 1; j < r - 1; j++) box(x + r - 1 - j, y + j + dy, 1, 1, c)
      }
    }
  }
}
