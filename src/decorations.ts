import { brush, type Surface } from './drawing'
import { decorations, type Decor, type Environment } from './environment'
import { mix, type Palette } from './palettes'
import { opacity, seed } from './landscape'

export function glow(g: Surface, x: number, y: number, r: number, c: string, power: number, flat = false) {
  const { oval } = brush(g)
  for (let i = 5; i > 0; i--) {
    const size = Math.round((i * r) / 5)
    opacity(g, power * (6 - i) * 0.062, () => oval(x, y, size, flat ? Math.ceil(size * 0.33) : size, c))
  }
}

export function ornament(
  g: Surface,
  id: Decor['id'],
  x: number,
  y: number,
  t: number,
  e: Environment,
  p: Palette,
) {
  const { box, oval, line } = brush(g, x, y)
  const [ink, shade, bark, oak, honey, rim] = p.wood.map((c) => '#' + c)
  const [deep, fern, leaf, green, lime] = p.tree.map((c) => '#' + c)
  const [white, red, pink, yellow] = p.flower.map((c) => '#' + c)
  const shadow = '#' + p.turf[0]
  const gold = (sun: string, night: string) => '#' + mix(sun, night, e.dark)
  const ice = '#' + p.snow[2]
  const flicker = Math.round(Math.sin(t / 171) + Math.sin(t / 96) * 0.6)
  const ground = (w: number) => opacity(g, 0.64, () => oval(0, 0, w, 2, shadow))
  switch (id) {
    case 'flowers':
      ground(14)
      for (const [a, b, c] of [
        [-11, -4, white],
        [-6, -7, pink],
        [0, -9, red],
        [6, -7, white],
        [11, -4, yellow],
        [-3, -4, yellow],
        [4, -3, pink],
      ] as const) {
        const u = a + Math.round(0.8 * Math.sin(t / 1020 + a * 0.31))
        line(a, 0, u, b, 0, deep)
        line(a, -1, a - 2, -3, 0, fern)
        box(a + 1, -2, 2, 1, lime)
        oval(u, b, 3, 1, c)
        oval(u, b, 1, 3, c)
        box(u - 1, b - 1, 2, 2, honey)
        box(u, b - 1, 1, 1, white)
      }
      break
    case 'sign':
      ground(8)
      box(-2, -18, 5, 19, ink)
      box(-1, -18, 3, 18, bark)
      box(0, -16, 1, 15, honey)
      for (let i = 0; i < 11; i++) {
        const w = 17 + 5 - Math.abs(i - 5)
        box(-10, i - 17, w, 1, ink)
        if (i > 0 && i < 10) box(-9, i - 17, w - 3, 1, i === 1 ? honey : i === 6 ? bark : oak)
      }
      box(-8, -14, 2, 2, ink)
      box(-8, -14, 1, 1, rim)
      box(-4, -13, 9, 2, rim)
      line(2, -15, 6, -12, 0, rim)
      line(2, -9, 6, -12, 0, rim)
      box(-6, -1, 4, 2, fern)
      box(3, -2, 3, 2, lime)
      opacity(g, e.chill, () => box(-10, -18, 17, 2, ice))
      break
    case 'lantern': {
      ground(9)
      const lit = Math.min(1, e.dark * 2.7 + e.dawn * 0.3)
      box(-3, -8, 7, 9, ink)
      box(-2, -8, 5, 8, bark)
      box(-1, -7, 2, 6, oak)
      box(-6, -10, 13, 4, ink)
      box(-5, -9, 11, 2, honey)
      box(-5, -18, 11, 9, ink)
      box(-4, -17, 9, 7, '#' + mix('ffd87b', 'ffac35', lit))
      box(-3, -17, 6, 6, '#ffe49a')
      box(-2, -16, 3, 5, '#fffada')
      box(2, -17, 1, 7, bark)
      for (let i = 0; i < 4; i++) {
        box(-3 - i, -21 + i, 7 + i * 2, 1, ink)
        box(-2 - i, -21 + i, 3 + i, 1, oak)
      }
      box(-1, -23, 3, 3, ink)
      box(-1, -23, 2, 1, honey)
      opacity(g, e.chill, () => box(-4, -21, 9, 2, ice))
      glow(g, x, y - 14, 13 + flicker, '#ffb83b', lit * 0.74)
      box(-2, -16, 3, 5, '#fff9b7')
      break
    }
    case 'mushrooms':
      ground(12)
      for (const [a, b, r] of [
        [-7, 0, 4],
        [0, -2, 6],
        [7, 0, 4],
      ]) {
        box(a - 2, b - 7, 5, 8, ink)
        box(a - 1, b - 6, 3, 6, rim)
        const top = b - r - 2
        oval(a, top, r, r - 2, ink)
        oval(a, top - 1, r - 1, r - 2, '#' + p.flower[4])
        oval(a, top - 2, r - 1, r - 3, red)
        box(a - 2, top - 3, 2, 2, white)
        box(a + 2, top - 2, 1, 2, white)
        opacity(g, e.chill, () => box(a - 2, top - r, 5, 2, ice))
      }
      break
    case 'pond': {
      const water = gold('4db9c2', '305e9c'),
        shine = gold('bbffed', '8dc5e1')
      oval(0, 0, 24, 9, shadow)
      oval(0, -1, 22, 8, rim)
      oval(0, -1, 21, 7, deep)
      oval(-1, 0, 19, 6, water)
      oval(-3, -2, 17, 4, gold('348ba7', '23467e'))
      for (let i = 0; i < 6; i++) box(-13 + i * 5, -3 + ((i * 3) % 8), (i % 3) + 2, 1, shine)
      for (const [a, b] of [
        [-20, -4],
        [-16, -6],
        [15, 5],
        [19, 3],
        [22, 0],
      ]) {
        oval(a, b, 3, 2, deep)
        oval(a, b - 1, 2, 1, '#' + p.rock[1])
        box(a - 2, b - 2, 3, 1, '#' + p.rock[2])
      }
      oval(-10, 1, 5, 2, fern)
      box(-13, 0, 6, 1, lime)
      box(-10, 1, 3, 1, water)
      oval(-6, -1, 3, 1, pink)
      box(-7, -3, 3, 2, white)
      box(-6, -2, 1, 1, yellow)
      for (const a of [-18, 17]) {
        line(a, -3, a + 1, -12, 0, deep)
        box(a, -14, 2, 5, bark)
        box(a, -14, 1, 3, honey)
        line(a, -3, a - 3, -8, 0, fern)
      }
      const r = 1 + Math.floor((t % 2800) / 550)
      opacity(g, 1 - r * 0.14, () => {
        box(6 - r, 0, r * 2, 1, shine)
        box(7 - r, 2, r * 2, 1, shine)
        box(5 - r, 1, 1, 1, shine)
      })
      break
    }
    case 'fire': {
      ground(12)
      for (let j = 0; j < 10; j++) {
        const a = Math.round(9 * Math.cos(j * 0.628)),
          b = Math.round(2 * Math.sin(j * 0.628))
        oval(a, b - 1, 3, 2, ink)
        oval(a, b - 2, 2, 1, '#' + p.rock[1])
        box(a - 1, b - 3, 2, 1, '#' + p.rock[2])
      }
      for (const d of [-1, 1]) {
        line(d * 6, -2, -d * 5, -6, 2, ink)
        line(d * 6, -2, -d * 5, -6, 1, oak)
        oval(d * 6, -2, 1, 1, rim)
      }
      for (const [a, b] of [
        [-4, -10 + flicker],
        [0, -15 - flicker],
        [4, -11 - flicker],
      ]) {
        line(a, -6, a, b + 3, 2, '#db4430')
        line(a, -7, a + 1, b, 1, '#ff8b23')
      }
      oval(0, -6, 4, 3, '#ffb127')
      line(-1, -5, 1, -10 - flicker, 1, '#ffe64c')
      box(-1, -7, 3, 3, '#ffffbe')
      if (e.density > 0)
        for (let i = 0; i < 3; i++) {
          const age = ((t + 477 * i) % 1900) / 1900
          if (age < 0.63 * e.density)
            box(Math.round(5 * Math.sin(i * 4 + age * 7)), -14 - Math.round(9 * age), 1, 1, '#ffdf67')
        }
      break
    }
    case 'bench':
      // A grassy lip under the feet anchors the bench just above the path.
      oval(-2, -1, 18, 3, '#' + p.turf[2])
      oval(-2, -2, 16, 2, '#' + p.turf[3])
      box(-20, -2, 4, 1, '#' + p.turf[4])
      box(13, -3, 3, 1, '#' + p.turf[4])
      ground(16)
      for (const a of [-14, 9]) {
        box(a, -16, 4, 17, ink)
        box(a + 1, -15, 2, 14, bark)
        box(a + 1, -15, 1, 13, honey)
        box(a + 2, -5, 4, 7, ink)
        box(a + 3, -5, 2, 6, oak)
      }
      for (const [y, w] of [
        [-17, 15],
        [-12, 15],
        [-7, 16],
      ]) {
        box(-w, y, w * 2 + 1, 5, ink)
        box(1 - w, y + 1, w * 2 - 1, 3, oak)
        box(1 - w, y + 1, w * 2 - 2, 1, honey)
        box(-9, y + 3, 7, 1, bark)
        for (const a of [-12, 13]) box(a, y + 2, 1, 1, ink)
        opacity(g, e.chill, () => box(-w, y - 1, w * 2, 2, ice))
      }
      break
    case 'cherry': {
      ground(15)
      line(0, -2, -3, -23, 4, ink)
      line(0, -2, -3, -23, 3, bark)
      line(-1, -4, -4, -23, 1, honey)
      for (const d of [-1, 1]) {
        line(0, -4, d * 8, 0, 1, bark)
        line(0, -13, d * 11, -26, 2, shade)
        line(0, -14, d * 11, -26, 1, oak)
      }
      const petals = ['a33f60', 'd45d80', 'f68c9e', 'ffc2bf', 'ffe7cf'].map((c, i) =>
        gold(c, ['512948', '723e69', 'a45d90', 'd88eae', 'f8c1d9'][i]),
      )
      for (const [a, b, r] of [
        [-10, -24, 8],
        [9, -23, 8],
        [-1, -23, 10],
        [-8, -32, 9],
        [7, -31, 10],
        [0, -37, 9],
      ]) {
        oval(a, b, r, r - 2, petals[0])
        oval(a, b - 2, r, r - 3, petals[1])
        oval(a - 1, b - 4, r - 1, r - 4, petals[2])
        for (let j = 0; j < 25; j++) {
          const u = Math.round((seed(j * 37 + a) - 0.5) * r * 1.6),
            v = Math.round(seed(j * 71 + b) * (r - 3))
          box(a + u, b - v, 2, 2, petals[v > 4 ? 3 : 2])
          box(a + u, b - v, 1, 1, petals[v > 4 ? 4 : 3])
        }
        opacity(g, e.chill, () => oval(a, b - r + 1, r - 3, 2, ice))
      }
      break
    }
    case 'statue': {
      ground(11)
      const bronze = gold('a66021', '945129'),
        sun = gold('ffbd33', 'e89428'),
        bright = gold('ffe873', 'ffe066')
      box(-9, -5, 19, 6, ink)
      box(-8, -4, 17, 4, bronze)
      box(-7, -4, 15, 2, bright)
      box(-6, -8, 13, 4, ink)
      box(-5, -8, 11, 3, sun)
      // A pair of gilded wings around a faceted sunstone.
      for (const d of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          line(d * 3, -11 - i, d * (7 + i), -12 - i * 4, 2, bronze)
          line(d * 3, -12 - i, d * (7 + i), -13 - i * 4, 1, bright)
        }
      }
      oval(0, -16, 6, 8, bronze)
      oval(0, -17, 5, 7, sun)
      oval(-1, -18, 3, 5, bright)
      box(-3, -21, 2, 5, '#fffccd')
      box(-4, -19, 4, 1, white)
      box(-1, -12, 3, 3, bright)
      box(0, -24, 1, 1, white)
      break
    }
  }
}

export function decor(g: Surface, e: Environment, p: Palette, t: number) {
  for (const { id, x, y } of decorations) {
    if (!e.enabled.includes(id)) continue
    if (id === 'lantern' || id === 'fire') {
      const hot = id === 'fire'
      const power = hot ? 0.38 + 0.59 * e.dark : Math.min(1, e.dark * 2 + e.dawn * 0.3)
      const r = (hot ? 30 : 28) + Math.round(Math.sin(t / 347))
      glow(g, x, y - 1, r, '#ff9b35', power * 1.72, true)
      glow(g, x, y - 10, 18, '#ffb336', power * 0.68)
      opacity(g, power * 0.8, () => {
        const { box } = brush(g, x, y)
        for (let j = 0; j < 18; j++)
          box(Math.round(seed(j) * 36) - 18, Math.round(seed(j * 5) * 10) - 5, 1 + (j % 3), 1, '#ffcf68')
      })
    }
    ornament(g, id, x, y, t, e, p)
  }
}
