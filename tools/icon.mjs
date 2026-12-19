import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'

// A sprouting study clock nestled between the pages. Hand-tuned small glyph for the tray.
const colours = {
  '#': '322c40',
  b: '305469',
  c: '43898c',
  w: 'fff8df',
  s: 'e5b474',
  y: 'ffdc6b',
  o: 'e58742',
  r: 'da5947',
  l: 'b8ed70',
  g: '529e55',
  a: '9b704d',
}
function render(size) {
  const small = size < 32
  const n = small ? 16 : 32
  const grid = Array.from({ length: n }, () => Array(n).fill('.'))
  const box = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = c
  }
  const row = (x, y, str) =>
    [...str].forEach((c, i) => {
      if (c !== '.') grid[y][x + i] = c
    })
  if (small) {
    ;[
      '.........#####..',
      '..#####.#lllg#..',
      '..#lllg##llgg#..',
      '..##ggg##gg##...',
      '....########....',
      '...##oyyyyo##...',
      '...#oywwwwyo#...',
      '.###yww#wwwy###.',
      '##w#yw####wy#w##',
      '#bw#oywwwwyo#wb#',
      '#bww#oyyyyo#wwb#',
      '#bwww######wwwb#',
      '#bsswwwwwwwwssb#',
      '#bbbssssssssbbb#',
      '.####bbrrbb####.',
      '.....######.....',
    ].forEach((s, y) => row(0, y, s))
  } else {
    // Cover and rising leaves
    box(14, 4, 4, 10, '#')
    ;['########', ' #llllll##', ' #ylllllg#', ' ##llgggg##', '  ##gggggg#', '    #######'].forEach(
      (s, y) => {
        const leaf = s.replaceAll(' ', '.')
        row(5, y + 2, leaf)
        row(27 - leaf.length, y, [...leaf].reverse().join(''))
      },
    )
    box(1, 17, 30, 11, '#')
    box(2, 16, 28, 13, '#')
    box(5, 28, 22, 2, '#')
    box(11, 29, 10, 2, '#')
    box(2, 18, 28, 9, 'b')
    box(3, 17, 26, 11, 'c')
    box(5, 27, 22, 2, 'b')
    box(11, 28, 10, 2, 'b')
    for (let x = 3; x <= 15; x++) {
      const d = x < 8 ? 0 : x < 12 ? 1 : x < 14 ? 2 : 3
      for (const i of [x, 31 - x]) {
        box(i, 14 + d, 1, 13, '#')
        box(i, 15 + d, 1, 11, 's')
        box(i, 15 + d, 1, 9, 'w')
        box(i, 17 + d, 1, 1, 's')
        if (x > 4 && x < 12) box(i, 20 + d, 1, 1, 's')
      }
    }
    box(15, 23, 2, 5, 'a')
    box(19, 24, 4, 8, '#')
    box(20, 25, 2, 6, 'r')
    box(20, 30, 1, 1, '#')
    const disk = (rad, c, dy = 0) => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) if ((x - 15.5) ** 2 + (y - 14.5 - dy) ** 2 < rad ** 2) grid[y][x] = c
    }
    disk(10, '#')
    disk(8.7, 'o')
    disk(8, 'y', -1)
    disk(6.7, 'a')
    disk(6.1, 'w')
    box(15, 10, 2, 6, '#')
    box(16, 14, 4, 2, '#')
    box(15, 14, 2, 2, 'r')
    box(10, 14, 1, 2, 'o')
    box(15, 19, 2, 1, 'o')
    box(11, 8, 2, 1, 'w')
    box(9, 10, 1, 2, 'w')
  }
  const png = new PNG({ width: size, height: size })
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const c = colours[grid[Math.floor((y * n) / size)][Math.floor((x * n) / size)]]
      png.data.writeUInt32BE(c ? parseInt(c + 'ff', 16) : 0, 4 * (y * size + x))
    }
  return PNG.sync.write(png)
}
const sizes = [16, 24, 32, 48, 64, 128, 256]
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let pos = header.length
const parts = sizes.map((s, i) => {
  const b = render(s),
    offset = 6 + 16 * i
  header[offset] = header[offset + 1] = s % 256
  header.writeUInt16LE(1, offset + 4)
  header.writeUInt16LE(32, offset + 6)
  header.writeUInt32LE(b.length, offset + 8)
  header.writeUInt32LE(pos, offset + 12)
  pos += b.length
  return b
})
writeFileSync('packaging/PokeFocus.ico', Buffer.concat([header, ...parts]))
writeFileSync('packaging/mark.png', parts.at(-1))
writeFileSync('packaging/tray.png', parts[0])
