export type Surface = Pick<CanvasRenderingContext2D, 'fillRect' | 'fillStyle'>
export function brush(g: Surface, x = 0, y = 0) {
  function box(a: number, b: number, w: number, h: number, c: string) {
    g.fillStyle = c
    g.fillRect(x + Math.round(a), y + Math.round(b), w, h)
  }
  function oval(a: number, b: number, w: number, h: number, c: string) {
    for (let j = -h; j <= h; j++) {
      const n = Math.round(w * Math.sqrt(1 - (j / (h + 0.22)) ** 2))
      box(a - n, b + j, n * 2 + 1, 1, c)
    }
  }
  function line(a: number, b: number, u: number, v: number, r: number, c: string) {
    const n = Math.max(Math.abs(a - u), Math.abs(b - v), 1)
    for (let j = 0; j <= n; j++) oval(a + ((u - a) * j) / n, b + ((v - b) * j) / n, r, r, c)
  }
  return { box, oval, line }
}
// The berry references inform the shape, highlights and cool shadow colors.
// A harvest is a single balance. Eat the berries in their original order.
const fruit = [
  ['#61234a', '#a52a4d', '#ea4456', '#ff8466', '#ffebb1'],
  ['#242859', '#42418b', '#476fce', '#76c5e1', '#d4fff2'],
  ['#78304a', '#c65538', '#fa9b36', '#ffdb51', '#fff5b9'],
  ['#40224d', '#5f3d87', '#8855ad', '#cd95cb', '#fff2de'],
  ['#294854', '#338361', '#98be44', '#d9de52', '#fffcbb'],
  ['#6b2451', '#b93169', '#ef528b', '#ff9ca6', '#fff9da'],
  ['#571d38', '#962640', '#cf414d', '#ff8271', '#ffe5c7'],
]
// The inventory has enough space for a 16-pixel portrait of the next
// berry. Use the same palette and picking order as the little handfuls.
export function fruitIcon(g: Surface, x: number, y: number, seed: number) {
  const kind = seed % fruit.length
  const [edge, shade, color, light, glint] = fruit[kind]
  const { box, oval, line } = brush(g, x, y)
  function jewel(a: number, b: number, r: number) {
    oval(a, b, r, r, edge)
    oval(a, b, r - 1, r - 1, shade)
    oval(a - 1, b - 1, r - 2, r - 2, color)
    box(a - r + 1, b - 1, 1, 2, light)
    box(a - r + 2, b - r + 2, 2, 1, light)
    box(a - 1, b - r + 1, 2, 1, glint)
    if (r > 3) box(a + 1, b + r - 2, 2, 1, color)
  }
  function leaf() {
    line(8, 3, 11, 1, 1, '#21392e')
    box(11, 1, 4, 4, '#21392e')
    box(10, 2, 4, 2, '#439253')
    box(10, 2, 2, 1, '#cbf075')
    box(12, 1, 2, 1, '#74bf45')
    line(8, 3, 7, 5, 0, '#38663b')
  }
  if (kind === 1) {
    jewel(4, 5, 4)
    jewel(11, 6, 4)
    jewel(7, 10, 5)
    box(8, 10, 2, 2, shade)
    box(9, 11, 2, 1, edge)
    box(10, 9, 1, 1, light)
  } else if (kind === 6) {
    jewel(11, 10, 4)
    jewel(5, 10, 5)
    for (const [w, c] of [
      [1, '#253429'],
      [0, '#70943c'],
    ] as const) {
      line(5, 7, 7, 1, w, c)
      line(7, 1, 12, 7, w, c)
    }
    box(6, 1, 2, 1, '#bdd646')
  } else if (kind === 2 || kind === 3 || kind === 5) {
    leaf()
    for (const [a, b] of [
      [5, 5],
      [10, 5],
      [12, 9],
      [3, 9],
      [9, 12],
      [6, 12],
      [7, 8],
    ])
      jewel(a, b, 3)
  } else if (kind === 4) {
    jewel(7, 8, 7)
    for (let j = 0; j < 3; j++) {
      const a = 1 + j * 3
      line(a, 9 + j * 2, a + 6, 3 + j * 2, 0, j ? shade : light)
      line(a + 1, 9 + j * 2, a + 7, 3 + j * 2, 0, j ? color : glint)
    }
    leaf()
  } else {
    const widths = [3, 5, 6, 6, 6, 6, 5, 5, 4, 3, 2, 1]
    widths.forEach((w, i) => {
      box(7 - w, 4 + i, 2 * w + 1, 1, edge)
      if (i > 0 && i < 11) box(8 - w, 4 + i, 2 * w - 1, 1, shade)
      if (i > 0 && i < 10) box(8 - w, 4 + i, 2 * w - 3, 1, color)
    })
    line(3, 9, 5, 6, 1, light)
    line(3, 9, 5, 7, 0, glint)
    for (const [a, b] of [
      [8, 7],
      [10, 10],
      [6, 11],
      [4, 12],
      [7, 14],
    ])
      box(a, b, 1, 1, glint)
    leaf()
    line(9, 3, 6, 2, 1, '#295034')
    box(6, 2, 3, 1, '#97cd4f')
  }
}
export function berry(g: Surface, x: number, y: number, seed: number) {
  const kind = seed % fruit.length
  const { oval, box, line } = brush(g, x, y)
  const [edge, shade, color, light, glint] = fruit[kind]
  function bead(u: number, v: number, r: number) {
    oval(u, v, r, r, edge)
    oval(u, v - 1, r - 1, r - 1, color)
    box(u - r + 1, v, 1, 1, light)
    box(u - 1, v - r + 1, 2, 1, glint)
    box(u, v + r - 1, r - 1, 1, shade)
  }
  if (kind === 6) {
    line(-2, 0, 0, -5, 0, '#456037')
    line(0, -5, 2, -1, 0, '#29443a')
    bead(2, 1, 2)
    bead(-2, 2, 3)
    return
  }
  if (kind === 1 || kind === 3 || kind === 5) {
    bead(-2, -1, 2)
    bead(2, -1, 2)
    bead(0, 2, kind === 3 ? 2 : 3)
    if (kind === 1) box(0, 1, 2, 1, shade)
  } else {
    oval(0, 0, 4, 4, edge)
    oval(0, 0, 3, 3, shade)
    oval(-1, -1, 3, 2, color)
    box(-3, -1, 5, 3, color)
    box(-2, 1, 3, 2, color)
    box(-3, -1, 1, 2, light)
    box(-2, -2, 3, 1, light)
    box(-2, -2, 1, 2, glint)
    if (kind === 4) {
      line(-2, 3, 3, -2, 0, shade)
      line(-3, 1, 1, -3, 0, light)
    }
    if (kind === 0) {
      box(-1, 4, 3, 1, edge)
      box(0, 2, 1, 1, light)
      box(2, 0, 1, 1, light)
    }
  }
  if (kind !== 1) {
    line(-1, -4, 2, -3, 1, '#29443a')
    box(1, -6, 3, 2, '#29443a')
    box(1, -5, 2, 2, '#72b94e')
    box(2, -5, 1, 1, '#ceeb70')
    box(-1, -4, 2, 1, '#8dc943')
  }
}

export function basket(g: Surface, x: number, y: number, count: number, first = 0, sway = 0) {
  const { box, line, oval } = brush(g, x, y)
  const rim = '#492638',
    wood = '#994a32'
  for (const [r, c] of [
    [1, rim],
    [0, '#e69347'],
  ] as const) {
    for (const side of [-1, 1]) {
      line(side * 8, -7, side * 7 - sway, -14, r, c)
      line(side * 7 - sway, -14, side * 4 - sway, -17, r, c)
    }
    line(-4 - sway, -17, 4 - sway, -17, r, c)
  }
  oval(0, -8, 10, 3, rim)
  oval(0, -8, 9, 2, wood)
  const spots =
    count === 1
      ? [[0, -10]]
      : count === 2
        ? [
            [-4, -10],
            [4, -10],
          ]
        : [
            [-6, -9],
            [6, -9],
            [0, -11],
          ]
  for (const [i, [a, b]] of spots.entries()) if (i < count) berry(g, x + a, y + b, first + i)
  box(-9, -7, 19, 4, rim)
  box(-8, -3, 17, 3, rim)
  box(-7, 0, 15, 1, rim)
  box(-8, -6, 17, 3, wood)
  box(-7, -3, 15, 3, wood)
  for (let row = 0; row < 3; row++) {
    for (let j = -7 + row; j <= 6; j += 4) {
      box(j, -6 + row * 2, 3, 1, row === 2 ? '#c06a39' : '#f4a54c')
      box(j + 1, -5 + row * 2, 2, 1, '#d47d3e')
    }
  }
  box(-11, -9, 23, 4, rim)
  box(-10, -8, 21, 2, '#e58a42')
  box(-9, -8, 18, 1, '#ffd680')
  box(-7, -7, 2, 1, '#fff5b3')
  box(-2, -7, 5, 4, '#a03240')
  box(-2, -7, 2, 2, '#ff6162')
  box(1, -6, 2, 2, '#ed4a48')
  box(0, -6, 1, 1, '#ffe9a8')
}

export function spark(g: Surface, x: number, y: number, r: number) {
  const { box } = brush(g, x, y)
  box(-r, 0, 2 * r + 1, 1, '#fffcb5')
  box(0, -r, 1, 2 * r + 1, '#fffcb5')
  box(0, 0, 1, 1, '#ffffff')
}
// Keep immutable sprite runs separate from the basket and moving effects.
// Every garden sprite uses the same horizontal pixel strips, including when
// viewed in silhouette or reversed.
const atlas = new Map<string, [number, number, number, string][]>()
export function drawTile(
  g: Surface,
  x: number,
  y: number,
  key: string,
  render: () => Uint32Array,
  flip = false,
  silhouette = false,
) {
  let strips = atlas.get(key)
  if (!strips) {
    const px = render()
    strips = []
    for (let i = 0; i < px.length;) {
      const n = px[i],
        sx = i % 48,
        row = Math.floor(i / 48)
      let width = 1
      while (sx + width < 48 && px[i + width] === n) width++
      if (n)
        strips.push([
          sx,
          row,
          width,
          '#' +
            [n & 255, (n >> 8) & 255, (n >> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join(''),
        ])
      i += width
    }
    atlas.set(key, strips)
  }
  const { box } = brush(g, x, y)
  for (const [a, b, w, c] of strips) box(flip ? 48 - a - w : a, b, w, 1, silhouette ? '#384763' : c)
}
