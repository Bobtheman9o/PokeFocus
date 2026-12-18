import { Inspector } from './Inspector'
import { useState, useRef, useEffect } from 'react'
import { type Pose } from './clips'
import { type Snapshot, type Style, styles, exitMs, celebrateMs } from './session'
import { locate, geometry } from './route'
import { paint, companion, exposure } from './companions'

const tabs = ['Clips', 'Compare', 'Pacing', 'Inspect'] as const
const minutesList = [3, 5, 17, 25, 50]
const edgeNames = ['Ground', 'Right', 'Ceiling', 'Left']
function Art({ pose, time, grid, id }: { id?: string; pose: Pose; time: number; grid: boolean }) {
  const n = exposure(id, pose, time)
  const clips = companion(id).timing
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => paint(ref.current!.getContext('2d')!, id, pose, n * clips[pose][1]), [id, pose, n, clips])
  return (
    <figure>
      <div className={grid ? 'pixelGrid' : ''}>
        <canvas ref={ref} width={48} height={48} />
      </div>
      <figcaption>
        {pose} · Frame {n + 1} / {clips[pose][0]}
      </figcaption>
    </figure>
  )
}

function clock(ms: number) {
  const secs = Math.max(0, Math.floor(ms / 1000))
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
}

// A clipped view of the real route. The camera follows the sprite at
// the same scale along every edge, including the two adjacent walls in a turn.
function Pacing({
  data,
  time,
  minutes,
  style,
  seek,
}: {
  data: Snapshot
  time: number
  minutes: number
  style: Style
  seek: (n: number) => void
}) {
  const m = data.monitors.find((m) => m.id === data.session.monitor) ?? data.monitors[0]
  const s = {
    ...data.session,
    mode: 0 as const,
    routine: null,
    minutes,
    style,
    since: 0,
    bank: 0,
    preview: null,
    scrubbing: false,
    fromGarden: true,
  }
  const { w, h, perimeter } = geometry(m, s.size)
  const duration = minutes * 60000
  const f = locate(s, m, time)
  const stage = useRef<HTMLCanvasElement>(null)
  const actor = useRef<HTMLCanvasElement>(null)
  const offsets = [0, w, w + h, 2 * w + h]
  const edge = offsets.filter((d) => d <= f.progress * perimeter).length - 1
  useEffect(() => {
    const g = stage.current!.getContext('2d')!
    const ctx = actor.current!.getContext('2d')!
    paint(ctx, data.garden.partner, f.pose, f.tick, f.leftWall, f.accent)
    const X = Math.round(f.x / f.scale),
      Y = Math.round(f.y / f.scale)
    const width = Math.round(w / f.scale) + 48,
      height = Math.round(h / f.scale) + 48
    const a = Math.max(0, Math.min(width - 124, X - 38))
    const b = Math.max(0, Math.min(height - 78, Y - 15))
    g.fillStyle = '#77986c'
    g.fillRect(0, 0, 132, 86)
    g.save()
    g.translate(4 - a, 4 - b)
    g.fillStyle = '#c2ead5'
    g.fillRect(0, 0, width, height)
    g.strokeStyle = '#4b6348'
    g.lineWidth = 2
    g.strokeRect(-1, -1, width + 2, height + 2)
    g.fillStyle = '#9ed6c3'
    for (let i = a - (a % 12); i < Math.min(width, a + 132); i += 12)
      for (let j = b - (b % 12); j < Math.min(height, b + 86); j += 12) g.fillRect(i + 5, j + 5, 1, 1)
    g.fillStyle = '#ffedab'
    for (let i = 0; i < width; i += 12) {
      g.fillRect(i, -4, 2, 2)
      g.fillRect(i, height + 2, 2, 2)
    }
    for (let j = 0; j < height; j += 12) {
      g.fillRect(-4, j, 2, 2)
      g.fillRect(width + 2, j, 2, 2)
    }
    if (time >= exitMs) g.drawImage(actor.current!, X, Y)
    g.restore()
  }, [f.x, f.y, f.pose, f.tick, f.leftWall, w, h, f.scale, f.accent, data.garden.partner])
  return (
    <>
      <canvas className="camera" ref={stage} width={132} height={86} />
      <canvas hidden ref={actor} width={48} height={48} />
      <div className="readout">
        <span>
          {edgeNames[edge]} · {time < exitMs ? 'Leaving' : f.pose}
        </span>
        <span>
          {clock(Math.min(duration, time))} / {minutes}:00
        </span>
      </div>
      <input
        aria-label="Session preview time"
        type="range"
        min={0}
        max={duration}
        step={25}
        value={time}
        onChange={(e) => seek(+e.target.value)}
      />
      <div className="group edges">
        {[...edgeNames, 'Finish'].map((name, i) => (
          <button
            key={name}
            onClick={() => seek(Math.max(0, (duration * (offsets[i] ?? perimeter)) / perimeter - 1100))}
          >
            {name}
          </button>
        ))}
      </div>
    </>
  )
}

export function Viewer({ data, close }: { data: Snapshot; close: () => void }) {
  const id = data.garden.partner,
    clips = companion(id).timing,
    actions = companion(id).poses
  const [tab, setTab] = useState<(typeof tabs)[number]>('Clips')
  const [pose, setPose] = useState<Pose>('Running')
  const [grid, setGrid] = useState(false)
  const [playing, play] = useState(true)
  const [rate, speed] = useState(1)
  const [minutes, length] = useState(25)
  const [style, choose] = useState<Style>(data.session.style)
  const [time, seek] = useState(0)
  const [walkTime, setWalk] = useState(0)
  const pace = tab === 'Pacing',
    compare = tab === 'Compare'
  const duration = minutes * 60000
  function reset() {
    seek(0)
    setWalk(0)
  }
  useEffect(() => {
    if (!playing || tab === 'Inspect') return
    let prev = performance.now(),
      raf = 0
    function draw(now: number) {
      const dt = Math.max(0, now - prev) * rate
      prev = now
      seek((t) => (pace ? (t + dt) % (duration + celebrateMs) : t + dt))
      if (compare) setWalk((t) => t + dt)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [playing, rate, pace, duration, compare, tab])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [close])
  function step(dir: number) {
    play(false)
    function move(clip: Pose, t: number) {
      const [n, interval] = clips[clip]
      return ((exposure(id, clip, t) + n + dir) % n) * interval
    }
    if (pace) seek(Math.max(0, Math.min(duration + 2000, time + dir * 50)))
    else if (compare) {
      seek(move('Running', time))
      setWalk(move('Walking', walkTime))
    } else seek(move(pose, time))
  }
  return (
    <section className="viewer">
      <div className="viewTitle">
        <h2>Animation viewer</h2>
        <button onClick={close}>‹ Back</button>
      </div>
      <div className="group tabs">
        {tabs.map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => {
              setTab(name)
              speed(1)
              reset()
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === 'Inspect' ? (
        <Inspector initial={companion(id).id} />
      ) : (
        <>
          {pace ? (
            <div className="paceview">
              <div className="pick">
                <select
                  aria-label="Session length"
                  value={minutes}
                  onChange={(e) => {
                    length(+e.target.value)
                    reset()
                  }}
                >
                  {minutesList.map((n) => (
                    <option key={n} value={n}>
                      {n} minutes
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Preview style"
                  value={style}
                  onChange={(e) => {
                    choose(e.target.value as Style)
                    reset()
                  }}
                >
                  {styles.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
              <Pacing data={data} minutes={minutes} time={time} style={style} seek={seek} />
            </div>
          ) : (
            <>
              {!compare && (
                <select
                  aria-label="Animation clip"
                  value={pose}
                  onChange={(e) => {
                    setPose(e.target.value as Pose)
                    reset()
                  }}
                >
                  {actions.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              )}
              <div className={compare ? 'art pair' : 'art'}>
                {compare ? (
                  <>
                    <Art id={id} pose="Walking" time={walkTime} grid={grid} />
                    <Art id={id} pose="Running" time={time} grid={grid} />
                  </>
                ) : (
                  <Art id={id} pose={pose} time={time} grid={grid} />
                )}
              </div>
              <label className="gridCheck">
                <input type="checkbox" checked={grid} onChange={() => setGrid(!grid)} /> Pixel grid
              </label>
            </>
          )}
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
            {(pace ? [0.25, 0.5, 1, 2, 16, 60] : [0.25, 0.5, 1, 2]).map((v) => (
              <button key={v} aria-pressed={rate === v} onClick={() => speed(v)}>
                {v}×
              </button>
            ))}
          </div>
          <p>
            {pace
              ? 'Drag the timeline or jump to an edge. The camera follows the desktop route. Each step moves 50 ms.'
              : 'Use Prev and Next to pause and inspect individual frames.'}{' '}
            The viewer runs independently of your timer.
          </p>
        </>
      )}
    </section>
  )
}
