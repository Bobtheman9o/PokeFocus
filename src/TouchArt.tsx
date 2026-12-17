import type { Mood } from './gestures'
import { clamp, type Box, type Point } from './touch'
import type { label } from './touch'

const icons = {
  heart: ['.##.##.', '#++#++#', '#+*+++#', '#+++++#', '.#+++#.', '..#+#..', '...#...'],
  bolt: ['....##', '...#+#', '..#*#.', '.#+###', '#+**+#', '###*#.', '.#*#..', '#+#...', '##....'],
  leaf: ['....###', '..##++#', '.#++*+#', '#+**+#.', '#+*+#..', '.##....', '#......'],
  drop: ['..#..', '.#*#.', '.#*+#', '#**+#', '#*++#', '.#++#', '..##.'],
  flame: ['...#..', '..#+#.', '..#++#', '##+#+#', '#+**+#', '#+**+#', '.####.'],
  flower: ['..##..', '.#++#.', '#+**+#', '#+**+#', '.#++#.', '..##..'],
  star: ['...#...', '..#+#..', '..#+#..', '##+*+##', '..#+#..', '..#+#..', '...#...'],
  bubble: ['..###..', '.#**.+#', '#+*...#', '#+....#', '.#..+#.', '..###..'],
  anger: ['.#..#.', '.+..+.', '##..##', '......', '##..##', '.+..+.', '.#..#.'],
  question: ['.###.', '#*++#', '...+#', '..+#.', '..#..', '.....', '..#..'],
}
type Icon = keyof typeof icons
const colors: Record<Icon, string[]> = {
  heart: ['#9e3053', '#ff6179'],
  bolt: ['#a35c14', '#ffdd21'],
  leaf: ['#236153', '#98dc4b'],
  drop: ['#205485', '#56ceff'],
  flame: ['#942838', '#ff8135'],
  flower: ['#bd3872', '#ff83b0'],
  star: ['#ae6284', '#ffe181'],
  bubble: ['#347aac', '#6ae7ff'],
  anger: ['#b63828', '#ff9677'],
  question: ['#514078', '#bb8dec'],
}
const flares: Record<string, Icon[]> = {
  pikachu: ['bolt', 'star'],
  dewbun: ['leaf'],
  squirtle: ['drop'],
  charmander: ['flame'],
  bulbasaur: ['flower', 'leaf'],
  snivy: ['leaf', 'star'],
  popplio: ['bubble'],
  mew: ['heart', 'star'],
}
export function effects(
  canvas: HTMLCanvasElement,
  id: string,
  mood: Mood | undefined,
  age: number,
  edge: number,
) {
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 96, 96)
  if (!mood || !['pet', 'joy', 'confused', 'huff', 'hello'].includes(mood)) return
  const set: Icon[] =
    mood === 'joy' ? flares[id] : [mood === 'confused' ? 'question' : mood === 'huff' ? 'anger' : 'heart']
  const count = mood === 'joy' ? 6 : mood === 'pet' ? 3 : 1
  for (let i = 0; i < count; i++) {
    const t = (age - i * 76) / (count === 1 ? 730 : 650)
    if (t < 0 || t >= 1) continue
    const key = set[i % set.length],
      c = colors[key]
    const sign = i % 2 ? 1 : -1
    let dx = sign * (11 + (i % 3) * 5 + Math.round(9 * t)),
      dy = -9 - Math.round(19 * t)
    if (key === 'drop') dy += Math.round(28 * t * t)
    if (edge === 2) dy = -dy
    if (edge === 1 || edge === 3) {
      const d = dy
      dy = dx
      dx = edge === 1 ? d : -d
    }
    ctx.globalAlpha = Math.min(1, (1 - t) * 4)
    icons[key].forEach((row, j) =>
      [...row].forEach((ch, k) => {
        if (ch === '.') return
        ctx.fillStyle = ch === '#' ? c[0] : ch === '+' ? c[1] : '#fffbd6'
        ctx.fillRect(45 + dx + k, 45 + dy + j, 1, 1)
      }),
    )
  }
  ctx.globalAlpha = 1
}
export function Speech({ info }: { info: ReturnType<typeof label> }) {
  return (
    <>
      <div className="sayTitle">
        <i className={'timeIcon ' + info.state} />
        {info.title}
      </div>
      {info.detail && <div className="sayDetail">{info.detail}</div>}
      {info.state !== 'Idle' && info.state !== 'Complete' && (
        <>
          <strong>{info.clock}</strong>
          {info.subject && (
            <div className="saySubject" style={{ borderColor: info.colour }}>
              {info.subject}
            </div>
          )}
          {info.task && <div className="sayTask">{info.task}</div>}
          {!info.lines.length && (
            <div className="littleTrack">
              <i style={{ width: info.progress * 100 + '%' }} />
            </div>
          )}
        </>
      )}
      {info.lines.map((l, i) => (
        <div className="sayDetail" key={i}>
          {l}
        </div>
      ))}
      <svg viewBox="0 0 15 8" className="sayTip">
        <path fill="#49312c" d="M0 0h15v2h-2v2h-2v2H9v2H6V6H4V4H2V2H0z" />
        <path fill="#fff5d9" d="M2 0h11v1h-2v2H9v2H6V3H4V1H2z" />
      </svg>
    </>
  )
}
export function pointTip(box: Box, edge: number, who: Point) {
  const vertical = edge % 2 === 0
  return {
    left: vertical ? clamp(who.x - box.x, 18, box.width - 18) : edge === 1 ? box.width : 0,
    top: !vertical ? clamp(who.y - box.y, 18, box.height - 18) : edge === 0 ? box.height : 0,
  }
}
