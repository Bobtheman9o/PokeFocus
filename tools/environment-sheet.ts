import { frame, scale } from './raster'
import { PNG } from 'pngjs'
import { spawnSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { environment, defaults, times, seasons, decorations, type Settings } from '../src/environment'
import { initial } from '../src/session'
import { scene, emptyPantry } from '../src/rewards'
import { gardenFrame } from '../src/gardenFrame'
import { brush } from '../src/drawing'
const all = decorations.map((d) => d.id)
const choice: Settings = { ...defaults, weather: 'Clear', enabled: ['lantern', 'bench', 'flowers', 'pond'] }
const egg = { id: 1, species: 'squirtle', rarity: 'Common' as const, target: 30, minutes: 12 }
function garden(s: Settings, t: number, wide = true) {
  const { g, image } = frame(198, wide ? 180 : 76)
  gardenFrame(g, g, wide)(environment(s, t), initial(1), scene({ ...emptyPantry(), berries: 6 }), t, egg)
  return image
}
mkdirSync('.local', { recursive: true })
const sheet = frame(5 * 202 + 60, 4 * 184 + 22)
const glyph: Record<string, string> = {
  A: '0e11111f111111',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  G: '0e11101711110e',
  H: '1111111f111111',
  I: '0e04040404040e',
  L: '1010101010101f',
  M: '111b1515111111',
  N: '11191513111111',
  O: '0e11111111110e',
  P: '1e11111e101010',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  U: '1111111111110e',
  W: '11111115151b11',
  Y: '11110a04040404',
}
function label(value: string, x: number, y: number, color: string) {
  const { box } = brush(sheet.g)
  for (const [i, l] of [...value.toUpperCase()].entries()) {
    if (l === ' ') continue
    for (let row = 0; row < 7; row++) {
      const bits = Number.parseInt(glyph[l].slice(2 * row, 2 * row + 2), 16)
      for (let j = 0; j < 5; j++)
        if (bits & (16 >> j)) box(x - 3 * value.length + 6 * i + j, y + row, 1, 1, color)
    }
  }
}
brush(sheet.g).box(0, 0, sheet.image.width, sheet.image.height, '#252640')
times.forEach((v, i) => label(v, 159 + 202 * i, 8, '#fff0c1'))
seasons.forEach((v, i) => label(v, 29, 108 + 184 * i, ['#ffb5ce', '#e2f995', '#ffc374', '#ade2ff'][i]))
for (const [row, season] of seasons.entries())
  for (const [i, time] of times.entries()) {
    const pic = garden({ ...choice, time, season }, 11780)
    PNG.bitblt(pic, sheet.image, 0, 0, 198, 180, 60 + 202 * i, 22 + 184 * row)
  }
writeFileSync('art/environment-review.png', PNG.sync.write(scale(sheet.image, 2)))
const views: Settings[] = [
  { ...choice, time: 'Night', season: 'Summer', enabled: all },
  { ...choice, time: 'Sunset', season: 'Autumn', weather: 'Heavy rain' },
  { ...choice, time: 'Sunrise', season: 'Winter', weather: 'Snow' },
  { ...choice, time: 'Daytime', season: 'Spring', weather: 'Partly cloudy', enabled: all },
  { ...choice, time: 'Golden hour', season: 'Autumn', enabled: all },
  { ...choice, time: 'Sunrise', season: 'Summer', weather: 'Morning fog' },
]
const detail = frame(606, 522)
for (const [i, s] of views.entries()) {
  const x = 202 * (i % 3),
    y = 261 * Math.floor(i / 3)
  PNG.bitblt(garden(s, 11052), detail.image, 0, 0, 198, 180, x, y)
  PNG.bitblt(garden(s, 11052, false), detail.image, 0, 0, 198, 76, x, y + 182)
}
writeFileSync('.local/environments.png', PNG.sync.write(scale(detail.image, 2)))
if (process.argv.includes('--gif')) {
  const data: Buffer[] = []
  const frames = [views[1], views[0], { ...views[3], weather: 'Light rain' as const }]
  for (let i = 0; i < 96; i++) {
    const out = frame(198 * 3, 180)
    for (const [j, s] of frames.entries()) {
      const t = 10500 + i * 80,
        pic = garden(s, t)
      PNG.bitblt(pic, out.image, 0, 0, 198, 180, j * 198, 0)
    }
    data.push(scale(out.image, 2).data)
  }
  const r = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgba',
      '-video_size',
      '1188x360',
      '-framerate',
      '12.5',
      '-i',
      'pipe:0',
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      '-loop',
      '0',
      'art/environment.gif',
    ],
    { input: Buffer.concat(data) },
  )
  if (r.status !== 0) throw r.error ?? Error(r.stderr.toString())
}
