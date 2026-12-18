import { caption } from './glyphs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { PNG } from 'pngjs'
import { companions } from '../src/companions'
import {
  inspectFrame,
  timing,
  inspectActions,
  originalActions as old,
  type Action,
} from '../src/inspection'
import { frame, scale } from './raster'

const target = 'art/review'
mkdirSync(target, { recursive: true })
const baseline = PNG.sync.read(readFileSync(target + '/baseline.png'))
const quick = process.argv.includes('--quick')
const samples = new Map<string, ReturnType<typeof inspectFrame>>()
function sheet(cols: number, rows: number, basket = false) {
  const w = basket ? 66 : 50,
    h = 51
  const { g, image } = frame(w * cols, h * rows)
  g.fillStyle = '#213047'
  g.fillRect(0, 0, image.width, image.height)
  function show(
    col: number,
    row: number,
    k: number,
    action: Action,
    i: number,
    dark = false,
    before = false,
  ) {
    const id = companions[k].id
    const key = [id, action, i].join('/')
    if (!samples.has(key)) samples.set(key, inspectFrame(id, action, i))
    const { rgba, width } = samples.get(key)!
    const x = w * col,
      y = h * row
    g.fillStyle = dark ? '#27324b' : '#fdf1d9'
    g.fillRect(x, y, w, h)
    g.fillStyle = dark ? '#465676' : '#dfc99e'
    const top = ['Traversing', 'Hanging', 'Looking down'].includes(action)
    if (['Climbing', 'Grabbing', 'Descending'].includes(action))
      g.fillRect(x + (w - width) / 2 + (action === 'Descending' ? -1 : width), y, 1, h)
    else g.fillRect(x, y + (top ? 0 : 49), w, 1)
    for (let j = 0; j < rgba.length; j++) {
      const u = j % width,
        v = Math.floor(j / width)
      const color = before
        ? baseline.data.readUInt32LE(
            4 * (((old.length * k + old.indexOf(action)) * 48 + v) * 640 + i * 64 + (64 - width) / 2 + u),
          )
        : rgba[j]
      if (color) image.data.writeUInt32LE(color, 4 * ((y + 1 + v) * image.width + x + (w - width) / 2 + u))
    }
  }
  function save(
    name: string,
    factor: number,
    labels?: { title: string; rows: readonly string[]; cols: readonly string[] },
  ) {
    let output = image
    if (labels) {
      const l = 60,
        t = 18
      const panel = frame(image.width + l, image.height + t)
      panel.g.fillStyle = '#18243b'
      panel.g.fillRect(0, 0, panel.image.width, panel.image.height)
      PNG.bitblt(image, panel.image, 0, 0, image.width, image.height, l, t)
      const label = (title: string, x: number, y: number, color: string) => {
        panel.g.fillStyle = color
        caption(title, (i, j) => panel.g.fillRect(x + i, y + j, 1, 1))
      }
      label(labels.title, 4, 6, '#ffd680')
      labels.cols.forEach((v, i) =>
        label(v, l + i * w + Math.floor((w - 4 * v.length) / 2), 6, i % 2 ? '#baf3ce' : '#ffedcd'),
      )
      labels.rows.forEach((v, i) => label(v, 4, t + h * i + 23, i % 2 ? '#baf3ce' : '#ffedcd'))
      output = panel.image
    }

    const path = name.startsWith('.') ? name : target + '/' + name
    writeFileSync(
      path + '.png',
      PNG.sync.write(factor === 1 ? output : scale(output, factor), { deflateStrategy: 0 }),
    )
  }
  return { show, save, image }
}
const travel: Action[] = [
  'Walking',
  'Running',
  'Jumping',
  'Grabbing',
  'Climbing',
  'Ceiling grab',
  'Traversing',
  'Hanging',
  'Looking down',
  'Wall turn',
  'Descending',
  'Landing',
]
const reactions: Action[] = [
  'Wave',
  'Petting',
  'Annoyed',
  'Dragging',
  'Confused',
  'Double click',
  'Sleeping',
]
const picks: Action[] = [
  'Idle',
  'Walking',
  'Running',
  'Climbing',
  'Traversing',
  'Celebrating',
  'Wave',
  'Pickup',
  'Carrying',
]
function fillRow(grid: ReturnType<typeof sheet>, r: number, k: number, a: Action, dark: boolean) {
  const [n] = timing(companions[k].id, a)
  for (let i = 0; i < Math.min(n, 10); i++)
    grid.show(i, r, k, a, n <= 10 ? i : Math.floor((i * n) / 10), dark)
}
const names = companions.map((c) => c.name)
const columns = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0'))
if (quick) {
  const ids = process.argv
    .slice(2)
    .filter((s) => /^[0-7]$/.test(s))
    .map(Number)
  mkdirSync('.local', { recursive: true })
  for (const k of ids) {
    const s = sheet(10, travel.length)
    travel.forEach((a, r) => fillRow(s, r, k, a, r % 2 === 1))
    s.save('.local/travel' + k, 2)
    const moments = inspectActions.filter((a) => !travel.includes(a))
    const poses = sheet(10, moments.length, true)
    moments.forEach((a, r) => fillRow(poses, r, k, a, r % 2 === 1))
    poses.save('.local/poses' + k, 1, { title: names[k], rows: moments, cols: columns(10) })
  }
} else {
  for (const [k, c] of companions.entries()) {
    const s = sheet(10, inspectActions.length, true)
    inspectActions.forEach((a, r) => fillRow(s, r, k, a, r % 2 === 1))
    s.save(c.id, 3, { title: c.name, rows: inspectActions, cols: columns(10) })
  }
  for (const a of ['Running', 'Climbing', 'Traversing', 'Walking'] as const) {
    const s = sheet(a === 'Running' || a === 'Traversing' ? 10 : 8, 8)
    companions.forEach((_, k) => {
      for (let i = 0; i < s.image.width / 50; i++) s.show(i, k, k, a, i, k % 2 === 1)
    })
    s.save(a.toLowerCase(), 3, { title: a, rows: names, cols: columns(s.image.width / 50) })
  }
  for (const [name, list] of [
    ['comparison', ['Idle', 'Climbing', 'Traversing', 'Wave', 'Carrying']],
    ['basket', ['Pickup', 'Pickup', 'Carrying', 'Carrying']],
    ['reactions', reactions],
  ] as const) {
    const compare = name !== 'reactions'
    const s = sheet(list.length * (compare ? 2 : 1), 8, name !== 'reactions')
    companions.forEach((_, k) =>
      list.forEach((a, j) => {
        const i = name === 'basket' ? [3, 7, 0, 5][j] : 3
        if (compare) s.show(2 * j, k, k, a, i, k % 2 === 1, true)
        s.show(compare ? 2 * j + 1 : j, k, k, a, i, k % 2 === 1)
      }),
    )
    s.save(name, 3, { title: name, rows: names, cols: compare ? list.flatMap((a) => ['Before', a]) : list })
  }
  for (const factor of [1, 2, 3, 4]) {
    const s = sheet(picks.length, 8, true)
    companions.forEach((_, k) => picks.forEach((a, j) => s.show(j, k, k, a, 3, (k + j) % 2 === 1)))
    s.save('gallery-' + factor, factor, { title: 'PokeFocus', rows: names, cols: picks })
  }
  if (process.argv.includes('--gif')) {
    const data: Buffer[] = []
    const reel: Action[] = [
      'Running',
      'Jumping',
      'Climbing',
      'Ceiling grab',
      'Traversing',
      'Wall turn',
      'Descending',
      'Landing',
      'Wave',
      'Petting',
      'Pickup',
      'Carrying',
    ]
    for (const a of reel) {
      const [n, step] = timing('pikachu', a)
      for (let t = 0; t < n * step; t += 50) {
        const s = sheet(4, 2, true)
        companions.forEach((c, k) => {
          const [length, ms] = timing(c.id, a)
          s.show(
            k % 4,
            Math.floor(k / 4),
            k,
            a,
            Math.min(length - 1, Math.floor(t / ms)),
            (k + Math.floor(k / 4)) % 2 === 0,
          )
        })
        data.push(s.image.data)
      }
    }
    for (const fps of [20, 10]) {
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
          '264x102',
          '-framerate',
          String(fps),
          '-i',
          'pipe:0',
          '-filter_complex',
          '[0:v]split[a][b];[a]palettegen[p];[b]scale=792:306:flags=neighbor[c];[c][p]paletteuse=dither=none:diff_mode=rectangle',
          '-loop',
          '0',
          target + '/' + (fps === 20 ? 'full' : 'half') + '.gif',
        ],
        { input: Buffer.concat(data) },
      )
      if (r.status !== 0) throw r.error ?? Error(r.stderr.toString())
    }
  }
}
