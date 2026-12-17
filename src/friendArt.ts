import { at, glints, motion, type FriendId, type Motion } from './friendPixels'
import { kitten, lizard, seal, serpent, sprout, turtle } from './friendFaces'
import { drawTile, basket, brush, spark, type Surface } from './drawing'
import type { Pose } from './clips'

// Movement is articulated on the 48-pixel stage. Contacts on walls use
// shorter strides than the feet on grass and alternate ahead of the chest.
function feet(m: Motion, spread = 6, size = 4) {
  const { x, y, wall, step, leap, floor, pen: p } = m
  for (const d of [1, -1]) {
    const a = wall ? 42 : m.held ? x + d * (spread - 2) - m.beat : x + d * (spread + step)
    const b = wall
      ? y + 8 + d * 3 - d * step
      : m.held
        ? 42 + d * Math.sign(m.beat)
        : floor - 2 - (d * step < 0 ? 2 : 0)
    const u = wall ? x + 5 : x + d * spread
    const c = m.id === 'snivy' ? 7 : 4
    p.stroke(u, y + 4, a, b - 1, size - 1, d > 0 ? 3 : 4)
    p.oval(a, b, size, 2, d > 0 ? 2 : 3)
    p.oval(a + 1, b - 1, size - 1, 2, c)
    p.box(a, b - 2, size - 1, 1, leap ? 6 : 5)
    if (m.id === 'charmander' || m.id === 'squirtle') {
      p.dot(a + size, b, 11)
      p.dot(a + size - 2, b + 1, 11)
    }
    p.flush()
  }
}

function paws(m: Motion, shoulder = 6) {
  if (m.carry) return
  const { x, y, roof, wall, step, happy, wash, beat, pen: p } = m
  for (const d of [1, -1]) {
    const paddle = m.id === 'popplio',
      leaf = m.id === 'snivy'
    const u = x + d * shoulder,
      v = y - 3
    let a = u + d * (happy ? 7 : 4) - step * d,
      b = v + (happy ? -6 - beat : 3 + beat * d)
    if (paddle) {
      a = u + d * (happy ? 9 : 7)
      b = happy ? v - 8 + beat : m.floor - 2 - (d * step < 0 ? 4 : 0)
    }
    if (wash) {
      a = x + 4 + d * 4
      b = v - 6 + beat
    }
    if (wall) {
      a = paddle ? 43 : 44
      b = y - 4 + d * 6 + step * d
    }
    if (m.greet && d === -1 && m.i > 0 && m.i < 7) {
      a = x - 14 + beat
      b = v - 4 - 2 * Math.abs(beat)
      p.stroke(u, v, a, b, 2, 4)
    } else if (m.held || (m.accent === 5 && !wall && !roof)) {
      a = m.held ? u + d * 2 - beat : x - d
      b = v + (m.held ? 8 : 4 + d)
      p.stroke(u, v, a, b, 2, 4)
    } else if (roof) {
      a = x + d * 14 + step
      b = 3 + (d * step < 0 ? 4 : 0)
      p.stroke(u, v, a, v - 8, 2, 3)
      p.stroke(a, v - 8, a, b, 2, 3)
      p.stroke(a, v - 10, a, b, 1, 4)
    } else {
      p.stroke(wall ? x + 8 : u, v, a, b, leaf ? 1 : 2, d === 1 ? 3 : 4)
      if (!leaf) p.stroke(wall ? x + 9 : u, v - 1, a, b - 1, 1, d === 1 ? 4 : 5)
    }
    p.oval(a, b, paddle ? 3 : 2, 2, 3)
    p.oval(a, b - 1, paddle ? 3 : 2, 1, 4)
    p.box(a - 1, b - 2, 2, 1, 5)
    if (paddle) {
      p.box(a - 2, b, 1, 2, 5)
      p.box(a + 1, b, 1, 2, 5)
    }
    p.flush()
  }
}

function squirtle(m: Motion) {
  const { x, y, yHead, look, sway, pen: p } = m
  const { oval, box, line, flush } = at(p, x, y)
  // Spiral tail.
  const tx = 7,
    ty = y + sway + 1
  p.stroke(x - 6, y + 3, tx + 2, ty + 4, 3, 3)
  p.oval(tx, ty, 5, 6, 3)
  p.oval(tx, ty - 1, 5, 5, 4)
  p.oval(tx, ty - 2, 4, 4, 5)
  p.box(tx - 2, ty - 5, 4, 1, 6)
  p.stroke(tx - 2, ty + 2, tx + 1, ty + 2, 0, 2)
  p.box(tx - 3, ty - 1, 1, 3, 2)
  p.box(tx - 2, ty - 2, 3, 1, 2)
  p.dot(tx + 1, ty - 1, 2)
  flush()
  feet(m)
  oval(-3, -1, 11, 10, 14)
  oval(-4, -2, 10, 9, 15)
  oval(-6, -4, 7, 6, 16)
  line(-11, -9, -8, -2, 0, 14)
  line(-8, -2, -13, 1, 0, 14)
  line(-8, -2, -4, -1, 0, 14)
  box(-11, -6, 2, 2, 17)
  oval(-1, 0, 10, 10, 18)
  oval(0, 0, 10, 9, 11)
  flush()
  oval(2, 0, 9, 9, 8)
  oval(3, -1, 8, 8, 7)
  box(-5, -1, 15, 1, 8)
  box(-3, 4, 12, 1, 8)
  box(4, -6, 1, 5, 8)
  box(2, 0, 1, 4, 8)
  box(4, 5, 1, 3, 8)
  flush()
  if (m.roof || m.wall || m.happy) paws(m)
  turtle(m, x + 4 + look, yHead - 15)
  if (!m.roof && !m.wall && !m.happy) paws(m)
}

function charmander(m: Motion) {
  const { x, y, yHead, look, beat, pen: p } = m
  const { oval, box, flush } = at(p, x, y)
  const t = 7 + (m.beat > 0 ? 1 : 0),
    h = y - 6 + m.sway
  p.stroke(x - 4, y + 3, x - 10, y + 3, 4, 3)
  p.stroke(x - 10, y + 4, t, y + 1, 3, 3)
  p.stroke(t, y + 1, t, h, 2, 4)
  p.stroke(x - 10, y + 5, t, y + 2, 1, 8)
  p.stroke(t + 1, y + 1, t + 1, h, 0, 7)
  p.stroke(x - 5, y + 2, t + 1, y + 1, 1, 4)
  flush()
  // Three tongues of flame lean back into the wind.
  const f = at(p, t, h - 3)
  f.poly(
    14,
    [-5, 1],
    [-5, -4],
    [-3, -2],
    [-2, -7 + beat],
    [0, -5],
    [3, -10 + beat],
    [3, -3],
    [5, -5],
    [5, 2],
  )
  f.oval(0, 0, 5, 5, 15)
  f.poly(16, [-4, 2], [-3, -4], [-1, -1], [2, -7 + beat], [2, -2], [4, 2], [1, 5])
  f.oval(0, 1, 3, 3, 17)
  f.line(0, 1, 1, -2, 0, 18)
  f.box(-1, 1, 2, 3, 18)
  flush(14)
  if (beat > 0) p.dot(t - 4, h - 11, 16)
  flush(0)
  feet(m)
  oval(0, 0, 10, 10, 3)
  oval(0, -2, 9, 10, 4)
  oval(3, 0, 7, 9, 8)
  oval(4, -1, 6, 8, 7)
  oval(-6, 4, 5, 4, 3)
  oval(-6, 3, 4, 4, 4)
  box(-8, 1, 3, 2, 5)
  flush()
  if (m.roof || m.wall || m.happy) paws(m)
  lizard(m, x + 4 + look + (m.run ? 2 : 0), yHead - 15)
  if (!m.roof && !m.wall && !m.happy) paws(m)
}

function snivy(m: Motion) {
  const { x, y, look, yHead, pen: p } = m
  const { oval, poly, line, flush } = at(p, x, y)
  const tail = at(p, 10, y - 9 + m.sway)
  p.stroke(x - 3, y + 1, 13, y + 1, 4, 3)
  p.stroke(13, y + 1, 9, y - 5 + m.sway, 3, 4)
  p.stroke(x - 3, y + 4, 12, y + 4, 1, 7)
  p.stroke(12, y + 4, 7, y - 3 + m.sway, 1, 7)
  flush()
  tail.poly(2, [1, 5], [-5, 2], [-9, -9], [-3, -6], [-2, -16], [3, -7], [7, -11], [6, -1])
  tail.poly(4, [1, 4], [-5, 0], [-8, -7], [-2, -4], [-2, -14], [3, -5], [6, -9], [5, -1])
  tail.poly(5, [0, 3], [-1, -12], [2, -5], [1, 0])
  tail.line(0, 1, -1, -6, 0, 3)
  flush()
  feet(m, 4, 3)
  oval(0, 1, 7, 8, 3)
  oval(1, 0, 6, 8, 4)
  line(3, 0, 6, -10, 4, 4)
  line(4, 4, 8, -7, 3, 7)
  oval(3, 3, 5, 5, 7)
  poly(15, [5, -4], [-6, -14], [-9, -15], [-7, -6], [-2, -4], [2, 1])
  poly(16, [4, -5], [-7, -13], [-5, -7], [-1, -6], [2, -1])
  line(-5, -10, 0, -6, 0, 17)
  flush()
  if (m.roof || m.wall || m.happy) paws(m, 5)
  serpent(m, Math.min(31, x + 5 + look), yHead - 16)
  if (!m.roof && !m.wall && !m.happy) paws(m, 5)
}
function bulbasaur(m: Motion) {
  const { x, y, beat, pen: p, wall, roof, step, carry } = m
  const { oval, line, box, flush } = at(p, x, y)
  const lift = carry ? 7 : 0
  for (const d of [1, -1]) {
    for (const front of [false, true]) {
      const s = front ? 1 : -1
      const a = wall ? 42 : x + s * 9 + d * 3 + s * step * d
      const b = wall
        ? y + s * 6 + d * 3 - step * d
        : m.floor - 2 - (d * s * step < 0 ? 3 : 0) - (front && d > 0 && m.greet ? 5 + beat : 0)
      p.stroke(x + s * 7 + d * 2, y + 2, a, b - 1, 3, d > 0 ? 3 : 4)
      p.oval(a, b, 3, 2, 3)
      p.box(a - 2, b - 2, 5, 3, d > 0 ? 3 : 4)
      p.dot(a - 1, b + 2, 11)
      p.dot(a + 2, b + 1, 11)
      p.flush()
    }
  }
  oval(-1, -1, 15, 9, 3)
  oval(-1, -3, 15, 9, 4)
  box(-13, 0, 4, 3, 3)
  box(-11, 3, 3, 2, 3)
  box(-5, 1, 3, 3, 3)
  flush()
  // A folded bud, tilting in opposition to the front feet.
  const leaf = at(p, Math.max(13, x - 9), Math.max(18, y - 12 + Math.sign(beat) - Math.floor(lift / 2)))
  leaf.oval(0, 0, 12, 10, 14)
  leaf.oval(0, -2, 12, 10, 15)
  leaf.poly(
    16,
    [-12, 0],
    [-10, -9],
    [0, -14],
    [4, -17],
    [5, -12],
    [9, -14],
    [8, -9],
    [12, -1],
    [4, 6],
    [-7, 6],
  )
  leaf.poly(17, [-11, -2], [-9, -8], [0, -13], [4, -16], [0, -10], [-5, -6], [-9, 1])
  leaf.poly(17, [-4, 3], [-4, -3], [3, -11], [8, -13], [4, -6], [2, 2])
  leaf.poly(15, [-7, 5], [-8, -2], [0, -10], [-5, -3], [-4, 4])
  leaf.line(-7, -8, -3, -10, 0, 18)
  leaf.line(-2, -5, 1, -9, 0, 18)
  leaf.oval(-1, 7, 7, 2, 15)
  flush()
  if (roof || wall) {
    // The bud sends out two flexible vines to brace against the surface.
    for (const d of [1, -1]) {
      const a = wall ? 44 : x + d * 14 + step,
        b = wall ? 16 + d * 7 : 2 + (step * d < 0 ? 4 : 0)
      const u = wall ? x + 1 : x + d * 14,
        v = wall ? 6 : 11
      line(-5, -14, u - x, v - y, 1, 15)
      p.stroke(u, v, a, b, 1, 15)
      p.stroke(a, b, a + (wall ? -3 : 3), b + (wall ? -3 : 0), 1, 16)
      flush(14)
    }
  }
  sprout(m, Math.min(33, x + 8 + m.look), m.yHead - 9 - lift)
}

function popplio(m: Motion) {
  const { x, y, step, sway, pen: p, look } = m
  const { oval, box, flush } = at(p, x, y)
  for (const d of [-1, 1]) {
    const fin = at(p, Math.max(13, x - 9), Math.min(41, y + 4 + sway + d * 3))
    fin.poly(
      3,
      [4, 1],
      [-5, -2 + d],
      [-11, -5 + d * 2],
      [-12, -1 + d * 2],
      [-9, 2 + d * 2],
      [-6, 3],
      [2, 3],
    )
    fin.line(-8, d * 2 - 1, -3, 0, 1, 4)
    fin.box(-10, -2 + d * 2, 3, 1, 5)
    flush()
  }
  oval(-3, 2, 11, 8, 2)
  oval(-3, 1, 10, 7, 3)
  oval(0, 0, 8, 10, 4)
  box(-6, 4, 4, 2, 5)
  flush()
  paws(m)
  const ruff = at(p, x + 2, y - 5 + (m.carry ? -3 : 0) + Math.sign(step))
  ruff.poly(14, [-15, 0], [-6, -5], [6, -4], [14, -1], [11, 2], [5, 3], [0, 6], [-6, 4], [-14, 4])
  ruff.poly(16, [-14, 0], [-4, -4], [7, -3], [13, -1], [8, 1], [5, 1], [0, 5], [-7, 2], [-14, 3])
  ruff.line(-11, 0, -6, -2, 1, 17)
  ruff.line(-4, 1, 0, 3, 1, 17)
  ruff.box(4, 0, 5, 1, 17)
  flush()
  seal(m, Math.min(30, x + 3 + look), m.yHead - 16)
}

function mew(m: Motion) {
  const { pen: p, beat, step, look, sway } = m
  const x = m.wall ? 29 : 26,
    y = Math.min(32, m.y - 6 + beat)
  const { oval, line, box, flush } = at(p, x, y)
  // Keep the entire loop on stage as the tip sweeps over the ears.
  const tx = 10 + Math.round(sway / 2),
    ty = Math.max(4, y - 21 + Math.sign(beat))
  const knots = [
    [0, 0],
    [-6, 4],
    [-14, 4],
    [-21, 0],
    [-23, -7],
    [-22, -14],
    [-20, -17],
    [tx - x, ty - y],
  ]
  for (let j = 1; j < knots.length; j++) {
    const [a, b] = knots[j - 1],
      [u, v] = knots[j]
    line(a, b, u, v, 0, 4)
    line(a + 1, b, u + 1, v, 0, 5)
  }
  p.stroke(tx, ty, tx + 3, ty - 1, 2, 4)
  p.stroke(tx + 1, ty - 1, tx + 4, ty - 2, 1, 5)
  p.box(tx + 2, ty - 2, 2, 1, 6)
  flush(2)
  oval(0, 1, 6, 6, 3)
  oval(0, 0, 6, 5, 4)
  line(0, 0, 4, -8, 3, 5)
  oval(1, 0, 5, 5, 5)
  flush()
  for (const d of [1, -1]) {
    const u = d * 4 + step * d
    line(d * 3, 2, u, 6, 2, d === 1 ? 3 : 4)
    oval(u + 2, 7 + beat * d, 3, 5, d === 1 ? 3 : 4)
    oval(u + 3, 6 + beat * d, 2, 4, 5)
    box(u + 3, 3 + beat * d, 2, 2, 6)
    flush()
  }
  const headY = y - 12 + (m.pose === 'Looking down' ? 3 : 0)
  for (const d of [-1, 1]) {
    const salute = m.greet && d === 1
    const a = salute ? 15 + beat : m.wash ? 3 + d * 4 : 4 + d * (m.happy ? 10 : 7),
      b = salute ? -8 + beat : m.held ? 3 : m.happy ? -9 : m.wash ? -6 : -1 + beat * d
    line(2 + d * 2, -5, a, b, 1, 4)
    oval(a, b, 2, 1, 5)
    flush()
  }
  kitten(m, x + 4 + look, Math.max(14, headY))
  if (m.moving || m.carry) {
    p.dot(9, y + 8, 17)
    p.box(14, y + 11, 3, 1, 16)
    p.box(15, y + 10, 1, 3, 18)
    flush(0)
  }
}

const draw = { squirtle, charmander, snivy, bulbasaur, popplio, mew }
export function friendFrame(
  id: FriendId,
  pose: Pose,
  index: number,
  flip: boolean,
  accent: number,
  carry = false,
) {
  const m = motion(id, pose, index, flip, accent, carry)
  draw[id](m)
  return glints(m)
}
const gripColors: Record<FriendId, [string, string, string]> = {
  squirtle: ['#222c49', '#478db0', '#9fe0eb'],
  charmander: ['#442437', '#dd5424', '#ffaf57'],
  snivy: ['#203632', '#2f9545', '#98de49'],
  popplio: ['#182340', '#204997', '#478dda'],
  bulbasaur: ['#174c39', '#297944', '#94d24a'],
  mew: ['#87409b', '#ab79d5', '#a2eaff'],
}
export function friendCarry(
  id: FriendId,
  g: Surface,
  x: number,
  floor: number,
  key: number,
  walk: boolean,
  count: number,
  first: number,
) {
  const lift = walk ? [3, 4, 5, 4][key % 4] : [0, 0, 0, 0, 1, 2, 4, 5, 4][key]
  const sway = walk ? Math.round(Math.sin((key * Math.PI) / 4)) : 0
  const holding = walk || key >= 2,
    floating = id === 'mew'
  const dx = floating ? 0 : walk ? -9 : [1, -4, -8, -9, -9, -9, -9, -9, -9][key]
  const frame = walk ? key % 8 : key
  drawTile(g, x - 24 + dx, floor - 47, id + ':carry:' + Number(walk) + ':' + frame, () =>
    friendFrame(id, walk ? 'Walking' : key < 6 ? 'Landing' : 'Idle', key % 8, true, 0, holding),
  )
  const { box, oval, line } = brush(g, x, floor)
  const [edge, shade, light] = gripColors[id]
  const bx = -17,
    gy = -16 - lift
  basket(g, x + bx, floor - lift, count, first, sway)
  if (!holding) return
  if (floating) {
    spark(g, x - 26, floor + gy - 3, 1)
    spark(g, x - 6, floor + gy + 5, 2)
    box(-23, gy - 3, 11, 1, light)
    box(-18, gy - 4, 2, 1, '#ffffff')
    return
  }
  for (const d of [-1, 1]) {
    const a = bx - sway + d * 6
    const w = id === 'snivy' || id === 'bulbasaur' ? 1 : 2
    const ex = a + d * (id === 'popplio' ? 5 : 3)
    line(ex, gy + 4, a, gy, w + 1, edge)
    line(ex, gy + 4, a, gy, w, shade)
    line(ex, gy + 3, a, gy - 1, w - 1, light)
    oval(a, gy, w, w, light)
    box(a - 1, gy - 1, 2, 1, '#fffada')
  }
}
