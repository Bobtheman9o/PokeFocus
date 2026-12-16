import { useEffect, useRef } from 'react'
import { meadow } from './meadow'
import { resting } from './route'
import { paint } from './pikachu'
import { period } from './clips'
import { read, exitMs, celebrateMs, type Session } from './session'

// The supplied clearing shows Snorlax reclining diagonally, with cream
// soles in the foreground. Anchor the feet and breathe through the belly.
function sleeper(g: CanvasRenderingContext2D, now: number) {
  function box(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function oval(x: number, y: number, w: number, h: number, c: string) {
    for (let i = -h; i <= h; i++) {
      const n = Math.round(w * Math.sqrt(1 - (i / (h + 0.15)) ** 2))
      box(x - n, y + i, n * 2 + 1, 1, c)
    }
  }
  const line = '#2f3852',
    shade = '#434e74',
    blue = '#537193',
    lit = '#749aaf'
  const cream = '#fff3cd',
    light = '#fff9df',
    tan = '#e7c39f'
  const breath = [0, 0, 1, 1, 2, 2, 3, 3, 3, 2, 2, 1, 1, 0, 0, 0][Math.floor(now / 295) % 16]
  const dream = Math.floor(now / 220) % 62
  const head = 22 - (breath === 3 ? 1 : 0)
  oval(85, 62, 43, 6, '#9cc960')
  oval(85, 61, 36, 6, '#729f60')
  oval(84, 58, 32, 8, '#588764')
  // Ears, one tucked paw and the far shoulder
  oval(102, head, 15, 12, line)
  for (let i = 0; i < 9; i++) {
    box(95 - Math.floor(i / 2), head - 15 + i, i + 1, 1, line)
    box(116 - i, head - 10 + i, 5 + i, 1, line)
  }
  oval(102, head, 14, 11, blue)
  box(95, head - 13, 2, 5, blue)
  box(114, head - 9, 6, 6, blue)
  oval(101, head + 1, 12, 8, cream)
  oval(95, head - 2, 5, 4, light)
  oval(106, head + 1, 5, 4, light)
  box(99, head - 7, 4, 2, blue)
  box(100, head - 5, 2, 1, blue)
  for (const [x, y] of [
    [95, head - 2],
    [106, head + 1],
  ]) {
    box(x - 1, y, 2, 1, line)
    box(x + 1, y + 1, 2, 1, line)
  }
  box(97, head + 2, 3, 1, line)
  box(100, head + 3, 5, 1, line)
  box(98, head + 3, 1, 1, 'white')
  box(103, head + 4, 1, 1, 'white')
  // Outstretched arm, fingers and claws
  const twitch = dream === 10 || dream === 11 ? 2 : 0
  for (let i = 0; i < 20; i++) {
    const y = 40 + Math.round(i * 0.71) - Math.floor((twitch * i) / 19)
    const r = 9 - Math.floor(i / 4)
    oval(105 + i, y, 4, r, line)
  }
  for (let i = 0; i < 20; i++) {
    const y = 40 + Math.round(i * 0.71) - Math.floor((twitch * i) / 19)
    const r = 8 - Math.floor(i / 4)
    oval(105 + i, y, 3, r, shade)
    oval(105 + i, y - 2, 2, r - 2, blue)
  }
  for (let i = 0; i < 3; i++) box(120 + i * 3, 58 - Math.abs(i - 1) - twitch, 2, 1, light)
  oval(82, 45, 33, 20, line)
  oval(82, 44, 32, 20, shade)
  oval(83, 41, 31, 18, blue)
  oval(81, 41 - breath, 29, 15, lit)
  oval(81, 41 - breath, 27, 14, tan)
  oval(81, 40 - breath, 26, 13, cream)
  oval(80, 38 - breath, 23, 11, light)
  for (const [x, y, r] of [
    [48, 54, 7],
    [86, 60, 8],
  ]) {
    oval(x, y, r + 1, 10, line)
    oval(x, y, r, 9, tan)
    oval(x, y - 1, r - 1, 8, cream)
    oval(x - 1, y + 2, r - 3, 6, '#bc785c')
    oval(x - 2, y + 2, r - 4, 5, '#ce9270')
    for (let i = -1; i <= 1; i++) {
      const a = x + i * 4,
        b = y - 11 + Math.abs(i)
      box(a - 1, b, 3, 4, line)
      box(a, b + 1, 1, 3, light)
    }
  }
  for (let i = 0; i < 3; i++) {
    const age = (now + 9500 - i * 760) % 9500
    if (age > 3300) continue
    const x = 123 + Math.floor(age / 260) + i * 2
    const y = 19 - Math.floor(age / 166)
    if (y < 2) continue
    const r = age > 1450 ? 5 : 3
    for (const dy of [1, 0]) {
      const c = dy ? light : line
      box(x, y + dy, r, 1, c)
      box(x, y + r - 1 + dy, r, 1, c)
      for (let j = 1; j < r - 1; j++) box(x + r - 1 - j, y + j + dy, 1, 1, c)
    }
  }
}

export function Garden({ session }: { session: Session }) {
  const bg = useRef<HTMLCanvasElement>(null)
  const fg = useRef<HTMLCanvasElement>(null)
  useEffect(() => meadow(bg.current!), [])
  useEffect(() => {
    const g = fg.current!.getContext('2d')!
    const hero = document.createElement('canvas')
    hero.width = hero.height = 48
    const ctx = hero.getContext('2d')!
    let timer = 0
    function draw() {
      const now = Date.now(),
        t = read(session, now)
      const age = t.elapsed - t.duration - celebrateMs
      const coming = t.returned && age < exitMs
      const home = !session.visible && !t.running && !session.bank && !session.scrubbing && !t.complete
      g.clearRect(0, 0, 198, 76)
      sleeper(g, now)
      if (home || t.leaving || t.returned) {
        const away = t.leaving ? t.elapsed / exitMs : coming ? 1 - age / exitMs : 0
        const x = 126 + Math.round(76 * away)
        const move = t.leaving || coming
        const clip = resting(now)
        if (move) paint(ctx, 'Running', ((t.leaving ? t.elapsed : age) * period('Running') * 1.9) / exitMs)
        else paint(ctx, clip.pose, clip.tick)
        g.save()
        g.translate(x, 19)
        g.fillStyle = '#85b459'
        g.fillRect(7, 46, 34, 2)
        g.fillRect(11, 45, 26, 4)
        if (!t.leaving) {
          g.translate(48, 0)
          g.scale(-1, 1)
        }
        g.drawImage(hero, 0, 0)
        g.restore()
      }
      timer = window.setTimeout(draw, coming || t.leaving ? 28 : 85)
    }
    draw()
    return () => window.clearTimeout(timer)
  }, [session])
  return (
    <div className="scene" aria-label="Snorlax's meadow">
      <canvas ref={bg} width="198" height="76" />
      <canvas ref={fg} width="198" height="76" />
    </div>
  )
}
