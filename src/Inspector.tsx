import { useEffect, useRef, useState } from 'react'
import { companions } from './companions'
import { inspectFrame, inspectActions, originalActions, contacts, timing, type Action } from './inspection'
import './inspector.css'

const checks = ['Dark', 'Grid', 'Silhouette', 'Contacts', 'Hit mask', 'Compare'] as const
type Flags = Record<(typeof checks)[number], boolean>
function Tile({
  id,
  act,
  i,
  zoom,
  flags,
  original = false,
}: {
  id: string
  act: Action
  i: number
  zoom: number
  flags: Flags
  original?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [source, load] = useState<HTMLImageElement>()
  useEffect(() => {
    if (!original) return
    const img = new Image()
    img.onload = () => load(img)
    img.src = new URL('../art/review/baseline.png', import.meta.url).href
    return () => {
      img.onload = null
    }
  }, [original])
  const w = act === 'Pickup' || act === 'Carrying' ? 64 : 48
  useEffect(() => {
    const ctx = ref.current!.getContext('2d', { willReadFrequently: true })!
    const { rgba, mask } = inspectFrame(id, act, i)
    let image = ctx.createImageData(w, 48)
    if (original) {
      ctx.clearRect(0, 0, w, 48)
      if (!source) return
      const row =
        companions.findIndex((c) => c.id === id) * originalActions.length + originalActions.indexOf(act)
      ctx.drawImage(source, 64 * i + (64 - w) / 2, 48 * row, w, 48, 0, 0, w, 48)
      image = ctx.getImageData(0, 0, w, 48)
    } else new Uint32Array(image.data.buffer).set(rgba)
    const px = new Uint32Array(image.data.buffer)
    for (let j = 0; j < px.length; j++) {
      if (!px[j]) continue
      if (flags.Silhouette) px[j] = flags.Dark ? 0xffdcf6ff : 0xff312239
      if (flags['Hit mask']) px[j] = (original ? w === 48 : mask[j]) ? 0xffc7ba14 : 0x668d8294
    }
    if (flags.Contacts) for (const j of contacts(px, w)) px[j] = 0xff5836ff
    ctx.putImageData(image, 0, 0)
  }, [act, id, i, flags, source, original, w])
  return (
    <figure>
      <div style={{ background: flags.Dark ? '#27324b' : '#fdf1d9' }}>
        <canvas
          ref={ref}
          aria-label={act + ' frame ' + (i + 1)}
          width={w}
          height={48}
          style={{ width: w * zoom, height: 48 * zoom }}
        />
        {flags.Grid && zoom > 1 && <span style={{ backgroundSize: zoom + 'px ' + zoom + 'px' }} />}
      </div>
      <figcaption>
        {original ? 'Before · ' : ''}
        {act} · {i + 1}/{timing(id, act)[0]}
      </figcaption>
    </figure>
  )
}

export function Inspector({ initial }: { initial: string }) {
  const [id, select] = useState(initial)
  const [act, choose] = useState<Action>('Traversing')
  const [other, compare] = useState<Action | 'Before'>('Before')
  const [flags, show] = useState<Flags>({
    Dark: false,
    Grid: false,
    Silhouette: false,
    Contacts: false,
    'Hit mask': false,
    Compare: false,
  })
  const [zoom, magnify] = useState(3)
  const [rate, speed] = useState(1)
  const [playing, play] = useState(true)
  const [index, seek] = useState(0)
  const [length, ms] = timing(id, act)
  const frame = index % length
  const original = other === 'Before' && originalActions.includes(act)
  const second = other === 'Before' ? (original ? act : 'Idle') : other
  const count = timing(id, second)[0]
  useEffect(() => {
    if (!playing) return
    const interval = ms / rate
    let previous = performance.now(),
      raf = 0
    function tick(now: number) {
      const elapsed = Math.floor((now - previous) / interval)
      if (elapsed > 0) {
        previous += elapsed * interval
        seek((i) => (i + elapsed) % length)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, rate, ms, length])
  function step(n: number) {
    play(false)
    seek((frame + length + n) % length)
  }
  const options = inspectActions.map((a) => <option key={a}>{a}</option>)
  return (
    <div className="inspector">
      <div className="pick">
        <select
          aria-label="Companion to inspect"
          value={id}
          onChange={(e) => {
            select(e.target.value)
            seek(0)
          }}
        >
          {companions.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Animation to inspect"
          value={act}
          onChange={(e) => {
            const a = e.target.value as Action
            choose(a)
            seek(0)
            if (other === 'Before' && !originalActions.includes(a)) compare('Idle')
          }}
        >
          {options}
        </select>
      </div>
      {flags.Compare && (
        <select
          aria-label="Compare animation"
          value={other}
          onChange={(e) => compare(e.target.value as Action | 'Before')}
        >
          {originalActions.includes(act) && <option value="Before">Before · original 5B artwork</option>}
          {options}
        </select>
      )}
      <div className={'inspectionStage' + (flags.Dark ? ' night' : '')}>
        <div>
          {flags.Compare && (
            <Tile
              id={id}
              act={second}
              i={Math.floor((frame * count) / length)}
              zoom={zoom}
              flags={flags}
              original={original}
            />
          )}
          <Tile id={id} act={act} i={frame} zoom={zoom} flags={flags} />
        </div>
      </div>
      <div className="group scales" aria-label="Pixel zoom">
        {[1, 2, 3, 4, 8].map((n) => (
          <button key={n} aria-pressed={n === zoom} onClick={() => magnify(n)}>
            {n}×
          </button>
        ))}
      </div>
      <div className="inspectionFlags">
        {checks.map((f) => (
          <label key={f}>
            <input type="checkbox" checked={flags[f]} onChange={() => show({ ...flags, [f]: !flags[f] })} />
            {f}
          </label>
        ))}
      </div>
      <div className="player">
        <button onClick={() => step(-1)} aria-label="Previous frame">
          ‹ Prev
        </button>
        <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        <button onClick={() => step(1)} aria-label="Next frame">
          Next ›
        </button>
      </div>
      <div className="group speeds">
        {[0.25, 0.5, 1, 2].map((n) => (
          <button key={n} aria-pressed={n === rate} onClick={() => speed(n)}>
            {n}×
          </button>
        ))}
      </div>
      <p>
        {flags.Contacts && 'Red marks pixels touching a stage edge. '}
        {flags['Hit mask'] && 'Teal shows the input shape. Delivery stays click-through. '}
        {flags.Grid && zoom === 1 && 'Zoom in for the grid. '}
        {flags.Compare
          ? 'The right clip sets the pace. Both follow the same fraction of a cycle. '
          : 'These previews leave your timer and collection alone.'}
      </p>
    </div>
  )
}
