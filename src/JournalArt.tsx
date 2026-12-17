import { useEffect, useRef } from 'react'
import { meadow } from './meadow'
import { renderSprite } from './companions'
import type { SubjectFields } from './planner'

const tiles = {
  Book: [
    '..####..####..',
    '.#www.##.www#.',
    '##wwww##wwww##',
    '#c#ppw##wpp#c#',
    '#c#www##www#c#',
    '#c#ppw##wpp#c#',
    '#c#www##www#c#',
    '#c#ppw##wpp#c#',
    '#c#www##www#c#',
    '#c####ww####c#',
    '#ccccc##ccccc#',
    '.#####cc#####.',
    '......##......',
  ],
  Calculator: [
    '..##########..',
    '.#wwwwwwwwww#.',
    '.#c########c#.',
    '.#c#mmmmm##c#.',
    '.#c#mmmmmm#c#.',
    '.#c########c#.',
    '.#cccccccccc#.',
    '.#cwwcwwcyyc#.',
    '.#cppcppcppc#.',
    '.#cwwcwwcyyc#.',
    '.#cppcppcppc#.',
    '.#cccccccccc#.',
    '..##########..',
  ],
  Planet: [
    '.....####.....',
    '...##wwcc##...',
    '..#wwcccccc#..',
    '..#wcccppcc###',
    '.#wcccccc##yy#',
    '.#cccc##yy##p#',
    '.#cc##yy##cc#.',
    '.###yy##cccc#.',
    '##yy##ccppcc#.',
    '#y##ppcccccc#.',
    '##.#ccccccc#..',
    '....##ccc##...',
    '......###.....',
  ],
  Brain: [
    '....##..##....',
    '..##ww##ww##..',
    '.#wccc#cwccc#.',
    '.#cc#c#cc#cc#.',
    '#wc#cc#ccc#cc#',
    '#wccc##c#ccc##',
    '.###cc#ccc##c#',
    '#wccc##c#cccc#',
    '#cc#cc#ccc#cc#',
    '.#cc#c#cc#cc#.',
    '..#ccc#cccc#..',
    '...###.##p#...',
    '.........##...',
  ],
  Flask: [
    '....######....',
    '....#wwww#....',
    '.....#ww#.....',
    '.....#ww#.....',
    '.....#ww#.....',
    '....#wppw#....',
    '...#wwwwww#...',
    '..#wccccccw#..',
    '..#ccwccccc#..',
    '.#cwcccwwccc#.',
    '#wccccccccccc#',
    '#ccccccpppccc#',
    '.############.',
  ],
  Pencil: [
    '.........###..',
    '........#rrr#.',
    '.......#wrrr#.',
    '......#ywwr#..',
    '.....#yycw#...',
    '....#yycc#....',
    '...#yycc#.....',
    '..#yycc#......',
    '..#wcc#.......',
    '.#ww##........',
    '.#w#..........',
    '.##..########.',
  ],
  Globe: [
    '....#####..#..',
    '..##wwmcc##.#.',
    '.#wmmmcccc#.#.',
    '.#wmmccmcc#.#.',
    '#wcccccmmmc#.#',
    '#ccmmcccmmc#.#',
    '.#cmmmcccc#..#',
    '.#ccmcccc#..#.',
    '..##ccc##..#..',
    '.#..###..##...',
    '..#######.....',
    '.....#p#......',
    '...#######....',
  ],
  Star: [
    '......##......',
    '.....#yy#.....',
    '.....#wy#.....',
    '....#wwyy#....',
    '####wyyyyy####',
    '#wwyyyyyyyyyy#',
    '.#yyyyyyyyyc#.',
    '..#yyyyyyyc#..',
    '...#yyyyyc#...',
    '...#yyccyc#...',
    '..#yc#..#yc#..',
    '..###....###..',
  ],
  Leaf: [
    '..........###.',
    '.......###wc#.',
    '.....##wwccc#.',
    '...##wwcccc##.',
    '..#wwccc#cc#..',
    '.#wcccc#ccc#..',
    '.#ccc##ccc#...',
    '.#cc#cccc#....',
    '.#c#ccc##.....',
    '..#c###.......',
    '.#.#..........',
    '#.............',
  ],
  Music: [
    '....#########.',
    '....#wwccccc#.',
    '....#ccc#####.',
    '....#####..##.',
    '....##.....##.',
    '....##.....##.',
    '....##..#####.',
    '..####.#wccc#.',
    '.#wcc#.#cccc#.',
    '#cccc#..####..',
    '#cccc#........',
    '.####.........',
  ],
}
export function Glyph({
  icon = 'Book',
  colour = '#427c6d',
  size = 30,
}: {
  icon?: SubjectFields['icon']
  colour?: string
  size?: number
}) {
  const palette: Record<string, string> = {
    '#': '#442e32',
    w: '#fffbee',
    c: colour,
    p: '#d6af7e',
    m: '#94d889',
    y: '#ffce55',
    r: '#ed775a',
  }
  const paths: Record<string, string> = {}
  tiles[icon].forEach((row, y) =>
    [...row].forEach((v, x) => {
      if (v !== '.') paths[v] = (paths[v] ?? '') + 'M' + x + ' ' + y + 'h1v1h-1z'
    }),
  )
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      style={{ width: size, height: size }}
    >
      {Object.entries(paths).map(([v, d]) => (
        <path key={v} fill={palette[v]} d={d} />
      ))}
    </svg>
  )
}
export function Postcard({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    meadow(ctx)
    const px = renderSprite(id, 'Idle', 540, false, 3)
    const img = ctx.getImageData(115, 17, 48, 48),
      out = new Uint32Array(img.data.buffer)
    px.forEach((v, i) => {
      if (v) out[i] = v
    })
    ctx.putImageData(img, 115, 17)
  }, [id])
  return <canvas className="postcard" width="198" height="76" ref={ref} />
}
