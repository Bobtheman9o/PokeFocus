import { PNG } from 'pngjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { initial } from '../src/session'
import { growth, scene, emptyPantry, type Scene } from '../src/rewards'
import { meadow } from '../src/meadow'
import { clearing } from '../src/clearing'
import { brush, spark, pickupFrame, berry, fruitIcon } from '../src/harvestArt'

const frame = (width: number, height: number) => {
  const image = new PNG({ width, height })
  const colors = new Map<string, number>()
  const g = {
    fillStyle: '',
    fillRect(x: number, y: number, w: number, h: number) {
      const c = this.fillStyle
      let color = colors.get(c)
      if (!color) {
        const hex = c === 'white' ? 'ffffff' : c.slice(1)
        color = (parseInt(hex.slice(4, 6) + hex.slice(2, 4) + hex.slice(0, 2), 16) + 0xff000000) >>> 0
        colors.set(c, color)
      }
      for (let b = Math.max(0, y); b < Math.min(height, y + h); b++)
        for (let a = Math.max(0, x); a < Math.min(width, x + w); a++)
          image.data.writeUInt32LE(color, 4 * (width * b + a))
    },
  }
  return { image, g }
}
function scale(input: PNG, factor: number) {
  const out = new PNG({ width: input.width * factor, height: input.height * factor })
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++)
      out.data.writeUInt32LE(
        input.data.readUInt32LE((Math.floor(y / factor) * input.width + Math.floor(x / factor)) * 4),
        (y * out.width + x) * 4,
      )
  return out
}
function art(sc: Scene, time: number, large = false) {
  const { image, g } = frame(198, large ? 180 : 76)
  meadow(g, large)
  clearing(g, initial(1), sc, time, large)
  return image
}
const base = () => scene({ ...emptyPantry(), berries: 6 })
const delivery = { ...base(), trip: { start: 0, rate: 1, amount: 5, first: 0 } }
const meal = {
  ...base(),
  meal: { start: 0, rate: 1, count: 5, before: 0 },
  pantry: { ...emptyPantry(), berries: 1, eaten: 5 },
}
mkdirSync('.local', { recursive: true })
function sheet() {
  const { image, g } = frame(604, 600)
  g.fillStyle = '#feefcc'
  g.fillRect(0, 0, 604, 600)
  const paste = (pic: PNG, x: number, y: number) =>
    PNG.bitblt(pic, image, 0, 0, pic.width, pic.height, x, y)
  for (const [i, t] of [0, 430, 1000, 1270, 1410, 1670, 1940, 2400, 2720].entries()) {
    const tile = frame(64, 48)
    tile.g.fillStyle = '#b2dec6'
    tile.g.fillRect(0, 0, 64, 48)
    pickupFrame(tile.g, t, 5, 0)
    paste(tile.image, 6 + i * 66, 4)
  }
  for (const [i, t] of [3750, 4450, 4990].entries()) paste(art(delivery, t), 3 + i * 200, 55)
  for (const [i, t] of [420, 850, 1220, 1520, 2010, 2700, 3100, 3950, 4800].entries())
    paste(art(meal, t), 3 + (i % 3) * 200, 134 + Math.floor(i / 3) * 78)
  for (const [i, eaten] of growth.entries())
    paste(
      art(scene({ ...emptyPantry(), berries: 4, eaten }), 1820),
      3 + (i % 3) * 200,
      368 + Math.floor(i / 3) * 78,
    )
  for (let i = 0; i < 7; i++) {
    fruitIcon(g, 412 + i * 27, 462, i)
    berry(g, 420 + i * 27, 495, i)
  }
  for (const [i, t] of [2000, 3880, 4410].entries())
    paste(art(i === 0 ? base() : delivery, t), 3 + i * 200, 524)
  writeFileSync('art/garden-review.png', PNG.sync.write(scale(image, 2)))
  writeFileSync('.local/clearing.png', PNG.sync.write(scale(art(base(), 4100, true), 3)))
}
sheet()

// The blue strip represents the desktop. Compose both windows here so
// a recording of the user's screen is never needed.
function preview() {
  const frames: Buffer[] = []
  const trip = { ...delivery, pantry: { ...emptyPantry(), berries: 5 } }
  const bite = { ...meal, meal: { ...meal.meal, start: 6000 }, pantry: { ...emptyPantry(), eaten: 5 } }
  for (let t = 0; t < 11500; t += 62.5) {
    const { image, g } = frame(198, 238)
    const { box, oval } = brush(g)
    box(0, 0, 198, 58, '#303461')
    for (let j = 0; j < 7; j++)
      box(
        0,
        j * 9,
        198,
        9,
        ['#37365d', '#393967', '#3d4074', '#424880', '#48518d', '#4d5b9c', '#5a69aa'][j],
      )
    for (let j = 0; j < 18; j++) {
      const x = 5 + ((j * 61) % 192),
        y = 5 + ((j * 97) % 43)
      if ((t + j * 1230) % 4700 < 500) spark(g, x, y, 1)
      else box(x, y, 1, 1, '#93a7dc')
    }
    for (let j = 0; j < 5; j++) {
      const x = 82 + j * 23,
        y = 26
      oval(x, y + 1, 10, 10, '#6568a0')
      oval(x, y, 10, 10, '#303461')
      if (t > 600 + j * 160 && t < 6650 + j * 90)
        fruitIcon(
          g,
          x - 8,
          y - 8 - Math.round(Math.sin(Math.min(1, (t - 600 - j * 160) / 400) * Math.PI) * 3),
          j,
        )
    }
    box(0, 54, 198, 4, '#352f4d')
    box(0, 55, 198, 2, '#ffdea4')
    if (t < 3100) {
      const tile = frame(64, 48)
      pickupFrame(tile.g, t, 5, 0)
      for (let j = 0; j < 64 * 48; j++)
        if (tile.image.data[4 * j + 3])
          image.data.writeUInt32LE(
            tile.image.data.readUInt32LE(j * 4),
            4 * ((6 + Math.floor(j / 64)) * 198 + (j % 64)),
          )
    }
    PNG.bitblt(art(t < 6000 ? trip : bite, t, true), image, 0, 0, 198, 180, 0, 58)
    frames.push(scale(image, 2).data)
    if (t === 1625 || t === 4312.5 || t === 7312.5)
      writeFileSync('.local/review-' + t + '.png', PNG.sync.write(scale(image, 2)))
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
      '396x476',
      '-framerate',
      '16',
      '-i',
      'pipe:0',
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      '-loop',
      '0',
      'art/garden-preview.gif',
    ],
    { input: Buffer.concat(frames) },
  )
  if (result.status !== 0) throw result.error ?? Error(result.stderr.toString())
}
if (process.argv.includes('--gif')) preview()
