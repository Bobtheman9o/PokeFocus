import { panelHidden } from './visible'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Garden } from './Garden'
import { initial, type Snapshot } from './session'
import { scene, emptyPantry, growth } from './rewards'
import { companions } from './companions'
import {
  defaults,
  decorations,
  environment,
  seasons,
  times,
  weather,
  soundscapes,
  type Decor,
  type Settings,
} from './environment'
import { ornament } from './decorations'
import { palette } from './palettes'
import { playChime } from './sound'

type Props = {
  data: Snapshot
  settings: Settings
  demo: boolean
  change: (value: Settings) => void
  cycle?: number
  setCycle: (start?: number) => void
  close: () => void
}
function Choice<T extends string>({
  name,
  values,
  value,
  change,
}: {
  name: string
  values: readonly T[]
  value: T
  change: (v: T) => void
}) {
  return (
    <label>
      {name}
      <select value={value} onChange={(e) => change(e.target.value as T)}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
}
function Level({ name, value, change }: { name: string; value: number; change: (v: number) => void }) {
  const [draft, set] = useState<number>()
  const dragging = useRef(false)
  const commit = () => {
    dragging.current = false
    if (draft !== undefined) {
      change(draft)
      set(undefined)
    }
  }
  return (
    <label className="level">
      {name}
      <input
        style={{ '--percent': (draft ?? value) + '%' } as React.CSSProperties}
        aria-label={name}
        type="range"
        min="0"
        max="100"
        value={draft ?? value}
        onChange={(e) => {
          if (dragging.current) set(+e.currentTarget.value)
          else change(+e.currentTarget.value)
        }}
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onLostPointerCapture={commit}
        onBlur={commit}
      />
      <span>{draft ?? value}%</span>
    </label>
  )
}
function Toggle({ name, on, toggle }: { name: string; on: boolean; toggle: () => void }) {
  return (
    <button aria-pressed={on} onClick={toggle}>
      {name}
      <span>{on ? 'On' : 'Off'}</span>
    </button>
  )
}
function Icon({ id }: { id: Decor['id'] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    const e = environment({ ...defaults, season: 'Summer', time: 'Daytime', weather: 'Clear' }, 0)
    ornament(g, id, 23, id === 'cherry' ? 48 : id === 'pond' ? 29 : 37, 1580, e, palette(e))
  }, [id])
  return <canvas aria-hidden="true" ref={ref} width={46} height={54} />
}
function DecorList({
  minutes,
  active,
  change,
  demo,
}: {
  minutes: number
  active: Settings['enabled']
  change: (ids: Settings['enabled']) => void
  demo: boolean
}) {
  const next = decorations.find((d) => d.hours * 60 > minutes)
  return (
    <>
      <div className="unlock">
        {demo ? (
          <>
            <span>Preview only · All unlocked</span>
            <button onClick={() => change(active.length ? [] : decorations.map((d) => d.id))}>
              {active.length ? 'Hide all' : 'Show all'}
            </button>
          </>
        ) : (
          <>
            <span>{next ? 'Next • ' + next.name : 'All decorations unlocked'}</span>
            <span>
              {Math.floor(minutes / 60)}h {minutes % 60}m {next ? ' / ' + next.hours + 'h' : ''}
            </span>
          </>
        )}
      </div>
      {!demo && (
        <progress
          value={minutes}
          max={(next?.hours ?? 100) * 60}
          aria-label="Productive study time towards next decoration"
        />
      )}
      <div className="ornaments">
        {decorations.map(({ id, name, hours }) => {
          const locked = !demo && hours * 60 > minutes
          const on = active.includes(id)
          return (
            <button
              key={id}
              disabled={locked}
              aria-pressed={on}
              title={name + ' · ' + hours + ' study hours'}
              onClick={() => change(on ? active.filter((d) => d !== id) : [...active, id])}
            >
              <Icon id={id} />
              <span>
                {id === 'statue' ? 'Golden statue' : name}
                <small>{locked ? hours + 'h needed' : on ? 'Placed' : 'Place'}</small>
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
function Conditions({ settings, cycle }: { settings: Settings; cycle?: number }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    tick(Date.now())
    const id = setInterval(
      () => {
        if (!panelHidden()) tick(Date.now())
      },
      cycle === undefined ? 10000 : 500,
    )
    return () => clearInterval(id)
  }, [cycle])
  const e = environment(settings, now, cycle)
  const clock = [Math.floor(e.minutes / 60), Math.floor(e.minutes % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  return (
    <>
      {settings.time === 'Auto' ? clock + ' · ' : ''}
      {e.time} · {e.season} · {e.weather}
    </>
  )
}
export function EnvironmentView({ data, settings: s, demo, change, cycle, setCycle, close }: Props) {
  const [tab, open] = useState('Scene')
  const [size, stage] = useState(1)
  const [partner, pick] = useState(data.collection.equipped)
  const session = useMemo(() => initial(1), [])
  const preview = useMemo(
    () => ({ ...scene({ ...emptyPantry(), berries: 6, eaten: growth[size] }), partner }),
    [size, partner],
  )
  const [saved, note] = useState('')
  const layers = useRef<HTMLDivElement>(null)
  const update = (patch: Partial<Settings>) => change({ ...s, ...patch })
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [close])
  useEffect(
    () =>
      window.companion.photoResult((file) =>
        note(file ? 'Saved in .local/seven/photos/' + file : 'Could not save this photo'),
      ),
    [],
  )
  useEffect(() => {
    if (!saved) return
    const id = setTimeout(() => note(''), 4200)
    return () => clearTimeout(id)
  }, [saved])
  const photo = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 198
    canvas.height = 180
    const g = canvas.getContext('2d')!
    for (const layer of layers.current!.querySelectorAll('canvas')) g.drawImage(layer, 0, 0)
    window.companion.send({ type: 'photo', pixels: g.getImageData(0, 0, 198, 180).data })
  }
  return (
    <section className={'environment' + (demo ? ' sandbox' : '')}>
      <div className="envBar">
        {!demo && <button onClick={close}>‹ Back</button>}
        <strong>{demo ? 'Environment demo' : 'Garden settings'}</strong>
        {demo ? (
          <button onClick={photo} title="Save the garden as a PNG in .local/seven/photos">
            Photo
          </button>
        ) : (
          <span>Auto-save</span>
        )}
      </div>
      <Garden
        wide
        session={demo ? session : data.session}
        garden={demo ? preview : data.garden}
        settings={s}
        cycle={cycle}
        layers={layers}
        incubating={demo ? null : data.collection.egg}
      />
      <div className="conditions" role="status">
        {saved || <Conditions settings={s} cycle={cycle} />}
      </div>
      <div className="group envTabs">
        {(demo ? ['Scene', 'Décor', 'Sound'] : ['Scene', 'Décor']).map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => open(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Scene' ? (
        <div className="envOptions">
          <Choice
            name="Time of day"
            values={['Auto', ...times]}
            value={s.time}
            change={(time) => {
              setCycle()
              update({ time })
            }}
          />
          <Choice
            name="Weather"
            values={['Auto', ...weather]}
            value={s.weather}
            change={(weather) => update({ weather })}
          />
          <Choice
            name="Season"
            values={['Auto', ...seasons]}
            value={s.season}
            change={(season) => update({ season })}
          />
          <Level name="Particles" value={s.particles} change={(particles) => update({ particles })} />
          <div className="group switches">
            <Toggle name="Ambient life" on={s.life} toggle={() => update({ life: !s.life })} />
            <Toggle name="Reduced motion" on={s.reduced} toggle={() => update({ reduced: !s.reduced })} />
          </div>
          {demo && (
            <>
              <div className="previewOptions">
                <button
                  aria-pressed={cycle !== undefined}
                  onClick={() => {
                    update({ time: 'Auto' })
                    setCycle(cycle === undefined ? Date.now() : undefined)
                  }}
                >
                  {cycle === undefined ? 'Play 24h in 72s' : 'Stop day cycle'}
                </button>
                <Choice
                  name="Pet"
                  values={companions.map((d) => d.name)}
                  value={companions.find((d) => d.id === partner)!.name}
                  change={(name) => pick(companions.find((d) => d.name === name)!.id)}
                />
              </div>
              <div className="group sizes">
                Snorlax size{' '}
                {growth.map((v, i) => (
                  <button key={v} aria-pressed={i === size} onClick={() => stage(i)}>
                    {i + 1}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ) : tab === 'Décor' ? (
        <DecorList
          minutes={data.productiveMinutes}
          active={s.enabled}
          change={(enabled) => update({ enabled })}
          demo={demo}
        />
      ) : (
        <SoundOptions settings={s} update={update} />
      )}
    </section>
  )
}
export function SoundOptions({
  settings: s,
  update,
}: {
  settings: Settings
  update: (patch: Partial<Settings>) => void
}) {
  return (
    <div className="envOptions">
      <div className="group switches">
        <Toggle name="Audio" on={s.audio} toggle={() => update({ audio: !s.audio })} />
        <Toggle
          name="Play minimised"
          on={s.background}
          toggle={() => update({ background: !s.background })}
        />
      </div>
      {!s.audio && <small>Muted · Levels saved. Turn on Audio for sound, including while minimised.</small>}
      <Choice
        name="Soundscape"
        values={soundscapes}
        value={s.sound}
        change={(sound) => update({ sound })}
      />
      <Level name="Music" value={s.ambience} change={(ambience) => update({ ambience })} />
      <Level name="SFX" value={s.effects} change={(effects) => update({ effects })} />
      <Level name="Timer chime" value={s.alerts} change={(alerts) => update({ alerts })} />
      <button className="listen" disabled={!s.audio || !s.alerts} onClick={playChime}>
        Preview timer chime
      </button>
    </div>
  )
}
