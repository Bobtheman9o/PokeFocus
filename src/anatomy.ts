import type { Pose } from './clips'
import type { Ink } from './pixels'

// Each row is a cutout in local pixel space. 0 is transparent. Mirroring
// happens around the attachment, not the centre of a changing bounding box.
export function patch(p: Ink, x: number, y: number, rows: string[], dir = 1, tones?: number[]) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const n = Number.parseInt(row[i], 20)
      if (n) p.dot(x + i * dir, y + j, tones?.[n] ?? n)
    }
  })
}

// The travel clock covers 16 pixels per walk, 40 per run. A planted
// foot retreats exactly the distance travelled until the heel lifts.
export function stride(i: number, opposite: boolean, fast = false) {
  const n = fast ? 10 : 8
  const t = (i + (opposite ? n / 2 : 0)) % n
  return {
    dx: (fast ? [4, 0, -4, -6, -5, -3, -1, 2, 5, 6] : [4, 2, 0, -2, -4, -3, 0, 3])[t],
    up: (fast ? [0, 0, 0, 2, 4, 5, 5, 4, 3, 1] : [0, 0, 0, 0, 0, 2, 3, 2])[t],
  }
}

export function surfacePose(pose: Pose, i: number, left = false) {
  switch (pose) {
    case 'Jumping':
      return [0, 0, 0, 0, 0, 1, 2, 3][i]
    case 'Landing':
      return [12, 13, 14, 15, 0, 0, 0, 0][i]
    case 'Grabbing':
      return left ? 12 : 4
    case 'Climbing':
      return 4
    case 'Ceiling grab':
      return [4, 4, 5, 6, 6, 7, 8, 8][i]
    case 'Hanging':
    case 'Traversing':
    case 'Looking down':
      return 8
    case 'Wall turn':
      return [8, 8, 9, 10, 10, 11, 12, 12][i]
    case 'Descending':
      return 12
    default:
      return 0
  }
}

// Contact columns on the local underside. Alternate opposing diagonals.
// In a rest both pads stay put, the rib cage continues to breathe.
export function plant(pose: Pose, i: number, other: boolean) {
  const roof = pose === 'Traversing'
  const moving = roof || pose === 'Climbing' || pose === 'Descending'
  const j = (i + (other ? (roof ? 5 : 4) : 0)) % (roof ? 10 : 8)
  const dx = roof ? [4, 2, 1, -1, -2, -4, -3, 0, 3, 5] : [5, 2, 0, -2, -5, -3, 0, 4]
  const up = roof ? [0, 0, 0, 0, 0, 0, 2, 4, 4, 2] : [0, 0, 0, 0, 0, 2, 4, 2]
  return { dx: moving ? dx[j] : 0, up: moving ? up[j] : 0 }
}

// Quarter turns are exact pixel permutations. During the three in-between
// angles, tuck into a ball and pivot the weight around the outside pad.
// Snap the rotated contour to the adjacent edges at the top corners.
export function orient(tile: Uint32Array, turn: number) {
  if (!turn) return tile
  const out = new Uint32Array(2304)
  if (turn % 4 === 0) {
    for (let j = 0; j < 2304; j++) {
      const x = j % 48,
        y = Math.floor(j / 48)
      out[turn === 4 ? (47 - x) * 48 + y : turn === 8 ? 2303 - j : x * 48 + 47 - y] = tile[j]
    }
    return out
  }
  const a = (turn * Math.PI) / 8,
    c = Math.cos(a),
    s = Math.sin(a)
  let minX = 0,
    maxX = 0,
    minY = 0,
    maxY = 0
  for (let j = 0; j < 2304; j++)
    if (tile[j]) {
      const x = (j % 48) - 23.5,
        y = Math.floor(j / 48) - 23.5
      const u = x * c + y * s,
        v = y * c - x * s
      minX = Math.min(minX, u)
      maxX = Math.max(maxX, u)
      minY = Math.min(minY, v)
      maxY = Math.max(maxY, v)
    }
  const dx = turn < 8 ? 23.5 - maxX : -23.5 - minX
  const dy = turn > 4 && turn < 12 ? -23.5 - minY : Math.min(23.5 - maxY, Math.max(-23.5 - minY, 0))
  for (let j = 0; j < 2304; j++) {
    const u = (j % 48) - 23.5 - dx,
      v = Math.floor(j / 48) - 23.5 - dy
    const x = Math.round(23.5 + u * c - v * s),
      y = Math.round(23.5 + v * c + u * s)
    if (x >= 0 && x < 48 && y >= 0 && y < 48) out[j] = tile[y * 48 + x]
  }
  return out
}

const pads = {
  pika: [
    '..33333',
    '..344443',
    '.3455544',
    '.3454444',
    '.3444443',
    '.344443',
    '..34443',
    '..34443',
    '..34444',
    '..345443',
    '..344443',
    '...3333',
  ],
  bunny: [
    '..33333',
    '.3444443',
    '34555544',
    '35544444',
    '34444443',
    '.344443',
    '.344443',
    '34455443',
    '34566554',
    '35555554',
    '34434443',
    '.332333',
  ],
  turtle: [
    '...33333',
    '..3445544',
    '.34555554',
    '345555544',
    '345555443',
    '34555443',
    '.3444443',
    '.3445544',
    '345555554',
    '3555555544',
    '3455445444',
    '.33433343',
  ],
  ember: [
    '...3333',
    '..344444',
    '.3455554',
    '34544443',
    '3444443',
    '.344443',
    '.34443',
    '..34443',
    '.345444',
    '34444443',
    '33433433',
    '.6..6.6',
  ],
}
export type Pad = keyof typeof pads
export const electric = [0, 1, 5, 3, 2, 7, 8]
// Shear the first rows into the shoulder while the sole is planted.
// A lifted paw folds at the wrist and exposes its shaded underside.
export function grip(
  p: Ink,
  kind: Pad,
  root: number,
  near: boolean,
  pose: Pose,
  i: number,
  other: boolean,
  bob: number,
  tuck = false,
) {
  const { dx, up } = plant(pose, i, other)
  const rows = pads[kind]
  const end = root + dx,
    bottom = 46 - up - (tuck ? 3 : 0)
  const top = 35 + bob - (kind === 'bunny' ? 0 : 1)
  const colors =
    kind === 'pika' ? (near ? electric : [0, 1, 5, 4, 3, 2, 7]) : near ? undefined : [0, 1, 2, 2, 3, 4, 5]
  for (let j = top; j <= bottom; j++) {
    const k = Math.round((11 * (j - top)) / (bottom - top))
    const bend = k < 3 ? 0 : k < 8 ? -1 : 0
    const x = root + Math.round((end - root) * Math.min(1, (2 + k) / 10)) + bend
    patch(p, x - 4, j, [rows[k]], 1, colors)
  }
  if (kind === 'turtle' && near) {
    p.dot(end + 3, bottom - 1, 11)
    p.dot(end, bottom, 11)
  }
  p.flush()
}

// A forepaw can cup the belly, wipe the cheek, flare out, or relax.
// Highlights follow the upper plane and the inner edge is only a shadow.
const shapes = {
  rest: ['..4444', '.455544', '4554444', '44444443', '44444443', '3444443', '344443', '.3433'],
  curl: ['..44444', '.4555444', '45544444', '54444443', '44444433', '434433', '.333'],
  wash: ['.34443', '3455544', '3554444', '34444443', '.3444443', '..344443', '...34443', '....333'],
  wave: [
    '......444',
    '.....45544',
    '....455544',
    '....444443',
    '..44444443',
    '.45544443',
    '45444443',
    '4444443',
    '344443',
    '.333',
  ],
  reach: ['....44444', '..44555544', '.455444444', '4544444443', '444444443', '34444433', '.33333'],
  down: ['.4444', '455544', '454444', '4444443', '3444443', '3444443', '.344443', '.34443', '..343'],
}
const claws = {
  rest: ['.444', '45544', '454444', '444444', '3444433', '.344443', '..3433', '..6.6'],
  curl: ['..44444', '.4555444', '45444443', '4444443', '434433', '6.63'],
  wash: ['..6.6', '.44444', '455544', '344444', '.344443', '..34443', '...343'],
  wave: [
    '.....6.6',
    '....44444',
    '....45544',
    '....44443',
    '..4444443',
    '.4554443',
    '4544443',
    '444443',
    '34433',
  ],
  reach: ['.....4446', '...445554', '..45444446', '.54444443', '444444336', '344433', '.33'],
  down: ['.444', '45544', '454444', '444443', '344443', '.34443', '.34443', '..343', '..6.6'],
}
export type Arm = keyof typeof shapes
export function arm(
  p: Ink,
  kind: 'pika' | 'turtle' | 'ember',
  style: Arm,
  x: number,
  y: number,
  d: number,
  far = false,
) {
  const rows = kind === 'ember' ? claws[style] : shapes[style]
  const up = style === 'wash' || style === 'wave'
  const inward = style === 'curl' || style === 'rest' || style === 'wash'
  const dir = inward ? -d : d
  const origin = x - (inward ? rows[2].length - 3 : 1) * dir
  const top = y - (up ? rows.length - 3 : 2)
  const tones =
    kind === 'pika'
      ? electric
      : far
        ? [0, 1, 2, 2, 3, 4, 6]
        : kind === 'turtle'
          ? [0, 1, 2, 3, 5, 6, 6]
          : undefined
  patch(p, origin, top, rows, dir, tones)
  p.flush(inward ? (kind === 'pika' ? 4 : 2) : 1)
  // Lose the shoulder seam inside the coat.
  if (!inward || kind === 'pika') {
    p.box(x - d - 1, y - 1, 3, 3, tones?.[4] ?? 4)
    p.flush(0)
  }
}
