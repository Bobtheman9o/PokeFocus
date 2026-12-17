import type { Pose } from './clips'
import { pixels, type Point } from './pixels'
import { drawTile, brush, basket, type Surface } from './drawing'

// Dewbun is a single round forest hare. The ears curl outwards from a
// central rosette. Its downy tail and little back feet trail each bound.
const colors = [
  '000000',
  '202444',
  '344983',
  '3474b7',
  '48a9dc',
  '86ddfa',
  'bef4f6',
  'fff9e6',
  'c8dcec',
  '869cc8',
  '146059',
  '38a261',
  '8bd853',
  'e5fb84',
  'fb8f93',
  'ffcf48',
  'ffffff',
  '732e54',
  'ffa94e',
]
const ink = colors.map((c, i) =>
  i ? 0xff000000 | parseInt(c.slice(4) + c.slice(2, 4) + c.slice(0, 2), 16) : 0,
)
export function dewbun(pose: Pose, i: number, left = false, accent = 0, carry = false) {
  const onWall = pose === 'Climbing' || pose === 'Grabbing' || pose === 'Descending'
  const hanging = ['Hanging', 'Traversing', 'Looking down', 'Ceiling grab', 'Wall turn'].includes(pose)
  const happy = pose === 'Celebrating' || pose === 'Sparks'
  const ground = ['Walking', 'Running', 'Hopping'].includes(pose)
  const run = pose === 'Running',
    air = pose === 'Jumping' || pose === 'Hopping'
  const moving = onWall || ground || hanging || air
  const { out, box, oval, poly, stroke, flush, dot } = pixels(left || pose === 'Descending', ink)
  const beat = [0, 1, 2, 1, 0, -1, -2, -1][i % 8]
  const spring = [0, 2, 4, 5, 4, 1, 0, 0][i % 8]
  const stride = run ? [0, 2, 4, 4, 2, 0, -2, -4, -4, -2][i] : beat
  const landing = pose === 'Landing' ? [0, 1, 2, 3, 3, 2, 1, 0][i] : 0
  const dip = landing + (pose === 'Sitting' ? 2 : 0)
  const greet = accent === 3 || accent === 8,
    held = accent === 6
  const lift = held
    ? 4
    : happy || air || (accent === 8 && !onWall && !hanging)
      ? spring
      : run
        ? [1, 0, 1, 3, 3, 1, 0, 1, 2, 2][i]
        : ground
          ? Math.abs(beat)
          : Number(beat > 0)
  const cy = (hanging ? 25 : onWall ? 24 : 31) + dip - lift - (carry ? 3 : 0)
  const cx = onWall ? 29 : ground ? 24 : 23
  const rx = 14 + dip + (run ? 1 : 0),
    ry = 13 - dip
  const look = onWall ? 4 : ground ? 4 : pose === 'Looking' ? beat : 0
  const face = carry ? cx + 1 : cx + (accent === 7 ? beat : accent === 5 ? -2 : look)
  // Cloud tail, alternating contact feet, and back paws.
  const tx = onWall ? 10 : 7,
    ty = cy + 3 + beat
  for (const [x, y, r] of [
    [-2, 0, 4],
    [1, -3, 4],
    [4, 0, 5],
    [0, 2, 4],
  ])
    oval(tx + x, ty + y, r, r, 9)
  for (const [x, y, r] of [
    [-2, 0, 3],
    [1, -3, 3],
    [4, 0, 4],
    [0, 2, 3],
  ])
    oval(tx + x, ty + y - 1, r, r, 7)
  box(tx - 2, ty - 3, 3, 2, 16)
  box(tx, ty + 3, 4, 1, 8)
  flush()
  for (const d of [-1, 1]) {
    const x = onWall ? 40 : cx + d * (7 + stride),
      y = onWall
        ? cy + 9 + d * 4 + beat
        : Math.min(44, cy + (carry ? 16 : 13) - (moving && d * stride < 0 ? 2 : 0))
    oval(x, y, 4, 2, 2)
    oval(x, y - 1, 3, 2, 4)
    box(x - 2, y - 2, 3, 1, 6)
  }
  flush()
  // Leaves fold back on a run. Their dark veins meet the white blaze.
  for (const d of [-1, 1]) {
    const x = cx + d * 5,
      y = cy - 10
    const sway = pose === 'Ear twitch' ? beat * 2 : beat > 0 ? 1 : 0
    const ex = ground ? cx - 20 + (d > 0 ? 15 : 0) : x + d * (9 + sway)
    const ey = Math.max(
      2,
      y -
        (ground && d < 0 ? 6 : 11) +
        (d === 1 ? -1 : 1) +
        Math.abs(beat) +
        (held || accent === 4 || accent === 5 ? 4 + d * beat : 0),
    )
    const m = Math.round((x + ex) / 2),
      v = Math.round((y + ey) / 2)
    if (ground && d < 0) {
      poly(
        [
          [x + 2, y + 2],
          [x - 3, y - 5],
          [ex, ey - 2],
          [ex + 3, ey + 4],
          [x - 4, y + 3],
        ],
        10,
      )
      poly(
        [
          [x, y],
          [x - 5, y - 4],
          [ex + 1, ey - 1],
          [ex + 4, ey + 3],
        ],
        12,
      )
      stroke(ex + 4, ey + 1, x - 3, y, 0, 11)
      flush()
      continue
    }
    const leaf: Point[] = [
      [x - 4, y + 2],
      [m - 5, v],
      [ex, ey],
      [ex + 3, ey + 1],
      [m + 5, v - 2],
      [x + 5, y + 2],
    ]
    poly(leaf, 10)
    poly(
      [
        [x - 3, y],
        [m - 4, v],
        [ex + 1, ey + 1],
        [m + 4, v - 1],
        [x + 3, y],
      ],
      11,
    )
    stroke(m - 2, v, ex + 1, ey + 2, 1, 12)
    stroke(x, y, m, v, 0, 10)
    box(ex, ey + 1, 2, 1, 13)
    flush()
  }
  if (hanging) {
    for (const d of [-1, 1]) {
      const x = cx + d * 11 + beat,
        y = greet && d === -1 ? 17 + beat : pose === 'Traversing' && d * beat < 0 ? 6 : 3
      stroke(cx + d * 10, cy - 5, x, y, 2, 3)
      oval(x, y, 3, 2, 5)
      box(x - 2, y - 1, 4, 1, 7)
    }
    flush()
  }
  oval(cx, cy, rx, ry, 2)
  oval(cx, cy - 1, rx - 1, ry - 1, 3)
  oval(cx - 1, cy - 3, rx - 2, ry - 3, 4)
  oval(cx - 3, cy - 6, rx - 5, ry - 7, 5)
  oval(cx, cy - 4, rx - 4, ry - 6, 4)
  box(cx - 7, cy - ry + 3, 4, 1, 6)
  flush()
  const cheek = carry ? cy - 5 : cy + (pose === 'Looking down' ? 2 : 0)
  oval(cx, cy + 5, 9, Math.max(3, ry - 7), 8)
  oval(cx, cy + 4, 8, Math.max(3, ry - 7), 7)
  for (const d of [-1, 1]) {
    oval(face + d * 5, cheek + 1, carry ? 5 : 6, carry ? 5 : 6, 7)
    oval(face + d * 9, cheek + 3, 2, 1, 14)
    box(face + d * 9 - 1, cheek + 2, 2, 1, 16)
    const x = face + d * 5,
      y = cheek
    if (accent === 5) {
      box(x - 2, y, 5, 1, 1)
      dot(x + 2 * d, y - 1, 1)
      dot(x, y + 1, 1)
    } else if (happy || pose === 'Washing' || pose === 'Yawning' || accent === 4 || accent === 8) {
      box(x - 1, y - 1, 3, 1, 1)
      dot(x - 2, y, 1)
      dot(x + 2, y, 1)
    } else if (accent === 2 || (pose === 'Blinking' && i < 3) || (pose === 'Idle' && i === 6)) {
      box(x - 2, y, 4, 1, 1)
    } else {
      oval(x, y, 1, 2, 1)
      box(x - 1, y - 2, 2, 2, 16)
      dot(x + 1, y + 1, 3)
    }
  }
  box(face - 1, cheek + 1, 3, 1, 17)
  dot(face, cheek + 2, 17)
  if (happy || pose === 'Yawning' || held || accent === 7) {
    oval(face, cheek + 4, 2, 2, 17)
    box(face - 1, cheek + 4, 3, 2, 14)
  } else {
    dot(face - 1, cheek + 3, 1)
    dot(face + 1, cheek + 3, 1)
  }
  // Five petals surrounding a honey-coloured seed.
  const fx = cx - 9,
    fy = cy - 10
  for (const [x, y] of [
    [-2, 0],
    [0, -2],
    [2, 0],
    [-1, 2],
    [1, 2],
  ])
    oval(fx + x, fy + y, 1, 1, 7)
  oval(fx, fy, 1, 1, 18)
  dot(fx, fy - 1, 15)
  flush(0)
  if (!hanging && !carry)
    for (const d of [-1, 1]) {
      const wash = pose === 'Washing'
      const waving = greet && d === -1 && i > 0 && i < 7
      const x = waving
        ? cx - 16 + beat
        : onWall
          ? 43
          : wash
            ? cx + d * 5
            : happy
              ? cx + d * 15
              : cx + d * 10 + stride
      const y = waving
        ? cy - 3 + beat * 2
        : held
          ? cy + 11
          : onWall
            ? cy + d * 6 + beat
            : wash
              ? cy + beat + 1
              : happy
                ? cy - 1 - beat
                : cy + 7 + (ground ? d * beat : 0)
      const brace = onWall && !waving
      stroke(cx + (brace ? 11 : d * 10), cy + (brace ? d * 4 : 6), x, y, 2, 3)
      oval(x, y, 3, 2, 4)
      box(x - 2, y - 1, 3, 1, 6)
      flush()
    }
  if (happy || pose === 'Perking up') {
    for (const [x, y] of [
      [5, 13 + beat],
      [42, 12 - beat],
      [38, 4 + Math.abs(beat)],
    ]) {
      box(x - 2, y, 5, 1, 15)
      box(x, y - 2, 1, 5, 15)
      dot(x, y, 16)
    }
    flush(0)
  }
  return out
}

export function carryDewbun(
  g: Surface,
  x: number,
  floor: number,
  key: number,
  walk: boolean,
  count: number,
  first: number,
) {
  const lift = walk ? [1, 2, 3, 2][key % 4] : [0, 0, 0, 0, 1, 1, 2, 3, 2][key]
  const holding = walk || key >= 2
  const dx = walk ? -12 : [0, -5, -10, -12, -12, -12, -12, -12, -12][key]
  const frame = walk ? key % 8 : key
  drawTile(g, x - 23 + dx, floor - 47, 'dewbun:carry:' + Number(walk) + ':' + frame, () =>
    dewbun(walk ? 'Walking' : key < 2 ? 'Landing' : 'Idle', key % 8, true, 0, holding),
  )
  const { box, oval, line } = brush(g, x, floor)
  const bx = -17
  const sway = walk ? Math.round(Math.sin((key * Math.PI) / 4)) : 0
  basket(g, x + bx, floor - lift, count, first, sway)
  if (!holding) return
  for (const d of [-1, 1]) {
    const a = bx - sway + 6 * d,
      b = -15 - lift
    line(a + 3 * d, b + 3, a, b, 3, '#202444')
    line(a + 3 * d, b + 3, a, b, 2, '#3474b7')
    line(a + 3 * d, b + 2, a, b - 1, 1, '#48a9dc')
    oval(a, b, 2, 2, '#48a9dc')
    box(a - 1, b - 1, 3, 1, '#bef4f6')
  }
}
