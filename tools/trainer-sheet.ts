import { writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { PNG } from 'pngjs'
import { frame, scale } from './raster'
import { avatar } from '../src/trainers'
import { avatars } from '../src/progression'
const out = 'art/trainers/'
mkdirSync(out, { recursive: true })
const save = (name: string, image: PNG) => writeFileSync(out + name + '.png', PNG.sync.write(image))
function pose(i: number, ms: number, joy = false) {
  const tile = frame(96, 128)
  avatar(tile.g, i, ms, joy)
  return tile.image
}
function line(ms: number, joy = false) {
  const f = frame(96 * avatars.length, 128)
  avatars.forEach((_, i) => {
    f.g.fillStyle = i % 2 ? '#55547e' : '#ffe6b4'
    f.g.fillRect(96 * i, 0, 96, 128)
    f.g.fillStyle = i % 2 ? '#39365b' : '#d99d79'
    for (let y = -3; y <= 3; y++) {
      const w = Math.round(28 * Math.sqrt(1 - (y * y) / 11))
      f.g.fillRect(i * 96 + 43 - w, 122 + y, w * 2, 1)
    }
    const tile = pose(i, ms, joy)
    for (let j = 0; j < 96 * 128; j++)
      if (tile.data[j * 4 + 3])
        f.image.data.writeUInt32LE(
          tile.data.readUInt32LE(j * 4),
          4 * (Math.floor(j / 96) * f.image.width + i * 96 + (j % 96)),
        )
  })
  return f.image
}
save('native', line(0))
save('lineup', scale(line(0), 3))
save('cheer', scale(line(500, true), 3))
avatars.forEach((a, i) => {
  const sheet = frame(96 * 12, 256)
  for (let j = 0; j < 12; j++)
    for (let row = 0; row < 2; row++) {
      const ms = row
        ? j * 100
        : [0, 1000 + i * 300, 2300, 2700, 2800, 2900, 3000, 3100, 3200, 3300, 3400, 3500][j]
      PNG.bitblt(pose(i, ms, !!row), sheet.image, 0, 0, 96, 128, j * 96, row * 128)
    }
  save(a.toLowerCase().replace(' ', '-'), sheet.image)
})
if (process.argv.includes('--gif'))
  for (const joy of [false, true]) {
    const frames = Array.from({ length: joy ? 20 : 48 }, (_, j) => line(j * 100, joy).data)
    const r = spawnSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-s',
        line(0).width + 'x128',
        '-r',
        '10',
        '-i',
        'pipe:0',
        '-filter_complex',
        '[0:v]split[a][b];[a]palettegen[p];[b]scale=iw*3:ih*3:flags=neighbor[c];[c][p]paletteuse=dither=none',
        '-loop',
        '0',
        out + (joy ? 'celebration' : 'idle') + '.gif',
      ],
      { input: Buffer.concat(frames) },
    )
    if (r.status) throw Error(r.stderr.toString())
  }
