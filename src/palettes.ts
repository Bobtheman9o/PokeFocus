import { seasons, type Environment } from './environment'
import type { Surface } from './drawing'

// All colours are sRGB, written as six hex digits. Ramps run from the
// deepest shade to the lightest rim. Sky bands run from zenith to horizon.
export function mix(a: string, b: string, f: number) {
  if (f <= 0) return a
  if (f >= 1) return b
  const from = parseInt(a, 16),
    to = parseInt(b, 16)
  let color = 0
  for (const n of [16, 8, 0])
    color = (color << 8) + Math.round(((from >> n) & 255) * (1 - f) + ((to >> n) & 255) * f)
  return color.toString(16).padStart(6, '0')
}
const ramp = (s: string) => s.split(' ')
const skies = [
  'eb8ca5 ffa194 ffb197 ffc799 ffddaa fff0c0',
  '58ace1 70bde4 80cfe8 8cd9ec a3e4ee d4f1dc',
  'dd8174 fb9665 ffac63 ffc366 ffd881 fff1a6',
  '514782 7559a0 975faa b775ae ed91a9 ffb796',
  '10163c 172151 1f2c65 293d7c 3c5292 6578ac',
].map(ramp)
const hills = [
  'b5798c c58a91 d99993 e8ae99 f5ceb2',
  '509d91 6ab48a 78bcb1 91cbbb a0d27c',
  '935461 b66e5c cb795a d99668 f9b45c',
  '4c436d 6d5086 805887 97648f c283a6',
  '172849 1c3455 263f6a 2d4c7b 406395',
].map(ramp)
const leaves = [
  '237066 34945a 6cc458 97db60 d2ec76',
  '2f7662 489257 68b755 8bd45d b2df61',
  '782f40 ae3a32 de5725 f69236 ffc34e',
  '315475 43758b 659b9f b9dedb f0fcff',
].map(ramp)
const grass = [
  '549858 78bd56 93d262 b2e67d d1ed87 fbf99f',
  '4c965b 71b959 91ce69 a9d970 cbe97e e9f99a',
  '925539 b46e3e ca8c48 dfa956 f2c664 ffe48e',
  '6f97b6 96b7cf b4d5e5 cce3ec dfedf0 f0faff',
].map(ramp)
const canopyLight = [
  '4b5360 75605a ab8c5c eeb573 ffd89b',
  leaves[1],
  '74393a b25129 e5702b ffab39 ffdb69',
  '372c54 56376d 80447b c56084 fe9a8b',
  '101739 19254d 243666 3b548d 586eb1',
].map((v) => (typeof v === 'string' ? ramp(v) : v))
const lawnLight = [
  '6c6068 918178 b2a473 d8bc7c f5d58f ffeeae',
  grass[1],
  '975235 af6833 d58c32 f4b342 ffd667 fff398',
  '44385f 604678 76558a 986595 b7809d eda497',
  '141e44 182d59 1f3a70 294e83 3e6894 6284b0',
].map((v) => (typeof v === 'string' ? ramp(v) : v))
const woodLight = [
  '4f3648 85454b ae6152 dd8860 f9ba81 ffe3ad',
  '613f41 794338 95583e bb7543 da965e ffe0a2',
  '542f38 7c3930 ae4d28 d57628 fbab46 ffeb93',
  '342846 503454 70405c 985267 c87582 f79c88',
  '151832 211f3e 2e2847 45395b 5b5170 9089a5',
].map(ramp)
const snowLight = [
  '8996bc e8c0cc fff0db',
  '98bed6 d8ecf1 fffff4',
  'c48075 ebbb8d fff1b6',
  '775880 b791bd f3c7d8',
  '355184 617cb0 a6bfea',
].map(ramp)
const clouds = [
  'e28696 fcc3ad fff4ca',
  'b8e4ed d9f4f1 fffbe1',
  'ce6563 f99667 ffe89c',
  '644780 b0689d f19ba6',
  '202d59 293c6b 3a5481',
].map(ramp)

const groups = {
  tree: ['2f7662', '489257 469955', '68b755', '8bd45d', 'b2df61'],
  turf: [
    '4c965b 497f57 408552 428f54 479554 549a56 589e60',
    '71b959 75b561 79b957 70b96c 6cb565 6daf64 649e5e',
    '91ce69 82c665 7ec468 8ccd61 92cf62 97ce62 99cd65',
    'a9d970 a6d86e b4df76 addb75 a9d56d',
    'bee679 cbe985 bde67b cbe97e d2e880',
    'e9f99a def18f f5ed9c daf189',
  ],
  distant: ['509d91', '6ab48a', '78bcb1', '91cbbb', 'a0d27c'],
  wood: [
    '613f41 643c3d 673a3d 71453b',
    '794338 773c35 813d38 805542',
    '95583e 925d43 a1513e',
    'bb7543 ac6941 c97a45',
    'da965e db9958 d68a4b d4844b eba75f f7c77f',
    'ffe0a2 ffe2a5 ffd682 ffdc8d',
  ],
  rock: ['5e8072', '89a693', 'c8dbc0'],
  flower: [
    'fffbe1 fffde3 faffdf fff4cc fffad5 ffe8b3 ffe5b6',
    'f97b6d f78078 ed5b48',
    'ffb0ac ffacc0',
    'f39936 ffcb4f e47939',
    '883d41',
  ],
  sky: ['70bde4', '80cfe8', '8cd9ec', 'a3e4ee', 'b7eced', 'd4f1dc'],
}
export const swatches = new Map<string, [keyof typeof groups, number]>()
for (const kind of Object.keys(groups) as (keyof typeof groups)[])
  groups[kind].forEach((group, i) => group.split(' ').forEach((hex) => swatches.set(hex, [kind, i])))

export function palette(e: Environment) {
  const k = seasons.indexOf(e.season)
  const blend = (frames: string[][]) => frames[e.a].map((c, i) => mix(c, frames[e.b][i], e.u))
  const day = (i: number) => (i === 1 ? 1 : i === 0 ? 0.52 : i === 2 ? 0.52 : i === 3 ? 0.25 : 0.14)
  const amount = day(e.a) * (1 - e.u) + day(e.b) * e.u
  const over = e.cloud * 0.65 + e.rain * 0.13
  const grey = mix('8499ac', '263558', e.dark)
  const weathered = (c: string, i: number) =>
    mix(
      mix(c, mix(grey, 'b8d0d5', i * 0.25 * (1 - e.dark)), over * 0.51),
      mix('263b63', '1e1c47', e.dark),
      e.rain * 0.26,
    )
  function seasonRamp(frames: string[][], variants: string[][]) {
    return blend(frames).map((tone, i) => {
      const cold = k === 3 ? mix(tone, powder[Math.min(2, Math.floor(i / 2))], 0.73) : tone
      let color = mix(cold, variants[k][i], amount)
      if (k === 2 && e.dark > 0) color = mix(color, mix('502845', 'a15a65', i * 0.18), 0.36 * e.dark)
      if (k === 3) color = mix(color, snow[Math.min(2, Math.floor(i / 2))], 0.32 * e.dawn)
      return weathered(color, i * 0.18)
    })
  }
  const powder = blend(snowLight)
  const snow = powder.map((c, i) => weathered(c, i * 0.5))
  const sky = blend(skies).map((c, i) => {
    const shade = mix(mix('607a95', 'c9dae0', i / 5), mix('131835', '414c76', i / 5), e.dark)
    // Let a strip of the sunset glow through beneath the rain clouds.
    const afterglow = e.gold * (0.05 + 0.054 * i)
    return mix(mix(c, shade, Math.min(1, over * 1.35) * (1 - afterglow)), snow[1], e.fog * 0.5)
  })
  const tree = seasonRamp(canopyLight, leaves)
  const turf = seasonRamp(lawnLight, grass).map((c, i) => mix(c, snow[Math.floor(i / 2)], e.snow * 0.58))
  const wood = blend(woodLight).map((c, i) => mix(weathered(c, i / 5), c, 0.44))
  const cloud = blend(clouds).map((c, i) => mix(c, mix(grey, sky[5], i * 0.31), over))
  const distant = blend(hills).map((c, i) => {
    const seasonal = mix(c, k === 3 ? snow[1] : k === 2 ? tree[i] : c, k === 3 ? 0.58 : 0.76)
    return mix(weathered(seasonal, i * 0.25), sky[5], e.fog * 0.72 + e.snow * 0.16)
  })
  const flowers = ['fffddd', 'ff6764', 'ffa7bf', 'ffce42', '953c46']
  const flower = flowers.map((c, i) =>
    mix(c, ['a9c1ef', 'ce6889', 'bf87cc', 'f3ad6f', '653256'][i], e.dark),
  )
  const rock = [mix(turf[0], wood[0], 0.4), mix(turf[1], sky[3], 0.48), mix(turf[4], snow[2], 0.54)]
  return { sky, tree, turf, distant, wood, rock, flower, snow, cloud }
}
export type Palette = ReturnType<typeof palette>

// The cast shadows change with the lawn. Cool the white fur and the
// outlines separately so expressions and berry colours stay legible.
export function subjectSurface(g: Surface, e: Environment, p: Palette): Surface {
  const shadows: Record<string, string> = {
    '#93c05e': p.turf[2],
    '#719f5c': p.turf[1],
    '#578564': p.turf[0],
    '#98bf56': p.turf[2],
    '#73a654': p.turf[0],
    '#769552': p.turf[1],
    '#739859': p.turf[0],
    '#649a52': p.turf[0],
  }
  const moon: Record<string, string> = {
    '#fff9df': 'd6e5ff',
    '#fff3cd': 'b6cef6',
    '#e7c39f': '849cc9',
    '#749aaf': '6281ac',
    '#537193': '3d547e',
    '#434e74': '30365e',
    '#2f3852': '1a1d3f',
  }
  const colors = new Map<string, string>()
  return {
    get fillStyle() {
      return g.fillStyle
    },
    set fillStyle(value) {
      const c = String(value)
      let hex = colors.get(c)
      if (!hex) {
        const raw = c === 'white' ? 'ffffff' : c.slice(1)
        const lit = mix(raw, 'ffae48', 0.105 * e.gold + 0.06 * e.dawn)
        const shade = moon[c] ?? mix(raw, '465eaa', 0.23)
        hex = '#' + (shadows[c] ?? mix(mix(lit, shade, e.dark), '7088a0', 0.09 * e.rain))
        colors.set(c, hex)
      }
      g.fillStyle = hex
    },
    fillRect: (x, y, w, h) => g.fillRect(x, y, w, h),
  }
}
