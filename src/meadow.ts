// Static 198 × 76 postcard. A seeded brush keeps the grass and canopy
// identical across renders. Only the companion canvas is animated.
export function meadow(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!
  let seed = 846
  const rand = (n: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % n
  }
  function rect(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = '#' + c
    g.fillRect(x, y, w, h)
  }
  function oval(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let i = -ry; i <= ry; i++) {
      const w = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.25)) ** 2))
      rect(cx - w, cy + i, w * 2 + 1, 1, c)
    }
  }
  ;['80cfe8', '8cd9ec', 'a3e4ee', 'b7eced', 'd4f1dc'].forEach((c, i) => rect(0, 10 * i, 198, 10, c))
  function cloud(x: number, y: number) {
    for (const dy of [2, 0]) {
      const c = dy ? 'd9f4f1' : 'fffbe1'
      rect(x, y + dy, 30, 2, c)
      rect(x + 3, y - 2 + dy, 24, 3, c)
      rect(x + 7, y - 5 + dy, 15, 4, c)
      rect(x + 10, y - 7 + dy, 8, 2, c)
      rect(x + 20, y - 3 + dy, 4, 3, c)
    }
    rect(x - 6, y + 1, 4, 1, 'fffbe1')
    rect(x + 32, y, 4, 1, 'fffbe1')
  }
  cloud(37, 13)
  cloud(121, 18)
  cloud(77, 5)
  cloud(154, 8)
  for (const [x, y, r] of [
    [4, 48, 42],
    [40, 49, 26],
    [69, 48, 23],
    [111, 52, 30],
    [153, 49, 29],
    [183, 46, 22],
  ]) {
    oval(x, y, r, Math.round(r * 0.75), '91cbbb')
    oval(x + 6, y + 1, r - 4, Math.round(r * 0.75), '78bcb1')
  }
  for (let i = 0; i < 75; i++) {
    const x = rand(198),
      y = 32 + rand(8)
    oval(x, y + 6, 7, 9, '509d91')
    oval(x + 2, y + 5, 6, 6, '6ab48a')
    rect(x, y, 3, 2, 'a0d27c')
  }
  rect(0, 42, 198, 34, 'a6d86e')
  rect(0, 42, 198, 3, '82c665')
  rect(0, 48, 198, 2, 'cbe985')
  oval(96, 60, 78, 10, 'bee679')
  oval(100, 62, 49, 8, 'd2e880')
  for (let i = 0; i < 320; i++) {
    const x = rand(198),
      y = 43 + rand(34)
    rect(x, y, 1 + rand(5), 1, ['97ce62', '99cd65', 'def18f', 'f5ed9c'][rand(4)])
    if (rand(5) === 0) {
      rect(x, y - 1, 1, 1, '71b959')
      rect(x + 2, y - 2, 1, 2, '71b959')
    }
  }
  for (const start of [-2, 139]) {
    rect(start, 42, 61, 6, '925d43')
    rect(start, 42, 61, 2, 'ffe0a2')
    rect(start, 44, 61, 2, 'db9958')
    for (let x = start + 2; x < start + 61; x += 17) {
      rect(x, 39, 6, 13, '805542')
      rect(x + 1, 38, 4, 13, '805542')
      rect(x + 1, 39, 4, 10, 'da965e')
      rect(x + 1, 39, 3, 2, 'ffe2a5')
      rect(x + 1, 41, 1, 8, 'f7c77f')
      rect(x + 3, 44, 1, 1, '925d43')
    }
  }
  function leaves(x: number, y: number, r: number) {
    oval(x, y + 2, r, r - 1, '2f7662')
    oval(x, y, r, r - 2, '489257')
    oval(x - 1, y - 2, r - 1, r - 3, '68b755')
    for (let i = 0; i < r * 3; i++) {
      const a = rand(2 * r) - r,
        b = rand(r) - r + 1
      if (a * a + b * b < r * r - 4) {
        const c = b < -r / 2 ? 'b2df61' : rand(2) ? '8bd45d' : '469955'
        rect(x + a, y + b, 3, 1, c)
        rect(x + a + 1, y + b - 1, 2, 1, c)
      }
    }
  }
  for (const x of [7, 191]) {
    oval(x, 52, 27, 5, '79b957')
    rect(x - 10, 9, 21, 45, '613f41')
    rect(x - 8, 20, 17, 32, '95583e')
    rect(x - 5, 20, 9, 31, 'bb7543')
    for (let i = 0; i < 11; i++) rect(x - 6 + rand(15), 26 + rand(17), 2, 3 + rand(6), '794338')
    for (let i = 0; i < 9; i++) {
      rect(x - 10 - i, 46 + i, 21 + i * 2, 2, '71453b')
      rect(x - 7 - i, 46 + i, 6, 1, 'ac6941')
      rect(x + 1 + i, 46 + i, 4, 1, 'd68a4b')
    }
    for (let j = 0; j < 12; j++) leaves(x + rand(43) - 21, rand(18) + 3, 9 + rand(7))
    for (let j = 0; j < 6; j++) leaves(x + rand(71) - 35, rand(8) - 4, 10 + rand(7))
    for (let j = 0; j < 5; j++) leaves(x + rand(39) - 19, 56 + rand(8), 7 + rand(4))
  }
  for (let i = 0; i < 25; i++) {
    const x = rand(198),
      y = 51 + rand(25)
    if (Math.abs(x - 99) < 30) continue
    rect(x, y, 1, 4, '408552')
    rect(x - 2, y + 2, 2, 1, '479554')
    rect(x + 1, y + 1, 2, 1, '479554')
    const c = ['fffbe1', 'f97b6d', 'fffbe1', 'ffb0ac'][rand(4)]
    rect(x - 2, y - 1, 5, 2, c)
    rect(x - 1, y - 2, 3, 4, c)
    rect(x, y - 1, 1, 2, 'f39936')
  }
  for (let i = 0; i < 10; i++) leaves(i < 5 ? i * 8 : 198 - (i - 5) * 8, 78 + rand(6), 9 + rand(4))
  oval(101, 65, 21, 3, '94c35b')
  oval(101, 65, 15, 2, '78ac55')
}
