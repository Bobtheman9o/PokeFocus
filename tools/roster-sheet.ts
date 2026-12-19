import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { frame, scale } from './raster'
import { brush, hero, pickupFrame } from '../src/harvestArt'
import { companions } from '../src/companions'

const poses = ['Idle', 'Running', 'Climbing', 'Traversing', 'Celebrating'] as const
const sheet = frame(408, companions.length * 54)
for (const [row, d] of companions.entries()) {
  const y = row * 54
  const { box } = brush(sheet.g)
  box(0, y, 408, 54, row % 2 ? '#ffedcd' : '#bde6d1')
  for (const [j, pose] of poses.entries())
    hero(sheet.g, 5 + j * 53, y + 3, pose, j === 0 ? 0 : 3 * d.timing[pose][1], false, d.id)
  for (const [j, ms] of [1440, 2110].entries()) {
    const tile = frame(64, 48)
    tile.g.fillStyle = row % 2 ? '#ffedcd' : '#bde6d1'
    tile.g.fillRect(0, 0, 64, 48)
    pickupFrame(tile.g, ms, 5, 0, d.id)
    PNG.bitblt(tile.image, sheet.image, 0, 0, 64, 48, 270 + j * 68, y + 3)
  }
}
writeFileSync('art/companions.png', PNG.sync.write(scale(sheet.image, 3)))
if (process.argv.includes('--gif')) {
  const data: Buffer[] = []
  for (let ms = 0; ms < 4800; ms += 50) {
    const tile = frame(70 * companions.length, 62)
    const { box, oval } = brush(tile.g)
    box(0, 0, 70 * companions.length, 62, '#384256')
    for (const [j, d] of companions.entries()) {
      const x = j * 70 + 2,
        y = 2
      box(x, y, 66, 58, j % 2 ? '#ffebc1' : '#c6efdc')
      oval(x + (ms < 3240 ? 32 : 27), y + 51, 17, 3, '#9bba86')
      if (ms < 2000) hero(tile.g, x + 8, y + 4, ms < 900 ? 'Idle' : 'Running', ms, false, d.id)
      else if (ms < 3000) hero(tile.g, x + 8, y + 4, 'Celebrating', ms - 2000, false, d.id)
      else {
        const walk = ms >= 4200
        d.carry(
          tile.g,
          x + (d.id === 'pikachu' ? 31 : 37),
          y + 51,
          walk ? Math.floor((ms - 4200) / 82) : Math.min(8, Math.floor((ms - 3000) / 130)),
          walk,
          5,
          0,
        )
      }
    }
    data.push(scale(tile.image, 3).data)
  }
  const result = spawnSync(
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
      String(210 * companions.length) + 'x186',
      '-framerate',
      '20',
      '-i',
      'pipe:0',
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      '-loop',
      '0',
      'art/companions.gif',
    ],
    { input: Buffer.concat(data) },
  )
  if (result.status !== 0) throw result.error ?? Error(result.stderr.toString())
}
