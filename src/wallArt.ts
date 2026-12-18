import { grip, orient, patch, type Pad } from './anatomy'
import type { Pose } from './clips'
import { pixels, type Ink } from './pixels'
import { at, type Motion } from './friendPixels'
import { turtle, lizard } from './friendFaces'

// The spine lies parallel to the contacted surface. Two farther feet
// disappear behind the belly before the near shoulder rolls over them.
function crawl(
  p: Ink,
  kind: Pad,
  pose: Pose,
  i: number,
  turn: number,
  draw: (bob: number, rock: number, tuck: boolean) => void,
) {
  const moving = pose === 'Traversing' || pose === 'Climbing' || pose === 'Descending'
  const tuck = turn % 4 !== 0
  const phase = pose === 'Traversing' ? [0, 1, 1, 1, 0, 0, -1, -1, -1, 0][i] : [0, 1, 1, 0, 0, -1, -1, 0][i]
  const rock = moving ? phase : 0
  const bob = tuck ? 0 : moving ? Math.abs(phase) : Number(phase > 0)
  const bound = kind === 'bunny'
  const rear = kind === 'bunny' ? 18 : 15
  const fore = kind === 'ember' ? 30 : 32
  grip(p, kind, rear + 2, false, pose, i, bound, bob, tuck)
  grip(p, kind, fore + 2, false, pose, i, !bound, bob, tuck)
  draw(bob, rock, tuck)
  grip(p, kind, rear - 2, true, pose, i, true, bob, tuck)
  grip(p, kind, fore - 2, true, pose, i, false, bob, tuck)
  return orient(p.out, turn)
}

export function mouseClimb(pose: Pose, i: number, turn: number, accent: number) {
  const p = pixels()
  return crawl(p, 'pika', pose, i, turn, (bob, rock, tuck) => {
    const { box, oval, flush } = p
    const f = at(p, 14, 30 + bob)
    const shift = tuck ? 5 : rock
    f.poly(5, [2, 6], [-8, 4], [-5, -2], [-9, -3], [-7, -10], [-3, -7], [-5, -5], [-1, -3], [-4, 2], [4, 2])
    f.poly(3, [-7, -5], [-12, -9], [-11, -20 + shift], [1, -14 + shift], [-3, -9], [-1, -6], [-6, -4])
    f.poly(2, [-11, -10], [-10, -19 + shift], [0, -14 + shift], [-4, -9], [-5, -6])
    f.box(-10, -17 + shift, 3, 1, 7)
    flush()
    const y = 31 + bob,
      x = 32 + rock
    oval(20, y, 13, 10, 3)
    oval(21, y - 2, 12, 9, 2)
    box(12, y - 8, 3, 5, 5)
    box(17, y - 10, 3, 5, 5)
    oval(14, y + 3, 7, 6, 3)
    oval(15, y + 2, 6, 6, 2)
    const a = at(p, x, y - 4 + (pose === 'Looking down' ? -2 : 0))
    // Ears stream back along the arched spine.
    for (const side of [-1, 1]) {
      const u = side === 1 ? 2 : -6,
        v = tuck ? -11 : side === 1 ? -17 : -15 + rock
      a.poly(3, [u - 4, -3], [u - 12, v], [u - 9, v], [u + 2, -7], [u + 2, -3])
      a.poly(2, [u - 3, -4], [u - 10, v + 1], [u - 9, v], [u + 1, -7], [u + 1, -3])
      a.poly(6, [u - 12, v], [u - 9, v], [u - 5, v + 4], [u - 8, v + 6])
    }
    a.oval(0, 0, 11, 9, 3)
    a.oval(0, -1, 11, 9, 2)
    a.oval(1, 3, 11, 6, 3)
    a.oval(1, 2, 11, 6, 2)
    a.box(-3, -8, 6, 1, 7)
    for (const d of [-1, 1]) {
      const eye = 2 + 5 * d
      a.oval(1 + d * 9, 3, 2, 2, 10)
      a.oval(1 + d * 9, 2, 2, 2, 9)
      a.dot(d * 9, 1, 12)
      if (accent === 5) {
        a.box(eye - 2, 0, 4, 1, 1)
        a.dot(eye + d, -1, 1)
      } else if (accent === 2 || accent === 4 || accent === 8 || (accent === 3 && i === 4)) {
        a.box(eye - 1, -1, 3, 1, 1)
        a.dot(eye - 2, 0, 1)
        a.dot(eye + 2, 0, 1)
      } else {
        a.oval(eye, -1, 1, 2, 6)
        a.dot(eye, -2, 13)
        a.dot(eye - 1, -2, 13)
        a.dot(eye, 0, 5)
      }
    }
    a.box(2, 1, 2, 1, 1)
    a.box(0, 4, 2, 1, 1)
    a.dot(2, 3, 1)
    a.box(3, 4, 2, 1, 1)
    if (accent === 8 || pose === 'Hanging') {
      a.box(1, 4, 3, 2, 11)
      a.box(1, 5, 2, 1, 12)
    }
    flush()
  })
}

export function reptileClimb(m: Motion, turn: number) {
  const { pen: p, pose, i, id } = m
  const shell = id === 'squirtle'
  return crawl(p, shell ? 'turtle' : 'ember', pose, i, turn, (bob, rock, tuck) => {
    const y = 30 + bob
    const f = at(p, 18 + rock, y)
    if (shell) {
      // Tail curls away from the contact plane, leaving room for the heel.
      const t = at(p, 7, 21 + rock + (tuck ? 3 : 0))
      t.poly(3, [2, 0], [11, 8], [6, 13], [-4, 4])
      t.oval(0, 0, 5, 6, 3)
      t.oval(0, -1, 5, 5, 4)
      t.oval(0, -1, 4, 4, 5)
      t.box(-2, -4, 4, 1, 6)
      t.box(-2, -2, 4, 1, 2)
      t.box(-3, -1, 1, 3, 2)
      t.box(-2, 2, 4, 1, 2)
      t.box(2, 0, 1, 2, 2)
      p.flush()
      f.oval(1, 0, 12, 10, 8)
      f.oval(1, -1, 12, 9, 7)
      f.box(4, 4, 1, 6, 8)
      f.box(-1, 5, 1, 5, 8)
      f.oval(0, -3, 13, 10, 18)
      f.oval(0, -4, 13, 9, 11)
      f.oval(0, -5, 12, 8, 14)
      f.oval(0, -6, 11, 7, 15)
      f.oval(-1, -8, 9, 5, 16)
      f.line(-11, -3, -5, -5, 0, 14)
      f.line(-5, -5, -3, -12, 0, 14)
      f.line(-5, -5, 1, -1, 0, 14)
      f.line(1, -1, 6, -5, 0, 14)
      f.line(6, -5, 5, -11, 0, 14)
      f.box(-1, -11, 4, 1, 17)
      f.box(-8, -8, 2, 2, 17)
      p.flush()
      turtle(m, 32 + rock, y - 5 - (pose === 'Looking down' ? 3 : 0))
    } else {
      // A thick taper and a new flame tip for each orientation. The hot
      // centre leads the tongue back toward world up on all three edges.
      const t = at(p, 10, 16 + rock + (tuck ? 3 : 0))
      t.poly(3, [-1, 0], [3, 0], [5, 7], [14, 9], [13, 19], [4, 17], [0, 11])
      t.poly(4, [1, 1], [3, 1], [5, 7], [12, 10], [9, 14], [3, 11])
      t.line(1, 10, 6, 16, 1, 8)
      p.flush()
      const a = (turn * Math.PI) / 8,
        dx = Math.round(5 * Math.sin(a)),
        dy = Math.round(-5 * Math.cos(a))
      const tipX = Math.max(-5, Math.min(5, dx + Math.sign(m.beat)))
      t.oval(0, 0, 5, 6, 15)
      const hot = t
      const tongue = (cx: number, cy: number, r: number) => {
        const u = Math.round(cx * c0 - cy * s0),
          v = Math.round(cx * s0 + cy * c0)
        hot.oval(u, v, r, r, 15)
      }
      const c0 = Math.cos(a),
        s0 = Math.sin(a)
      tongue(0, -5, 2)
      tongue(1, -7, 1)
      tongue(m.beat > 0 ? 2 : 1, -9, 0)
      tongue(-3, -5, 1)
      tongue(-4, -6, 0)
      tongue(4, -4, 1)
      t.poly(16, [-4, 2], [tipX, dy + Math.sign(dy) * 3], [4, 2], [1, 5])
      t.oval(0, 0, 4, 4, 16)
      t.oval(0, 0, 3, 3, 17)
      t.line(0, 0, Math.round(dx / 2), Math.round(dy / 2), 1, 18)
      p.flush(14)
      f.oval(2, 0, 12, 10, 3)
      f.oval(2, -2, 11, 9, 4)
      f.oval(5, 4, 8, 5, 8)
      f.oval(6, 3, 8, 5, 7)
      f.oval(-4, 1, 6, 6, 3)
      f.oval(-3, 0, 6, 6, 4)
      f.box(-5, -4, 3, 1, 5)
      p.flush()
      lizard(m, 32 + rock, y - 6 - (pose === 'Looking down' ? 3 : 0))
    }
  })
}

export function bunnyClimb(p: Ink, pose: Pose, i: number, turn: number, accent: number) {
  return crawl(p, 'bunny', pose, i, turn, (bob, rock, tuck) => {
    const { oval, flush } = p
    const y = 27 + bob - (pose === 'Traversing' ? 3 * Math.abs(rock) : 0)
    oval(8, y - 1, 6, 6, 9)
    oval(8, y - 2, 6, 5, 8)
    oval(6, y - 2, 4, 4, 7)
    oval(10, y - 4, 4, 4, 7)
    oval(6, y, 3, 2, 7)
    flush()
    const h = at(p, 25 + rock, y)
    for (const d of [0, 1]) {
      const leaf = at(p, 25 + rock + d * 8, y - 10),
        a = (tuck ? -6 : -10) + rock + d
      leaf.poly(10, [-4, 2], [-9, -2], [-13, a], [-5, a + 1], [3, 0])
      leaf.poly(11, [-4, 1], [-8, -2], [-11, a + 1], [-5, a + 2], [2, 0])
      leaf.line(-9, a + 2, -4, -1, 1, 12)
      leaf.line(-7, a + 4, -3, 1, 0, 10)
      flush()
    }
    h.oval(0, 0, 14, 13, 2)
    h.oval(1, -1, 13, 12, 3)
    h.oval(1, -2, 12, 11, 4)
    h.box(-4, -11, 6, 1, 5)
    h.box(-6, -10, 3, 1, 6)
    h.oval(3, 5, 9, 6, 7)
    for (const d of [-1, 1]) {
      const u = 3 + d * 5
      h.oval(u, 1, 5, 6, 7)
      h.oval(u + d * 3, 3, 2, 1, 14)
      if (accent === 2 || accent === 4 || accent === 8 || accent === 5) h.box(u - 2, 0, 5, 1, 1)
      else {
        h.oval(u, 0, 1, 2, 1)
        h.box(u - 1, -2, 2, 2, 16)
      }
    }
    h.box(2, 1, 3, 1, 17)
    h.dot(3, 2, 17)
    h.dot(2, 3, 1)
    h.dot(4, 3, 1)
    flush()
    patch(p, 16 + rock, y - 13, ['..77', '777777', '77ii77', '.7ii7', '77..77'])
    flush(0)
  })
}
