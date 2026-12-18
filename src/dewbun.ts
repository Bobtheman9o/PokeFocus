import { clasp } from './grips'
import { patch, stride as gait, surfacePose } from './anatomy'
import { bunnyClimb } from './wallArt'
import type { Pose } from './clips'
import { pixels, type Point } from './pixels'
import { drawTile, basket, type Surface } from './drawing'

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
  const turn = surfacePose(pose, i, left)
  if (turn) return bunnyClimb(pixels(false, ink), pose, i, turn, accent)
  const happy = pose === 'Celebrating' || pose === 'Sparks'
  const ground = ['Walking', 'Running', 'Hopping'].includes(pose)
  const run = pose === 'Running',
    air = pose === 'Jumping' || pose === 'Hopping'
  const p = pixels(left, ink)
  const { out, box, oval, poly, stroke, flush, dot } = p
  const beat = [0, 1, 2, 1, 0, -1, -2, -1][i % 8]
  const spring = [0, 2, 4, 5, 4, 1, 0, 0][i % 8]
  const landing = pose === 'Landing' ? [0, 1, 2, 3, 3, 2, 1, 0][i] : 0
  const dip = landing + (pose === 'Sitting' ? 2 : 0)
  const greet = accent === 3 || accent === 8,
    held = accent === 6
  const lift = held
    ? 4
    : happy || air || accent === 8
      ? spring
      : run
        ? [1, 0, 1, 3, 3, 1, 0, 1, 2, 2][i]
        : ground
          ? Math.abs(beat)
          : Number(beat > 0)
  const cy = 31 + dip - lift - (carry ? 3 : 0)
  const cx = ground ? 24 : 23
  const rx = 14 + dip + (run ? 1 : 0),
    ry = 13 - dip
  const look = ground ? 4 : pose === 'Looking' ? beat : 0
  const face = carry ? cx + 1 : cx + (accent === 7 ? beat : accent === 5 ? -2 : look)
  // Cloud tail, alternating contact feet, and back paws.
  const tx = 7,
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
    const { dx, up } = gait(i, d === 1, run)
    const x = cx + d * 7 + (ground ? dx : 0)
    const y = ground && !air ? 46 - up : held || happy || air || accent === 8 ? Math.min(46, cy + 15) : 46
    patch(p, x - 4, y - 8, [
      '..33333',
      '.3444443',
      '.3455443',
      '344444443',
      '344445554',
      '3455566644',
      '3444444443',
      '2334334332',
      '.22222222',
    ])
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
  oval(cx, cy, rx, ry, 2)
  oval(cx, cy - 1, rx - 1, ry - 1, 3)
  oval(cx - 1, cy - 3, rx - 2, ry - 3, 4)
  oval(cx - 3, cy - 6, rx - 5, ry - 7, 5)
  oval(cx, cy - 4, rx - 4, ry - 6, 4)
  box(cx - 7, cy - ry + 3, 4, 1, 6)
  flush()
  const cheek = carry ? cy - 7 : cy + (pose === 'Looking down' ? 2 : 0)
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

  if (!carry)
    for (const d of [-1, 1]) {
      const wash = pose === 'Washing'
      const wave = happy || (greet && d === -1 && i > 0 && i < 7)
      const x = cx + d * (wash ? 4 : wave ? 10 : accent === 5 ? 5 : 8)
      const y = cy + (wave ? beat * d : wash ? beat + 2 : held ? 9 : 6 + (ground ? Math.sign(beat) * d : 0))
      const pad = wave
        ? ['.....55', '...55665', '..554455', '.5444444', '44444443', '3444433', '.3333']
        : ['..5555', '.566665', '55655445', '54444444', '34444443', '33433433', '.233332']
      patch(p, x - (wave ? 1 : 3) * d, y - 3, pad, d)
      flush(wave ? 1 : 2)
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
    flush(0, true)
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
    dewbun(walk ? 'Walking' : 'Idle', key % 8, true, 0, holding),
  )
  const sway = walk ? Math.round(Math.sin((key * Math.PI) / 4)) : 0
  basket(g, x - 17, floor - lift, count, first, sway)
  if (holding) for (const d of [-1, 1]) clasp(g, 'dewbun', x - 17 - sway + d * 6, floor - lift - 16, d)
}
