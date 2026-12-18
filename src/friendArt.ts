import { clasp } from './grips'
import { fore, heels, flippers, tendrils, foam } from './friendLimbs'
import { patch, surfacePose } from './anatomy'
import { reptileClimb } from './wallArt'
import { at, glints, motion, type FriendId, type Motion } from './friendPixels'
import { kitten, lizard, seal, serpent, sprout, turtle } from './friendFaces'
import { drawTile, basket, brush, spark, type Surface } from './drawing'
import type { Pose } from './clips'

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
  heels(m, false)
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
  heels(m, true)
  fore(m, 1)
  turtle(m, x + 4 + look, yHead - 15)
  fore(m, -1)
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
  heels(m, false)
  oval(0, 0, 10, 10, 3)
  oval(0, -2, 9, 10, 4)
  oval(3, 0, 7, 9, 8)
  oval(4, -1, 6, 8, 7)
  oval(-6, 4, 5, 4, 3)
  oval(-6, 3, 4, 4, 4)
  box(-8, 1, 3, 2, 5)
  flush()
  heels(m, true)
  fore(m, 1)
  lizard(m, x + 4 + look + (m.run ? 2 : 0), yHead - 15)
  fore(m, -1)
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
  heels(m, false)
  oval(0, 1, 7, 8, 3)
  oval(1, 0, 6, 8, 4)
  line(3, 0, 6, -10, 4, 4)
  line(4, 4, 8, -7, 3, 7)
  oval(3, 3, 5, 5, 7)
  poly(15, [5, -4], [-6, -14], [-9, -15], [-7, -6], [-2, -4], [2, 1])
  poly(16, [4, -5], [-7, -13], [-5, -7], [-1, -6], [2, -1])
  line(-5, -10, 0, -6, 0, 17)
  flush()
  heels(m, true)
  fore(m, 1)
  serpent(m, Math.min(31, x + 5 + look), yHead - 16)
  fore(m, -1)
}
function bulbasaur(m: Motion) {
  const { x, y, beat, pen: p, carry } = m
  const { oval, line, box, flush } = at(p, x, y)
  const lift = carry ? 7 : 0
  heels(m, false)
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
  heels(m, true)
  sprout(m, Math.min(33, x + 8 + m.look), m.yHead - 9 - lift)
  if ((m.greet || m.wash) && m.i > 0 && m.i < 7 && !m.wall && !m.roof) {
    // Shift onto the opposite diagonal and bring a forefoot to the cheek.
    const tip = m.wash ? x + 5 : x + 12
    patch(p, tip - 4, y - 4 + Math.sign(beat), [
      '.b..b',
      '.344344',
      '34555443',
      '34444443',
      '3444433',
      '.34443',
      '..333',
    ])
    flush(2)
  }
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
  flippers(m)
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
  const { pen: p, beat, look, sway } = m
  const x = m.wall ? 29 : 26,
    y = Math.max(25, Math.min(32, m.y - 5 + beat))
  const { oval, line, box, flush } = at(p, x, y)
  // Keep the entire loop on stage as the tip sweeps over the ears.
  const tx = 10 + Math.round(sway / 2),
    ty = Math.max(5, y - 20 - Math.sign(beat))
  const knots = [
    [0, 0],
    [-6, 4],
    [-14, 4],
    [-21, -Math.sign(beat)],
    [-23, -7 - Math.sign(sway)],
    [-22, -14],
    [-20 + Math.sign(beat), -17],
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
    const u = x + d * 5 + Math.round((beat * d) / 2) + (m.moving ? -2 : 0)
    const v = y + 2 + d * Math.sign(beat)
    const foot = [
      '..444',
      '.45554',
      '4556554',
      '45555554',
      '45555554',
      '45555554',
      '34555554',
      '34555554',
      '.3455544',
      '.345554',
      '..3444',
      '...33',
    ]
    patch(p, u - 3, v, foot, 1, d > 0 ? [0, 1, 2, 2, 3, 4, 5] : undefined)
    flush()
  }
  const headY = y - 13 + (m.pose === 'Looking down' ? 2 : 0)
  kitten(m, Math.min(34, x + 4 + look), Math.max(14, headY))
  for (const d of [-1, 1]) {
    const up = m.happy || (m.greet && d === 1 && m.i > 0 && m.i < 7)
    const a = x + 2 + d * 4
    const b = y - 3 + Math.sign(beat) * d
    if (m.wash || m.accent === 4 || m.accent === 5) {
      const high = m.wash ? Math.abs(beat * d + 1) : 0
      patch(p, a, b - high - 2, ['.5555', '555655', '455555', '.4444'], -d)
      flush(2)
      continue
    }
    const paw = up
      ? ['......55', '.....5655', '....55554', '...55554', '.555554', '55544', '4443']
      : m.held
        ? ['555', '4555', '4555', '.455', '.455', '.4555', '..44']
        : ['555', '45555', '.45565', '..45554', '...444']
    patch(p, a, b - (up ? 4 : 1), paw, d)
    flush(2)
  }
  if (m.moving || m.carry) {
    p.dot(9, y + 8, 17)
    p.box(14, y + 11, 3, 1, 16)
    p.box(15, y + 10, 1, 3, 18)
    flush(0, true)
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
  const turn = surfacePose(pose, index, flip)
  if (turn && (id === 'squirtle' || id === 'charmander')) return reptileClimb(m, turn)
  if (id === 'snivy' || id === 'bulbasaur') tendrils(m)
  if (id === 'popplio') foam(m)
  draw[id](m)
  if (id === 'bulbasaur') tendrils(m, true)
  return glints(m)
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
  const lift = walk ? [2, 3, 4, 3][key % 4] : [0, 0, 0, 0, 0, 1, 2, 4, 3][key]
  const sway = walk ? Math.round(Math.sin((key * Math.PI) / 4)) : 0
  const holding = walk || key >= 2,
    floating = id === 'mew'
  const dx = floating ? 0 : walk ? -9 : [1, -4, -8, -9, -9, -9, -9, -9, -9][key]
  const frame = walk ? key % 8 : key
  drawTile(g, x - 24 + dx, floor - 47, id + ':carry:' + Number(walk) + ':' + frame, () =>
    friendFrame(id, walk ? 'Walking' : 'Idle', key % 8, true, 0, holding),
  )
  const { box } = brush(g, x, floor)
  const light = '#a2eaff'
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
  for (const d of [-1, 1]) clasp(g, id, x + bx - sway + d * 6, floor + gy, d)
}
