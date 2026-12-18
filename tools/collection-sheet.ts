import { PNG } from 'pngjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { frame, scale } from './raster'
import { egg, hatch, nest } from '../src/eggArt'
import { hero, pickupFrame } from '../src/harvestArt'
import { meadow } from '../src/meadow'
import { clearing } from '../src/clearing'
import { initial } from '../src/session'
import { scene } from '../src/rewards'
import { rarities, stages } from '../src/collection'
import { actions } from '../src/clips'

mkdirSync('.local', { recursive: true })
const { g, image } = frame(600, 474)
g.fillStyle = '#ffefc9'
g.fillRect(0, 0, 600, 474)
for (const [i, p] of actions.entries())
  hero(g, 11 + (i % 12) * 48, Math.floor(i / 12) * 50, p, 228, false, 'squirtle')
for (let i = 0; i < 8; i++) {
  const tile = frame(64, 48)
  tile.g.fillStyle = '#b9e2c6'
  tile.g.fillRect(0, 0, 64, 48)
  pickupFrame(tile.g, [10, 515, 1030, 1430, 1880, 2220, 2450, 2770][i], 5, 0, 'squirtle')
  PNG.bitblt(tile.image, image, 0, 0, 64, 48, 13 + i * 72, 102)
}
for (const [i, rarity] of rarities.entries()) {
  for (const [j, p] of stages.entries()) egg(g, 30 + j * 42, 189 + 38 * i, rarity, p, 1750)
}
const backdrop = frame(198, 180)
meadow(backdrop.g, true)
function timed(t: number) {
  const tile = frame(198, 180)
  PNG.bitblt(backdrop.image, tile.image, 0, 0, 198, 180, 0, 0)

  hatch(tile.g, 'Common', 'squirtle', t)
  return tile.image
}
for (const [i, t] of [0, 1470, 2940, 3460].entries()) {
  const frame = timed(t)
  PNG.bitblt(frame, image, 30, 18, 132, 120, 278 + (i % 2) * 151, 159 + Math.floor(i / 2) * 139)
}
const large = frame(198, 180)
meadow(large.g, true)
clearing(
  large.g,
  initial(1),
  { ...scene(), partner: 'squirtle', pantry: { ...scene().pantry, eaten: 360 } },
  4200,
  true,
)
nest(large.g)
egg(large.g, 146, 76, 'Common', 45, 1200)
nest(large.g, true)
PNG.bitblt(large.image, image, 0, 31, 198, 110, 24, 360)
for (let i = 0; i < 6; i++)
  hero(
    g,
    266 + i * 54,
    424,
    ['Walking', 'Running', 'Climbing', 'Hanging', 'Washing', 'Celebrating'][i] as (typeof actions)[number],
    350,
    false,
    'squirtle',
  )
writeFileSync('art/collection-review.png', PNG.sync.write(scale(image, 2)))
if (process.argv.includes('--gif')) {
  const data: Buffer[] = []
  for (let t = 0; t < 5600; t += 50) data.push(scale(timed(t), 2).data)
  const cmd = spawnSync(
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
      '396x360',
      '-framerate',
      '20',
      '-i',
      'pipe:0',
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      '-loop',
      '0',
      'art/hatching.gif',
    ],
    { input: Buffer.concat(data) },
  )
  if (cmd.status !== 0) throw cmd.error ?? Error(cmd.stderr.toString())
}
