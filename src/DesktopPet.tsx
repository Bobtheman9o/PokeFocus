import { useEffect, useRef, useState } from 'react'
import { read, type Snapshot, type Monitor } from './session'
import { cell, geometry, locate, type Frame } from './route'
import { frameKey, paint, renderSprite } from './companions'
import { pickupFrame } from './harvestArt'
import { desktopMs, tripAge } from './rewards'
import { bubbleBox, hit, inside, interactive, label, type Box, type Signal } from './touch'
import { Gestures, reaction } from './gestures'
import { effects, pointTip, Speech } from './TouchArt'

export function frozen(frame: Frame, m: Monitor, v: Snapshot): Frame {
  if (!v.lab?.freeze) return frame
  const { w, h } = geometry(m, v.session.size)
  const e = v.lab.edge,
    poses = ['Walking', 'Climbing', 'Traversing', 'Descending'] as const
  const idle = v.lab.scene === 'Idle' || v.lab.scene === 'Complete'
  return {
    ...frame,
    x: Math.round([w / 2, w, w / 2, 0][e]),
    y: Math.round([h, h / 2, 0, h / 2][e]),
    pose: idle && e === 0 ? 'Idle' : poses[e],
    tick: 300,
    leftWall: false,
    accent: 0,
  }
}
function surface(f: Frame, w: number, h: number) {
  if (f.pose === 'Descending' || f.leftWall) return 3
  if (f.pose === 'Climbing' || f.pose === 'Grabbing') return 1
  if (['Traversing', 'Looking down', 'Hanging'].includes(f.pose)) return 2
  const distances = [h - f.y, w - f.x, f.y, f.x]
  return f.y === h ? 0 : distances.indexOf(Math.min(...distances))
}
export function DesktopPet() {
  const canvas = useRef<HTMLCanvasElement>(null),
    fx = useRef<HTMLCanvasElement>(null),
    speech = useRef<HTMLDivElement>(null)
  const [info, setInfo] = useState<ReturnType<typeof label>>()
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!,
      spark = fx.current!,
      bubble = speech.current!
    let snapshot: Snapshot | undefined,
      raf = 0,
      next = 0,
      last = '',
      pos = '',
      identity = '',
      summary = '',
      lastFx = '',
      lastPhase = -1
    let gestures = new Gestures(),
      signal: Signal | undefined,
      box: Box | undefined,
      painted: Frame | undefined,
      pixels: Uint32Array | undefined,
      paintedAt = 0
    const reset = () => {
      gestures = new Gestures()
      signal = box = painted = pixels = undefined
      bubble.classList.remove('shown')
      spark.style.display = 'none'
      lastFx = ''
    }
    const off = window.companion.watch((data) => {
      const s = data.session
      const id = [
        data.garden.partner,
        s.mode,
        s.monitor,
        s.size,
        s.visible,
        s.since,
        s.bank,
        data.lab?.edge,
        data.lab?.freeze,
        data.settings.touch.mode,
        data.settings.reduced,
        data.settings.touch.dragging,
        s.preview,
      ].join('/')
      if (identity !== id || !interactive(data, Date.now())) reset()
      identity = id
      snapshot = data
      next = 0
      last = ''
    })
    const bounds = (f: Frame, dpi: number) => ({
      x: f.x / dpi,
      y: f.y / dpi,
      width: (48 * f.scale) / dpi,
      height: (48 * f.scale) / dpi,
    })
    function allowed(v: Snapshot, now: number) {
      const t = read(v.session, now)
      return !t.complete && (!t.running || t.duration - t.elapsed > 620) && !v.session.preview
    }
    function target(v: Snapshot, f: Frame, now: number, dpi: number) {
      return !gestures.falling &&
        allowed(v, now) &&
        !['Landing', 'Ceiling grab', 'Wall turn', 'Jumping', 'Celebrating'].includes(f.pose)
        ? { ...f, dpi }
        : null
    }
    const unlisten = window.companion.points((s) => {
      const now = Date.now(),
        v = snapshot,
        dpi = window.devicePixelRatio
      if (!v || !painted || !pixels || !interactive(v, now) || performance.now() - paintedAt > 125) {
        window.companion.arm(s.epoch, null)
        return
      }
      const over = hit(s, painted, pixels, dpi)
      const area = { x: 0, y: 0, width: innerWidth, height: innerHeight }
      signal = s
      if (s.kind === 'cancel' || s.kind === 'menu' || (!inside(s, area) && gestures.holding)) {
        gestures.cancel(now)
        window.companion.arm(s.epoch, null)
        signal = undefined
      } else {
        gestures.input(
          s,
          now,
          over,
          bounds(painted, dpi),
          box,
          v.settings.touch,
          v.settings.reduced,
          allowed(v, now),
        )
        window.companion.arm(s.epoch, target(v, painted, now, dpi))
      }
      next = 0
    })
    function render(ts: number) {
      raf = requestAnimationFrame(render)
      if (!snapshot || ts < next) return
      const v = snapshot,
        s = v.session,
        now = Date.now(),
        t = read(s, now)
      const { trip, demo, returning } = v.garden
      const partner = returning ?? v.garden.partner ?? v.collection.equipped
      const age = tripAge(trip, now),
        m = v.monitors.find((d) => d.id === s.monitor) ?? v.monitors[0],
        dpi = window.devicePixelRatio
      const viewport = { ...m, width: innerWidth, height: innerHeight, dpi }
      const { w, h, scale } = geometry(viewport, s.size)
      if (trip && age < desktopMs && (demo || s.visible)) {
        reset()
        if (el.width !== 64) el.width = 64
        Object.assign(el.style, {
          width: (64 * scale) / dpi + 'px',
          height: (48 * scale) / dpi + 'px',
          left: '0',
          top: h / dpi + 'px',
        })
        ctx.clearRect(0, 0, 64, cell)
        pickupFrame(ctx, Math.max(0, age), trip.amount, trip.first, partner)
        next = ts + 30
        return
      }
      if (el.width !== cell) {
        el.width = cell
        pos = last = ''
      }
      if (!s.visible || t.leaving || t.returned) {
        reset()
        next = ts + 100
        return
      }
      if (lastPhase !== t.phaseIndex) {
        reset()
        lastPhase = t.phaseIndex
      }
      const base = frozen(locate(s, viewport, now), viewport, v)
      const edge = surface(base, w, h)
      const important =
        !v.lab && ['Landing', 'Ceiling grab', 'Wall turn', 'Jumping', 'Celebrating'].includes(base.pose)
      const can = allowed(v, now)
      if (!can && gestures.holding) gestures.cancel(now)
      const action = can && !important ? gestures.current(now) : undefined
      const ground = reaction(base, edge, action, now, v.settings.reduced, partner)
      const frame = gestures.position(ground, now, dpi, w, h)
      const { pose, tick, x, y, leftWall, accent } = frame
      const id = frameKey(partner, pose, tick, leftWall, accent)
      const changed = id !== last || x !== painted?.x || y !== painted?.y
      if (id !== last || !pixels) {
        paint(ctx, partner, pose, tick, leftWall, accent)
        pixels = renderSprite(partner, pose, tick, leftWall, accent)
        last = id
      }
      painted = frame
      paintedAt = performance.now()
      if (changed && signal && interactive(v, now))
        window.companion.arm(signal.epoch, target(v, frame, now, dpi))
      const p = [x, y, scale, dpi].join(',')
      if (p !== pos) {
        const width = (cell * scale) / dpi + 'px'
        Object.assign(el.style, { width, height: width, left: x / dpi + 'px', top: y / dpi + 'px' })
        pos = p
      }
      const prefs = v.settings.touch
      const b = bounds(frame, dpi)
      if (action && prefs.mode === 'Full' && prefs.effects && !v.settings.reduced) {
        const age = now - action.start,
          key = [action.mood, Math.floor(age / 40), edge, p].join('/')
        if (lastFx !== key) {
          Object.assign(spark.style, {
            display: 'block',
            width: 2 * b.width + 'px',
            height: 2 * b.height + 'px',
            left: b.x - b.width / 2 + 'px',
            top: b.y - b.height / 2 + 'px',
          })
          effects(spark, partner, action.mood, age, edge)
          lastFx = key
        }
      } else if (lastFx) {
        spark.style.display = 'none'
        lastFx = ''
      }
      if (gestures.bubble && signal && interactive(v, now)) {
        const text = label(v, now),
          key = JSON.stringify({ ...text, progress: Math.round(text.progress * 100) })
        if (key !== summary) {
          setInfo(text)
          summary = key
        }
        bubble.dataset.size = prefs.size
        bubble.classList.toggle('still', v.settings.reduced)
        const width = bubble.offsetWidth,
          height = bubble.offsetHeight
        if (!box || !inside(signal, box) || box.width !== width || box.height !== height) {
          box = bubbleBox(b, edge, innerWidth, innerHeight, width, height)
          const tip = pointTip(box, edge, { x: b.x + b.width / 2, y: b.y + b.height / 2 })
          bubble.style.left = box.x + 'px'
          bubble.style.top = box.y + 'px'
          bubble.style.setProperty('--tip-x', tip.left + 'px')
          bubble.style.setProperty('--tip-y', tip.top + 'px')
          bubble.dataset.edge = String(edge)
        }
        bubble.classList.add('shown')
      } else {
        bubble.classList.remove('shown')
        box = undefined
      }
      next = ts + (t.running || action || gestures.dragging || gestures.falling ? 12 : 32)
    }
    raf = requestAnimationFrame(render)
    return () => {
      off()
      unlisten()
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <>
      <canvas className="companion" width={cell} height={cell} ref={canvas} />
      <canvas className="petFx" width="96" height="96" ref={fx} />
      <div className="speech" ref={speech}>
        {info && <Speech info={info} />}
      </div>
    </>
  )
}
