import { pixels, type Ink, type Point } from './pixels'
import type { Pose } from './clips'

// Colour slots shared by the six hand-drawn companions. Each coat has an
// outline, deep shade, midtone, base, light and highlight, in that order.
const coats = {
  squirtle: '222c49 2a557e 478db0 76c8dd 9fe0eb d3f9f8',
  charmander: '442437 a84028 dd5424 ff893c ffaf57 ffda91',
  bulbasaur: '19334a 145065 207788 53bcb9 81dcd0 b6f6da',
  snivy: '203632 16603b 2f9545 61c446 98de49 d7f880',
  popplio: '182340 182f65 204997 2968b9 478dda 7dbaef',
  mew: '562e51 a9446b d96793 f59eb4 ffd0d8 fff0e8',
}
export type FriendId = keyof typeof coats
// 7–11 belly, mouth and glint. 12–13 iris. 14–18 shell, bulb, ruff or tail.
const trim: Record<FriendId, string> = {
  squirtle: '8b3022 eb7539 723322 ac5023 d87d34 f6ab46 e1d7bc',
  charmander: '055769 0fc7b6 c53424 f44b24 ff9021 ffdb3d fff7a0',
  bulbasaur: '992236 ff4141 174c39 297944 57ab43 94d24a cde861',
  snivy: '9c331d f78b22 b65d25 ed9c23 ffdb33 fff58a fffad7',
  popplio: '254272 6fc2dc 27567f 238fae 4bcbda 9df3ec e63773',
  mew: '1947a0 4d97ff 87409b ab79d5 d592eb a2eaff e9fff7',
}
const palettes = new Map<FriendId, number[]>()
function palette(id: FriendId) {
  let row = palettes.get(id)
  if (!row) {
    row = ('000000 ' + coats[id] + ' fff1ba e4b963 74243e ff6575 fffefa ' + trim[id])
      .split(' ')
      .map((c) => (parseInt(c.slice(4) + c.slice(2, 4) + c.slice(0, 2), 16) | 0xff000000) >>> 0)
    palettes.set(id, row)
  }
  return row
}
export type Motion = ReturnType<typeof motion>
export function motion(id: FriendId, pose: Pose, i: number, flip: boolean, accent: number, carry = false) {
  const run = pose === 'Running',
    walk = pose === 'Walking' || run
  const grab = pose === 'Grabbing',
    down = pose === 'Descending'
  const turn = pose === 'Wall turn',
    corner = turn || pose === 'Ceiling grab'
  const transfer = corner ? (turn ? 7 - i : i) : 8
  const wall = grab || down || pose === 'Climbing' || transfer < 3
  const roof = pose === 'Traversing' || pose === 'Hanging' || pose === 'Looking down' || (corner && !wall)
  const happy = pose === 'Celebrating' || pose === 'Sparks'
  const wash = pose === 'Washing',
    yawn = pose === 'Yawning'
  const greet = accent === 3 || accent === 8
  const held = accent === 6
  const leap =
    pose === 'Jumping' || pose === 'Hopping' || pose === 'Celebrating' || (accent === 8 && !roof && !wall)
  const beat =
    run || pose === 'Traversing' ? [0, 1, 2, 2, 1, 0, -1, -2, -2, -1][i] : [0, 1, 2, 1, 0, -1, -2, -1][i]
  const moving = walk || wall || pose === 'Traversing'
  const step = moving ? beat * (run ? 2 : 1) : 0
  const rise = leap
    ? [0, 0, 2, 4, 5, 4, 2, 0][i]
    : run
      ? [0, 0, 1, 2, 2, 0, 0, 1, 2, 2][i]
      : walk
        ? Math.abs(beat) >> 1
        : 0
  const dip =
    pose === 'Sitting' ? 3 : pose === 'Landing' ? [0, 0, 1, 2, 3, 2, 1, 0][i] : yawn ? Math.abs(beat) : 0
  const sway = pose === 'Tail flick' ? 2 * beat : beat
  const bob = !walk && !leap && beat > 0 ? 1 : 0
  const head = pose === 'Looking down' ? 2 : pose === 'Perking up' ? 3 - i : 0
  const eye =
    held || accent === 5 || accent === 7
      ? 'react'
      : happy || wash || accent === 4 || accent === 8 || (accent === 3 && i === 4)
        ? 'smile'
        : accent === 2 || yawn || (pose === 'Idle' && i === 6) || (pose === 'Blinking' && i < 3)
          ? 'blink'
          : 'open'
  const look = accent === 5 ? -2 : pose === 'Looking' || accent === 7 || held ? beat : 0
  const x = wall
    ? (id === 'bulbasaur' || id === 'snivy' ? 20 : 24) + Math.sign(beat)
    : roof
      ? 22 + Math.sign(beat)
      : 23
  const y =
    (roof ? (id === 'snivy' || id === 'bulbasaur' ? 35 : 32) + Math.sign(beat) : wall ? 32 : 34) +
    Math.min(2, dip) -
    rise -
    (held && !leap ? 4 : 0)
  const yHead = y + bob + head + (run ? 2 : 0) - (carry ? 3 : 0)
  const twitch = accent === 4 || held ? beat + 2 : pose === 'Ear twitch' ? beat : accent === 1 ? 2 : 0
  const mirror =
    flip ||
    turn ||
    down ||
    (corner && !wall) ||
    pose === 'Traversing' ||
    pose === 'Looking down' ||
    pose === 'Hanging' ||
    (pose === 'Landing' && i < 4)
  const pen = pixels(id === 'charmander' || id === 'squirtle' ? flip && !grab : mirror, palette(id))
  return {
    accent,
    greet,
    held,
    id,
    pen,
    i,
    x,
    y,
    yHead,
    beat,
    step,
    rise,
    look,
    sway,
    twitch,
    eye,
    run,
    walk,
    moving,
    wall,
    roof,
    happy,
    wash,
    yawn,
    leap,
    carry,
    transfer,
    pose,
  }
}

// Place a part in local coordinates so the same drawing can nod or stride.
export function at(p: Ink, x: number, y: number) {
  return {
    oval: (a: number, b: number, w: number, h: number, c: number) => p.oval(x + a, y + b, w, h, c),
    box: (a: number, b: number, w: number, h: number, c: number) => p.box(x + a, y + b, w, h, c),
    dot: (a: number, b: number, c: number) => p.dot(x + a, y + b, c),
    line: (a: number, b: number, u: number, v: number, r: number, c: number) =>
      p.stroke(x + a, y + b, x + u, y + v, r, c),
    poly: (c: number, ...points: Point[]) =>
      p.poly(
        points.map(([a, b]) => [x + a, y + b]),
        c,
      ),
    flush: p.flush,
  }
}

export function eye(m: Motion, x: number, y: number, width = 2, height = 4) {
  const { box, oval, dot } = at(m.pen, x, y)
  if (m.accent === 5) {
    box(-width, 0, width * 2 + 1, 1, 1)
    box(0, 1, 2, 1, 1)
    box(-width, -1, 2, 1, 1)
    dot(-width, -2, 1)
    return
  }
  if (m.held || m.accent === 7) {
    oval(0, 0, width, height, 11)
    oval(0, 0, Math.max(1, width - 1), 2, 1)
    dot(0, -1, 11)
    return
  }
  if (m.eye !== 'open') {
    const arc = m.eye === 'smile' ? 1 : 0
    box(-width + 1, -arc, width * 2 - 1, 1, 1)
    dot(-width, 0, 1)
    dot(width, 0, 1)
    if (arc) box(-width + 1, 0, width * 2 - 1, 1, 1)
    return
  }
  oval(0, 0, width, height, 1)
  box(-width + 1, 1, 2 * width - 1, height - 1, 12)
  box(-width + 1, height - 2, width, 2, 13)
  box(0, -height + 1, width === 1 ? 1 : 2, 2, 11)
  if (width >= 2) dot(-1, -height + 2, 11)
  if (width >= 3) {
    box(-width, -1, 1, 3, 11)
    dot(-width + 1, 2, 11)
  }
}
export function smile(m: Motion, x: number, y: number, w = 3) {
  const { box, dot, oval } = at(m.pen, x, y)
  if (m.happy || m.yawn) {
    oval(0, 0, w, m.yawn ? 3 : 2, 9)
    box(1 - w, 0, 2 * w - 1, 2, 10)
  } else {
    box(-w + 1, 0, w * 2 - 1, 1, 1)
    dot(-w, -1, 1)
    dot(w, -1, 1)
  }
}
export function glints(m: Motion) {
  const { box, dot, flush } = m.pen
  if (m.happy || m.pose === 'Perking up') {
    for (const [x, y] of [
      [6, 13 - m.beat],
      [42, 8 + m.beat],
      [12, 5 + m.beat],
    ]) {
      const c = m.id === 'mew' ? 17 : 8
      box(x - 2, y, 5, 1, c)
      box(x, y - 2, 1, 5, c)
      dot(x, y, 11)
    }
    flush(0, true)
  }
  return m.pen.out
}
