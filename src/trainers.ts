// Pixel contours are authored at 96 × 128. No canvas paths or fractional transforms.
// Each part has its own registration point. Shoes always stay planted.
export type TrainerCanvas = Pick<CanvasRenderingContext2D, 'fillRect' | 'fillStyle'>
const ink = '#20192f',
  coal = '#302842',
  slate = '#454667',
  seam = '#666e92',
  white = '#fffcf0',
  ice = '#d9ebf5',
  steel = '#92aaca',
  shadow = '#58698c',
  skin = '#ffcd96',
  light = '#ffe2ad',
  tan = '#e58b65',
  rust = '#9f4b47',
  red = '#e23340',
  flame = '#ff5844',
  wine = '#972040',
  plum = '#591b3c',
  blue = '#3761a6',
  denim = '#243976',
  navy = '#252858',
  sky = '#558bce',
  gold = '#ffb323',
  lemon = '#ffeb69',
  ochre = '#b45c29'

type Run = [number, number, number]
const paths = new Map<string, Run[]>()
// Scan-convert once. Include the stair-stepped edges and the tips of thin strands.
function contour(path: string) {
  const cached = paths.get(path)
  if (cached) return cached
  const pts = path.split(' ').map((p) => p.split(',').map(Number))
  const rows: Run[] = []
  const ys = pts.map((p) => p[1])
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    const cuts: number[] = []
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i],
        [x1, y1] = pts[(i + 1) % pts.length]
      if (y === y0) rows.push([x0, y, x0])
      if (y === y0 && y0 === y1) rows.push([Math.min(x0, x1), y, Math.max(x0, x1)])
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y))
        cuts.push(Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)))
    }
    cuts.sort((a, b) => a - b)
    for (let i = 0; i < cuts.length; i += 2) rows.push([cuts[i], y, cuts[i + 1]])
  }
  paths.set(path, rows)
  return rows
}
function brushes(c: TrainerCanvas, x: number, y: number) {
  const dot = (u: number, v: number, color: string, w = 1, h = 1) => {
    c.fillStyle = color
    c.fillRect(x + u, y + v, w, h)
  }
  const fill = (color: string, path: string) => {
    for (const [a, b, d] of contour(path)) dot(a, b, color, d - a + 1)
  }
  const shape = (color: string, path: string, edge = ink) => {
    for (const [a, b, d] of contour(path)) {
      dot(a - 1, b, edge, d - a + 3)
      dot(a, b - 1, edge, d - a + 1, 3)
    }
    fill(color, path)
  }
  return { dot, fill, shape }
}
type Pen = ReturnType<typeof brushes>
function ball({ dot: d, shape: s, fill: f }: Pen) {
  s(ice, '0,3 3,0 8,0 11,3 11,7 8,10 3,10 0,7')
  f(red, '0,3 3,0 8,0 11,3 11,5 0,5')
  f(wine, '8,1 10,2 11,5 7,5')
  d(2, 2, white, 3)
  d(1, 6, white, 6, 2)
  d(0, 5, ink, 12)
  d(4, 4, ink, 4, 4)
  d(5, 5, white, 2, 2)
  d(4, 9, steel, 5)
}
function face({ dot: d, shape: s, fill: f }: Pen, who: number, blink: boolean, joy: boolean) {
  s(tan, '1,1 20,0 21,7 19,11 14,16 9,17 4,15 1,11 0,5', coal)
  f(skin, '1,3 19,2 17,10 13,15 8,16 4,14 2,10')
  f(light, '5,9 16,6 15,11 12,14 9,15 5,13')
  s(tan, '18,6 21,4 22,7 20,10 18,10', rust)
  d(20, 6, light, 2)
  d(19, 8, rust)
  const iris = [ochre, wine, blue, ochre][who]
  for (const x of [2, 10]) {
    const near = x === 10
    if (blink || joy) {
      d(x, joy ? 7 : 8, coal, near ? 6 : 4)
      if (joy) {
        d(x, 8, ink)
        d(x + (near ? 5 : 3), 8, ink)
      }
    } else {
      d(x, 5, white, near ? 6 : 4, 5)
      d(x + 1, 5, ink, near ? 4 : 3, 5)
      d(x + 2, 8, iris, near ? 3 : 2, 2)
      d(x + 2, 6, white)
      d(x + 1, 8, coal)
      d(x + 2, 9, who === 2 ? sky : tan)
      d(x, 5, ink, near ? 6 : 4)
      d(x + (near ? 5 : 0), 4, ink, near ? 2 : 1, 2)
    }
    d(x, 11, '#f59671', near ? 3 : 2)
  }
  f(coal, who === 2 ? '9,3 16,2 14,3' : '9,4 16,1 15,2 11,4')
  d(2, 2, coal, 2)
  d(4, 3, coal, 2)
  d(6, 4, coal)
  d(7, 10, tan)
  d(6, 11, rust, 2)
  if (joy) {
    f(rust, '6,13 12,12 11,15 8,15')
    d(7, 13, white, 5)
    d(9, 15, flame, 2)
  } else {
    d(7, 13, rust, who === 2 ? 3 : 5)
    if (who !== 2) d(12, 12, rust)
    if (who === 3) d(8, 14, white, 4)
  }
}
function shoe({ dot: d, shape: s, fill: f }: Pen, trim: string) {
  s(coal, '1,6 6,3 8,0 15,0 16,8 15,10 1,10 0,9')
  f(trim, '4,5 7,2 14,1 15,5 11,6 8,4')
  d(7, 3, white, 4)
  d(6, 5, ice, 3)
  d(1, 7, seam, 4)
  d(1, 9, white, 10, 2)
  d(11, 9, steel, 5)
  d(12, 10, ink, 4)
}
function classic(c: TrainerCanvas, breath: number, blink: boolean, gesture: number, joy: boolean) {
  shoe(brushes(c, 22, 112), red)
  shoe(brushes(c, 48, 113), red)
  const { shape: s, fill: f, dot: d } = brushes(c, 0, 0)
  s(
    denim,
    '26,68 55,67 56,80 59,93 62,105 61,114 57,116 46,115 45,110 47,101 44,94 40,81 36,96 40,103 38,114 26,114 24,109 26,99 24,89 22,77',
  )
  f(blue, '25,71 40,72 37,84 32,90 36,89 35,97 30,101 26,97 25,84')
  f(sky, '26,73 35,73 27,76 25,82')
  f(blue, '42,73 54,72 57,91 54,95 48,94 44,84 46,82 41,83')
  f(navy, '23,78 27,84 26,90')
  f(navy, '37,73 40,75 39,82 36,85')
  f(navy, '43,93 50,97 57,94 51,100 46,99')
  f(navy, '25,99 32,103 39,101 38,105 34,110 37,113 27,113 24,108 29,108')
  f(blue, '47,105 60,100 59,104 52,106')
  f(navy, '46,112 52,110 61,110 60,114 48,114')
  d(29, 78, sky, 1, 6)
  d(51, 75, denim, 3)
  const body = brushes(c, 0, -breath)
  body.shape(ochre, '49,36 59,37 63,43 63,67 60,72 51,71')
  body.fill(gold, '57,39 60,41 60,58 55,58')
  body.dot(60, 61, coal, 3, 2)
  body.shape(tan, '25,47 29,55 24,67 23,71 20,69 19,64 21,55')
  body.fill(skin, '22,52 25,55 21,64 20,63')
  body.shape(
    coal,
    '25,36 32,34 34,29 47,28 49,33 55,36 59,45 55,56 56,70 43,72 24,72 23,65 26,53 20,54 18,50 20,41',
  )
  body.fill(slate, '19,47 22,39 26,39 24,50 20,50')
  body.fill(wine, '27,36 33,33 38,45 37,68 24,69 26,59')
  body.fill(red, '27,39 34,37 36,52 32,48 30,58 26,57')
  body.fill(red, '25,62 33,58 30,62 35,65 26,65')
  body.fill(plum, '43,42 49,34 55,37 53,47 55,68 42,68')
  body.fill(red, '43,44 51,36 52,52 46,58 51,57 43,64')
  body.fill(white, '32,31 38,38 48,29 51,32 42,45 41,67 37,69 37,45 31,38')
  body.fill(steel, '32,33 39,40 48,32 40,44 38,60 37,44')
  body.fill(tan, '34,29 44,26 44,34 39,37 34,34')
  body.fill(rust, '34,30 43,28 39,34 34,33')
  body.fill(gold, '27,35 30,34 29,44 28,51 24,49 25,41')
  body.fill(gold, '51,34 54,35 51,43 52,54 48,53 48,41')
  body.dot(47, 44, coal, 6, 6)
  body.dot(48, 45, white, 4, 4)
  body.dot(49, 46, blue, 2, 3)
  body.dot(39, 47, shadow, 1, 16)
  body.dot(40, 47, white, 2, 4)
  body.shape(slate, '55,37 60,39 63,48 61,53 53,54 52,48')
  body.fill(coal, '53,47 58,48 62,45 61,51 54,53')
  body.shape(skin, '55,52 61,51 63,55 67,49 72,53 70,57 65,61 59,62 56,59')
  body.fill(tan, '55,53 60,52 62,58 67,57 63,61 59,61 56,58')
  const hand = brushes(c, 0, -breath - Math.ceil(gesture / 8))
  hand.shape(coal, '64,53 69,49 75,54 74,57 68,59')
  hand.dot(68, 54, seam, 2, 3)
  hand.shape(tan, '68,50 69,45 71,43 72,46 77,44 80,45 79,50 75,55 71,54')
  hand.fill(skin, '69,49 72,45 78,46 77,50 73,52')
  hand.dot(72, 49, light, 2, 3)
  hand.dot(75, 48, rust, 1, 3)
  hand.dot(78, 47, rust, 1, 2)
  ball(brushes(c, 69, 38 - breath - gesture))
  body.shape(coal, '27,16 52,13 51,21 55,23 51,24 54,28 49,27 49,32 45,30 42,33 32,29 29,31 28,26 24,22')
  face(brushes(c, 28, 15 - breath), 0, blink, joy)
  body.fill(coal, '27,18 33,15 31,22 30,19 28,25')
  body.fill(coal, '42,17 50,15 47,23 46,20 44,24')
  body.shape(wine, '24,17 26,10 30,6 35,5 44,5 50,8 52,12 52,19 47,20 34,17')
  body.fill(red, '26,14 29,8 34,6 44,6 48,9 44,12 36,13 33,16')
  body.fill(flame, '29,10 34,7 42,7 35,8 32,10')
  body.fill(white, '29,17 31,12 35,10 39,11 42,17')
  body.dot(33, 14, wine, 5, 3)
  body.shape(ice, '22,18 28,15 39,15 45,18 45,20 35,18 26,19 22,20')
  body.fill(white, '24,18 29,16 39,16 42,17 32,17')
  body.dot(46, 8, flame, 2)
  body.dot(38, 11, white, 2, 3)
  body.dot(33, 13, wine, 5, 2)
}

// A runner's stance. The near leg carries her weight while the throwing arm opens.
function valor(c: TrainerCanvas, b: number, blink: boolean, g: number, joy: boolean) {
  shoe(brushes(c, 20, 113), red)
  shoe(brushes(c, 53, 113), red)
  const { shape: s, fill: f, dot: d } = brushes(c, 0, 0)
  s(
    coal,
    '24,66 47,64 50,81 56,93 56,96 65,113 55,116 48,103 46,98 35,83 34,94 36,100 35,115 26,116 27,105 23,89 22,74',
  )
  f(slate, '25,73 33,77 30,91 33,92 28,94 25,84')
  f(slate, '38,75 46,73 50,86 53,91 46,88')
  f(ink, '34,78 40,79 45,90 36,82 34,91')
  f(ink, '24,97 33,95 35,103 34,113 27,114 28,104')
  f(ink, '48,99 56,95 63,111 55,112')
  f(red, '25,98 31,97 27,101 29,109 27,108')
  f(red, '50,99 56,97 58,100 54,100 57,106')
  d(27, 111, ice, 7)
  d(55, 109, ice, 6)
  d(25, 84, red, 2, 6)
  const p = brushes(c, 0, -b)
  p.shape(wine, '26,24 49,18 49,26 53,29 49,30 54,35 46,33 41,40 26,35')
  p.shape(steel, '26,37 20,40 15,53 16,60 24,65 28,60 23,55 29,47')
  p.fill(white, '20,41 25,40 20,53 16,54')
  p.fill(red, '16,54 21,53 24,57 17,58')
  p.shape(skin, '19,60 22,57 27,60 26,66 22,65')
  p.dot(22, 61, tan, 1, 3)
  p.shape(
    red,
    '24,38 31,34 34,28 44,28 44,34 51,36 54,42 48,51 44,57 49,72 41,74 35,70 32,75 21,72 26,59 24,53 21,49 21,44',
  )
  p.fill(wine, '33,38 44,34 46,47 42,58 48,69 39,68 35,59')
  p.fill(white, '25,38 31,35 35,46 37,58 32,69 24,69 28,57 24,51 22,46')
  p.fill(ice, '23,50 34,52 35,55 28,54 31,57 26,66 28,56')
  p.fill(red, '23,47 31,51 34,51 34,53 25,50')
  p.fill(white, '46,35 51,38 50,46 44,53 42,58 46,69 39,68 38,50')
  p.fill(steel, '47,49 44,55 44,62 41,59 41,54')
  p.fill(coal, '30,33 44,30 43,40 37,46 33,41')
  p.fill(tan, '33,29 43,29 41,36 37,38 34,36')
  p.shape(white, '26,34 30,32 37,45 37,49 31,43', red)
  p.shape(white, '38,45 45,32 48,35 44,42 40,49', red)
  p.dot(36, 52, wine, 1, 13)
  p.dot(36, 53, gold, 2, 3)
  p.dot(28, 63, wine, 5)
  p.dot(40, 63, wine, 3)
  // The elbow bends up first. A second drawing foreshortens the raised forearm.
  const high = g >= 4
  p.shape(
    red,
    high ? '49,37 53,36 65,39 71,35 76,42 69,50 57,49 49,46' : '49,37 55,38 62,43 71,45 69,54 56,51 48,47',
  )
  p.fill(
    ice,
    high ? '49,38 55,37 65,41 70,37 74,42 67,47 59,47 49,44' : '49,38 54,39 64,44 69,46 67,51 54,47 48,44',
  )
  p.fill(white, high ? '50,38 65,40 62,44 52,42' : '50,38 56,40 64,45 60,46 49,42')
  p.fill(wine, high ? '61,42 63,47 59,46' : '63,45 60,50 58,49')
  const arm = brushes(c, 0, -b - (high ? 8 : g))
  arm.shape(white, '68,45 75,45 76,54 68,54 66,51')
  arm.fill(red, '70,46 72,46 73,54 70,54')
  arm.shape(coal, '75,46 79,45 84,49 83,54 79,56 75,53')
  ball(brushes(c, 78, 40 - b - (high ? 8 : g)))
  arm.shape(tan, '78,51 80,49 83,51 89,49 88,53 82,56 79,54', wine)
  arm.dot(81, 52, light, 4)
  arm.dot(87, 51, skin, 2)
  face(brushes(c, 26, 15 - b), 1, blink, joy)
  const h = brushes(c, 0, -b)
  h.shape(
    wine,
    '23,20 21,21 23,14 21,15 24,10 22,10 31,6 35,6 37,3 38,7 45,8 50,13 53,20 50,19 50,25 46,22 44,20 44,16 42,19 36,14 39,19 32,17 29,13 27,16 26,23 24,27',
  )
  h.fill(
    red,
    '23,18 25,11 29,9 35,7 42,8 48,13 51,19 46,15 46,20 40,12 40,16 34,12 35,16 30,12 28,13 25,19',
  )
  h.fill(flame, '26,13 31,9 36,8 44,10 37,10 38,12 32,10 27,14')
  h.dot(31, 10, '#ffb770', 3)
  h.dot(28, 12, '#ff9970', 2)
  h.fill(flame, '43,11 47,13 49,17')
  h.fill(red, '46,26 49,23 49,27 52,29 46,29 48,31 44,33')
  h.fill(wine, '29,14 30,17 29,20 27,24')
  h.dot(46, 27, gold, 2, 3)
  h.dot(47, 28, white)
}
// Sloping shoulders, silver forelock, lined tails and a gloved, raised hand.
function mystic(c: TrainerCanvas, b: number, blink: boolean, g: number, joy: boolean) {
  const { shape: s, fill: f, dot: d } = brushes(c, 0, 0)
  const left = g > 1
  s(
    shadow,
    left
      ? '32,52 56,54 70,96 72,108 55,96 31,95 11,109 16,80'
      : '32,52 56,54 69,96 69,108 55,96 31,95 14,109 19,80',
  )
  f(navy, '32,64 54,67 64,96 41,90 22,98')
  s(denim, '31,62 52,62 55,77 54,93 56,113 47,115 45,96 42,80 37,95 34,116 25,115 26,91')
  f(blue, '31,69 41,71 33,91 28,93')
  f(navy, '42,72 49,77 47,87 52,95 46,94')
  f(navy, '36,82 38,81 34,93 27,97 27,92')
  for (const x of [25, 46]) {
    const k = brushes(c, x, 0)
    k.shape(ice, '0,94 10,93 10,99 9,103 11,116 1,117 0,107 1,101')
    k.fill(steel, '6,95 10,94 8,104 10,115 6,113 5,104')
    k.dot(1, 97, blue, 9, 2)
    k.dot(4, 97, gold, 3, 2)
    k.dot(2, 101, white, 2, 10)
    k.shape(white, '0,113 9,113 11,118 10,122 -4,122 -4,119')
    k.fill(steel, '5,114 10,118 9,121 4,120')
    k.dot(-4, 121, denim, 15, 2)
    k.dot(0, 116, blue, 6)
  }
  s(ice, left ? '31,50 36,61 27,96 12,108 16,84' : '31,50 36,61 28,96 15,108 18,84')
  f(white, left ? '29,60 23,88 14,103 18,82' : '29,60 24,88 17,103 20,82')
  s(ice, left ? '49,53 54,51 70,93 72,108 58,97' : '49,53 54,51 68,93 69,108 57,97')
  f(white, '52,60 64,89 67,104 59,96')
  f(blue, left ? '51,60 62,87 72,105 59,96' : '51,60 61,87 69,105 58,96')
  const p = brushes(c, 0, -b)
  p.shape(navy, '30,36 26,41 24,54 20,64 26,70 33,59 34,44')
  p.fill(blue, '28,42 30,44 26,60 23,62')
  p.shape(tan, '21,67 24,66 26,70 24,75 21,74 20,71')
  p.dot(22, 68, light, 2, 4)
  p.dot(21, 64, ice, 6, 3)
  p.shape(white, '30,36 36,32 48,30 56,38 53,50 50,56 56,71 46,68 41,62 37,70 27,73 32,56 29,47')
  p.fill(steel, '32,50 38,54 33,61 35,58 29,70 33,55')
  p.fill(ice, '48,37 54,39 49,56 54,69 45,64')
  p.fill(denim, '34,39 47,34 44,62 48,70 36,70 39,57')
  p.fill(blue, '37,44 44,42 41,59 39,59')
  p.dot(32, 55, ochre, 19, 3)
  p.dot(39, 54, gold, 5, 5)
  p.dot(40, 55, white, 3, 2)
  p.fill(gold, '35,41 37,40 36,60 32,67')
  p.fill(ochre, '47,37 49,39 47,58 51,67 46,64')
  p.shape(denim, '32,30 43,28 51,30 49,37 41,43 35,40 31,36')
  p.fill(blue, '33,32 47,30 44,35 36,38')
  p.fill(sky, '32,32 45,31 40,33 34,34')
  p.shape(navy, '52,36 56,37 61,47 67,37 73,39 69,52 63,57 57,55 52,48')
  p.fill(blue, '55,38 60,49 66,43 63,52 58,52')
  p.fill(white, '51,35 56,38 58,44 54,49 51,44')
  const hand = brushes(c, Math.min(1, g), -b - Math.min(2, g))
  hand.shape(blue, '62,45 66,35 74,38 71,47 68,51')
  hand.fill(sky, '63,45 67,37 69,38 66,45')
  hand.shape(white, '65,34 68,32 76,36 75,40 65,38')
  hand.shape(
    coal,
    '67,33 65,30 63,25 65,25 68,28 68,22 70,21 71,26 73,20 75,21 74,27 77,23 79,24 77,29 80,27 81,29 76,34 73,36',
  )
  hand.fill(skin, '64,26 65,26 67,29 66,29')
  hand.dot(69, 22, light, 2, 4)
  hand.dot(73, 21, light, 2, 5)
  hand.dot(77, 24, skin, 2, 3)
  hand.dot(79, 28, skin, 2)
  hand.fill(blue, '68,28 73,27 76,29 73,33 70,32')
  hand.dot(71, 29, ice, 3, 3)
  hand.dot(72, 30, sky)
  p.shape(shadow, '29,16 53,14 56,26 53,24 55,33 49,31 46,35 32,28 28,29')
  face(brushes(c, 29, 15 - b), 2, blink, joy)
  p.shape(
    steel,
    '26,21 25,14 28,9 34,6 44,6 50,9 54,16 54,22 51,20 49,26 47,22 43,19 38,13 40,19 34,16 31,13 29,17 29,24',
  )
  p.fill(ice, '26,16 29,10 34,7 44,7 49,10 53,19 49,16 49,22 44,17 40,11 42,16 36,11 37,16 31,12 27,19')
  p.fill(white, '28,13 32,8 43,7 50,12 42,10 46,14 37,10 33,11 31,10')
  p.fill(blue, '26,17 29,13 28,19 29,22 27,20')
  p.fill(denim, '49,12 54,17 53,23 50,21 49,25')
  p.dot(50, 25, sky, 2, 5)
  p.dot(50, 27, white)
  p.dot(40, 41, gold, 3, 3)
}

function instinct(c: TrainerCanvas, b: number, blink: boolean, g: number, joy: boolean) {
  shoe(brushes(c, 20, 113), gold)
  shoe(brushes(c, 50, 112), gold)
  const { shape: s, fill: f, dot: d } = brushes(c, 0, 0)
  s(
    coal,
    '32,68 58,67 60,76 58,90 61,96 60,105 64,112 62,116 48,115 47,110 49,104 45,84 40,94 36,110 37,115 22,115 24,107 25,95 28,89 28,77',
  )
  f(slate, '32,74 42,75 37,81 33,92 28,95 31,82')
  f(ink, '34,78 44,80 36,87 40,81')
  f(slate, '47,77 57,74 55,93 53,89 50,92')
  f(ink, '25,97 36,95 31,100 37,100 33,106 36,111 26,111 28,104')
  f(ink, '48,99 58,92 56,98 60,103 51,105 57,101')
  for (let j = 0; j < 4; j++) {
    d(29 - j, 81 + 3 * j, gold, 2)
    d(31 - j, 82 + 3 * j, ochre, 2)
    d(54, 81 + j * 3, ochre, 3)
    d(55, 80 + j * 3, gold, 2)
  }
  d(26, 110, gold, 9, 2)
  d(50, 108, gold, 10, 2)
  const p = brushes(c, 0, -b)
  p.shape(coal, '54,36 60,40 62,53 68,60 63,66 55,60')
  p.fill(slate, '58,42 60,54 65,59 60,58')
  p.shape(gold, '63,59 69,58 72,62 65,67')
  p.shape(skin, '67,65 72,62 75,64 74,70 69,71 66,69')
  p.fill(tan, '67,68 74,67 73,70 68,70')
  p.dot(70, 68, rust, 1, 3)
  p.shape(ink, '27,39 36,32 51,31 59,38 54,51 61,73 52,72 47,69 39,74 26,72 30,54')
  p.fill(ochre, '33,41 48,35 53,69 34,68')
  p.fill(gold, '35,41 48,37 47,61 43,60 46,65 37,65')
  p.fill(coal, '29,43 37,42 41,62 34,71 27,72 33,62')
  p.fill(slate, '31,53 36,55 38,62 30,69 35,62')
  p.fill(coal, '51,44 55,40 54,56 59,70 53,69 50,60')
  p.shape(slate, '29,35 35,31 49,31 57,34 56,41 46,49 36,44')
  p.fill(gold, '33,34 39,39 49,32 55,35 45,45 37,41')
  p.fill(tan, '37,30 49,27 47,36 41,38 37,35')
  p.dot(44, 45, ice, 1, 12)
  p.dot(43, 55, white, 3, 4)
  p.dot(55, 45, lemon, 2)
  p.dot(36, 69, slate, 15, 2)
  p.dot(42, 68, steel, 5, 4)
  p.dot(43, 69, ink, 3, 2)
  // A fist across the chest, then a short upward pump.
  p.shape(coal, '31,36 26,35 21,39 20,46 26,53 32,55 37,47 32,44')
  p.fill(slate, '21,42 25,37 31,37 29,44 23,46')
  p.fill(ice, '22,41 25,37 30,37 31,40 26,39')
  p.fill(gold, '22,45 29,45 27,48 30,49 27,52')
  if (g > 3) p.shape(coal, '24,45 30,39 39,39 37,47 30,52')
  const arm = brushes(c, 0, -b - g)
  arm.shape(coal, '25,49 33,45 41,46 41,54 32,56 27,54')
  arm.fill(slate, '27,48 34,46 39,47 36,50 26,51')
  arm.shape(gold, '35,45 41,45 42,54 37,55')
  arm.dot(37, 46, lemon, 2, 6)
  arm.shape(tan, '41,45 45,43 53,44 54,48 52,52 44,53 41,51')
  arm.fill(skin, '42,46 47,44 52,45 52,49 45,50')
  arm.dot(45, 46, light, 6)
  arm.dot(47, 48, rust, 1, 3)
  arm.dot(50, 48, rust, 1, 3)
  arm.dot(36, 47, ink, 6, 6)
  arm.dot(37, 48, sky, 4, 4)
  arm.dot(38, 48, white, 2, 2)
  p.shape(ochre, '27,16 54,12 57,26 53,24 55,32 49,30 47,35 35,33 29,29')
  face(brushes(c, 31, 16 - b), 3, blink, joy)
  const h = brushes(c, 0, -b - Number(g > 2))
  h.shape(
    gold,
    '30,25 27,20 22,19 26,16 21,11 30,11 27,7 36,8 41,4 43,7 49,4 48,8 56,9 53,11 60,18 56,17 58,24 53,20 51,25 48,20 47,15 43,22 42,16 37,20 38,15 32,19',
  )
  h.fill(
    lemon,
    '26,13 34,12 30,9 37,10 41,6 41,9 47,6 45,10 52,10 51,12 57,16 52,15 55,20 49,16 47,12 44,18 43,14 39,17 41,12 31,17 32,15 26,17 30,14',
  )
  h.fill(white, '30,13 37,12 34,10 41,10 45,8 44,11 50,11 46,12 41,12 35,14')
  h.fill(ochre, '29,24 31,17 36,14 33,19 34,21 31,20')
  h.dot(52, 26, gold, 2, 3)
  h.dot(52, 27, white)
}
const actors = [classic, valor, mystic, instinct]
// Frame tables in 100 ms beats. The cap wearer tosses, Valor pitches,
// Mystic acknowledges the partner and Instinct checks his wrist.
const gestures = [
  [0, 5, 10, 13, 14, 13, 10, 5, 0],
  [0, 1, 2, 2, 1, 0],
  [0, 1, 2, 3, 3, 2, 1, 0],
  [0, 1, 2, 3, 3, 3, 2, 0],
]
const cheers = [
  [0, 6, 13, 20, 24, 26, 27, 26, 24, 20, 13, 6, 0],
  [0, 2, 4, 5, 6, 6, 6, 5, 4, 2, 0],
  [0, 1, 3, 5, 5, 4, 2, 1, 3, 5, 3, 1, 0],
  [0, 3, 7, 9, 9, 7, 4, 3, 6, 8, 7, 3, 0],
]
export function trainerPose(index: number, ms: number, celebrate = false) {
  const beat = Math.floor(ms / 100) % (celebrate ? 20 : 48)
  return {
    breath: Number(celebrate ? beat >= 2 && beat <= 9 : (beat + index * 3) % 32 >= 18),
    blink: !celebrate && beat === 10 + index * 3,
    gesture: (celebrate ? cheers[index][beat] : gestures[index][beat - 27]) ?? 0,
    joy: celebrate && beat >= 2 && beat <= 10,
  }
}
export function avatar(c: TrainerCanvas, index: number, ms = 0, celebrate = false) {
  const { breath, blink, gesture, joy } = trainerPose(index, ms, celebrate)
  actors[index](c, breath, blink, gesture, joy)
}
