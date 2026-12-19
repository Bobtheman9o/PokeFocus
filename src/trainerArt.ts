import { species } from './collection'
import { avatar } from './trainers'
import { avatars, backgrounds, borders, badges, meter, type TrainerState } from './progression'
import { companion, paint } from './companions'
type C = CanvasRenderingContext2D
const ink = '#392936',
  paper = '#fff6d8'
function brush(ctx: C) {
  return (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
}
const metals = [
  ['#803d39', '#c56b45', '#f5a956', '#ffdf94'],
  ['#455286', '#779ac1', '#bde3ed', '#f5ffff'],
  ['#9b4a32', '#ed892e', '#ffcc38', '#fff8ab'],
  ['#503584', '#8c58cb', '#ed8ddc', '#ffe1fe'],
]
// Each silhouette is a tiny stamp. Dashes leave open pixels inside handles and between pages.
const motifs = [
  '............ .4444.4444. .433333334. .433313334. .432313234. .433313334. .432313234. .433313334. .444313444. .222212222. .....2.....',
  '......4.... .....44.... ....434.... ..4.433.4.. ..3443334.. .233323334. .233444332. .234444432. ..2344432.. ...23332... ....222....',
  '.....4..... ..4..3..4.. ...43334... ..3443332.. ..3433332.. 43333333224 ..3333332.. ..2333322.. ...22222... ..3..2..3.. .....2.....',
  '....444.... .....2..4.. ...44333... ..3444432.. .344414432. .344414432. .344411132. .344444432. ..3444432.. ...33222... ...........',
  '....444.... ..3322233.. ..4444444.. ..4444444.. ..4444414.. ..4444144.. ..4141444.. ..4414444.. ..4444444.. ..3333333.. ..2222222..',
  '.....4..... ....434.... ...44333... ..4433322.. .443333322. .333333222. ..3333222.. ...33222... ....322.... .....2..... ...........',
  '....444.... ...44333... ..4443332.. ..4432232.. .444322332. .433333332. .432333322. .433332222. ..3333222.. ...22222... ...........',
  '........... ..444..333. .4444333332 .4433333332 .4333333332 .3333333322 ..33333322. ...333322.. ....3322... .....22.... ...........',
  '....444.... ...4...3... ..4.4.4.3.. .4.33333.3. .433423332. 44444444444 .233333332. .232323232. ..3333332.. ..2222222.. ...........',
  '..4444444.. 44333333333 4.3443333.2 4.3433333.2 .323333323. ...33332... ....332.... .....2..... ....434.... ...43332... ..3333322..',
  '.....4..... ...44344... ..4433334.. .443333332. .433433332. .433333322. ..2333322.. .....2..... ...422.34.. ....3332... .....2.....',
]
export function emblem(ctx: C, symbol: number, tier: number, locked = false, variant = 0) {
  const r = brush(ctx),
    tone = locked ? ['#776863', '#a28d7a', '#d2bda0', '#f4e3bf'] : metals[tier]
  const edge = locked ? '#8f7b65' : ink
  // Split ribbon tails, with chevrons for progress within a metal.
  for (const x of [3, 11]) {
    r(x, 14, 6, 6, edge)
    r(x + 1, 14, 4, 5, tone[0])
    r(x + 2, 15, 2, 3, tone[1])
    r(x + 2, 19, 2, 1, edge)
    r(x + 2, 18, 2, 1, edge)
  }
  const points: [number, number, number][] = []
  motifs[symbol].split(' ').forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== '.') points.push([4 + x, 2 + y, +c])
    }),
  )
  for (const [x, y] of points) {
    r(x - 1, y, 3, 2, edge)
    r(x, y - 1, 1, 4, edge)
  }
  const accent = [
    '#59bfab',
    '#ff7246',
    '#ffc942',
    '#8ad3f3',
    '#96db76',
    '#6ce5e2',
    '#f99995',
    '#ff7294',
    '#d29059',
    '#ffc950',
    '#89d56b',
  ][symbol]
  for (const [x, y, c] of points) r(x, y, 1, 1, !locked && c === 3 ? accent : tone[c - 1])
  r(2, 13, 16, 3, edge)
  r(3, 14, 14, 1, tone[2])
  for (let i = 0; i <= tier; i++) r(9 - tier * 2 + i * 4, 14, 2, 1, tone[3])
  r(8, 12, 4, 5, edge)
  r(9, 13, 2, 3, locked ? tone[1] : ['#fd7254', '#7edbaf', '#6da3fd', '#ffd449'][variant % 4])
  r(9, 13, 1, 1, tone[3])
  if (tier === 3) {
    for (const x of [1, 17]) {
      r(x - 1, 3, 3, 1, tone[1])
      r(x, 2, 1, 3, tone[2])
      r(x, 3, 1, 1, paper)
    }
  }
  if (tier > 0) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? 1 : 17
      for (let i = 0; i < tier + 1; i++) {
        const y = 12 - i * 2
        r(x, y - 1, 2, 2, edge)
        r(x + (side > 0 ? 1 : 0), y - 2, 1, 2, tone[2])
        r(x - side, y, 1, 1, tone[3])
      }
    }
  }
  if (!locked && symbol === 0) r(5 + (variant % 7), 3, 1, 6, ['#f05351', '#449f83', '#6d50ba'][variant % 3])
}
const scenes = [
  ['#92dfed', '#cff2de', '#7dc98c', '#389978', '#205765', '#b4e56a'],
  ['#8ccde9', '#fdf4cb', '#82c5d6', '#3d8dbb', '#345289', '#64d8d1'],
  ['#373565', '#8664ae', '#7760a3', '#404477', '#252749', '#87cfb1'],
  ['#ffb57d', '#fff3b7', '#e59945', '#bb5742', '#71364b', '#ffce53'],
  ['#edb6cc', '#fff2da', '#db8db0', '#b76095', '#754c76', '#ffc49c'],
]
export function drawCard(c: C, t: TrainerState, hide: boolean, ms = 0) {
  const { look: l, metrics: m } = t,
    r = brush(c),
    [sky, haze, hill, wood, deep, lawn] = scenes[backgrounds.indexOf(l.background)]
  const [base, edge, glow] = [
    ['#854838', '#c5743f', '#ffd56f'],
    ['#205652', '#348476', '#91eabc'],
    ['#483361', '#765988', '#ffe092'],
    ['#9b4c29', '#ea8c2f', '#fff47d'],
    ['#203f65', '#447aad', '#7dfddd'],
  ][borders.indexOf(l.border)]
  c.imageSmoothingEnabled = false
  c.save()
  c.scale(3, 3)
  r(0, 0, 320, 200, ink)
  r(2, 2, 316, 196, base)
  r(4, 4, 312, 192, edge)
  r(6, 6, 308, 188, ink)
  r(7, 7, 306, 186, paper)
  for (const x of [3, 307])
    for (const y of [3, 187]) {
      r(x, y, 10, 10, ink)
      r(x + 1, y + 1, 8, 8, glow)
      r(x + 2, y + 2, 6, 6, edge)
      r(x + 4, y + 3, 2, 4, glow)
      r(x + 3, y + 4, 4, 2, glow)
    }
  for (let x = 19; x < 305; x += 8) {
    r(x, 3, 4, 1, glow)
    r(x, 196, 4, 1, glow)
  }
  // Sky, banks of clouds and layered mountain ridges.
  for (let y = 13; y < 128; y++) {
    const alpha = (y - 13) / 112
    r(12, y, 296, 1, sky)
    c.globalAlpha = Math.floor(alpha * 6) / 6
    r(12, y, 296, 1, haze)
    c.globalAlpha = 1
  }
  for (let i = 0; i < 48; i++) {
    const x = 17 + ((i * 69) % 282),
      y = 19 + ((i * 29) % 44)
    if (i % 8 === 0) {
      r(x - 2, y, 5, 1, paper)
      r(x, y - 2, 1, 5, paper)
    } else r(x, y, 1, 1, paper)
  }
  for (let j = -10; j <= 10; j++) {
    let w = Math.round(Math.sqrt(105 - j * j))
    r(277 - w, 32 + j, 2 * w, 1, '#ffec9e')
  }
  if (l.background === 'Moonrise')
    for (let j = -9; j <= 9; j++) {
      let w = Math.round(Math.sqrt(84 - j * j))
      r(281 - w, 29 + j, 2 * w, 1, sky)
    }
  for (const x of [17, 145, 222, 266]) {
    r(x, 43, 35, 3, haze)
    r(x + 6, 40, 22, 3, haze)
    r(x + 10, 37, 11, 3, haze)
  }
  for (let i = 0; i < 148; i++) {
    const x = 12 + i * 2,
      h = 32 + Math.round(Math.sin(i / 9) * 8 + Math.sin(i / 4) * 4)
    r(x, 128 - h, 2, h, hill)
    const w = 22 + Math.round(Math.sin(i / 6) * 6)
    r(x, 128 - w, 2, w, wood)
  }
  for (let i = 0; i < 28; i++) {
    const x = 19 + 10 * i,
      h = 9 + ((i * 17) % 19)
    for (let j = 0; j < h; j++) {
      const w = 1 + Math.floor((j * 5) / h)
      const branch = j % 5 === 0 && j > 4 ? w - 2 : w
      r(x - branch, 125 - h + j, 2 * branch, 1, deep)
      if (j % 5 === 2) r(x - branch, 125 - h + j, branch, 1, wood)
    }
  }
  r(12, 122, 296, 23, lawn)
  r(12, 124, 296, 2, hill)
  for (let i = 0; i < 105; i++) {
    const x = 15 + ((i * 53) % 285),
      y = 126 + ((i * 31) % 17)
    r(x, y, 2 + (i % 5), 1, i % 4 ? hill : haze)
    if (i % 7 === 0) {
      r(x + 1, y - 2, 1, 2, wood)
      r(x, y - 2, 3, 1, i % 2 ? paper : glow)
    }
  }
  r(12, 145, 296, 2, ink)
  for (let i = 0; i < 7; i++) {
    const x = 22 + 45 * i,
      y = 130 + ((i * 3) % 11)
    r(x, y, 1, 4, wood)
    r(x - 1, y, 3, 1, i % 2 ? paper : '#ff9783')
    r(x, y - 1, 1, 3, i % 2 ? paper : '#ff9783')
    r(x, y, 1, 1, glow)
  }
  for (const [x, y, w] of [
    [191, 137, 30],
    [265, 140, 21],
  ]) {
    for (let j = -3; j <= 3; j++) {
      const h = Math.floor(w * Math.sqrt(1 - (j * j) / 12))
      r(x - h, y + j, 2 * h, 1, wood)
    }
  }
  c.save()
  c.translate(149, 14)
  avatar(c, avatars.indexOf(l.avatar), ms)
  c.restore()
  const tile = document.createElement('canvas')
  tile.width = tile.height = 48
  paint(tile.getContext('2d')!, t.equipped, 'Idle', ms)
  c.drawImage(tile, 241, 94)
  const panel = (x: number, y: number, w: number, h: number, color: string) => {
    r(x - 1, y, w + 2, h, ink)
    r(x, y - 1, w, h + 2, ink)
    r(x, y, w, h, color)
  }
  panel(20, 21, 123, 68, paper)
  r(20, 21, 123, 15, base)
  r(28, 66, 107, 6, ink)
  r(29, 67, 105, 4, '#dec2a0')
  const { level, next, fraction } = meter(t.xp)
  r(29, 67, Math.floor(105 * fraction), 4, '#549f6c')
  r(29, 67, Math.floor(105 * fraction), 1, '#9ceb7b')
  if (l.pin !== 'None') {
    c.save()
    c.translate(131, 41)
    emblem(c, [2, 5, 10][['Sunburst', 'North star', 'Leaf pin'].indexOf(l.pin)], 2)
    c.restore()
  }
  panel(20, 96, 123, 40, paper)
  for (let i = 1; i < 5; i++) r(14 + i * 58, 155, 1, 27, '#dfba89')
  for (let i = 0; i < 3; i++) {
    const x = 33 + i * 36,
      b = badges.find((b) => b.id === l.showcase[i])
    panel(x, 108, 24, 24, '#f5dfb1')
    if (b) {
      c.save()
      c.translate(x + 2, 109)
      emblem(c, b.symbol, b.tier, false, badges.indexOf(b))
      c.restore()
    } else {
      r(x + 9, 119, 6, 2, '#ca9867')
      r(x + 11, 117, 2, 6, '#ca9867')
    }
  }
  c.restore()
  const text = (
    x: number,
    y: number,
    value: string,
    size: number,
    max: number,
    col = ink,
    align: CanvasTextAlign = 'left',
  ) => {
    c.fillStyle = col
    c.font = size + 'px "Jersey 10", Nunito, sans-serif'
    c.textAlign = align
    c.fillText(value, x * 3, y * 3, max * 3)
  }
  text(27, 32, 'TRAINER CARD', 34, 88, paper)
  text(136, 32, 'LV. ' + level, 34, 52, '#ffe696', 'right')
  text(27, 59, hide ? 'Trainer' : t.profile.name, 69, l.pin === 'None' ? 108 : 98)
  text(28, 83, next ? t.xp + ' / ' + next + ' XP' : t.xp + ' XP  •  MAX LEVEL', 32, 106, base)
  ;[
    ['STUDY TIME', Math.floor(t.ms / 3600000) + 'h ' + Math.floor((t.ms / 60000) % 60) + 'm'],
    ['SESSIONS', m.sessions],
    ['STREAK', m.active + ' days'],
    ['FRIENDS', m.friends + ' / ' + species.length],
    ['BADGES', Object.keys(t.unlocked).length + ' / ' + badges.length],
  ].forEach(([key, v], i) => {
    const x = 43 + i * 58
    text(x, 163, String(key), 28, 52, base, 'center')
    text(x, 180, hide && i < 3 ? '—' : String(v), 44, 53, ink, 'center')
  })
  text(82, 106, 'SHOWCASE', 27, 105, base, 'center')
  c.save()
  c.scale(3, 3)
  panel(238, 76, 58, 13, paper)
  c.restore()
  text(267, 86, companion(t.equipped).name, 31, 53, ink, 'center')
}
