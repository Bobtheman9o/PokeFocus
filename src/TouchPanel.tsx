import { consequence } from './touch'
import { useEffect, useRef, useState } from 'react'
import { paint, companion } from './companions'
import { species } from './collection'
import { read, type Snapshot } from './session'
import {
  delays,
  edges,
  label,
  menuItems,
  modes,
  scenes,
  sizes,
  type Preferences,
  type Quick,
  type Lab,
} from './touch'

const { send, watch, quick, press } = window.companion

export function ContactPad() {
  const held = useRef(false)
  function finish(kind: 'cancel' | 'up') {
    if (!held.current) return
    held.current = false
    press(kind)
  }
  return (
    <div
      className="pawPad"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button === 2) {
          press('menu', e.clientX, e.clientY)
          return
        }
        if (e.button !== 0 || !e.isPrimary) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        held.current = true
        press('down', e.clientX, e.clientY)
      }}
      onPointerUp={(e) => {
        if (e.button === 0) {
          held.current = false
          press('up')
        }
      }}
      onPointerCancel={() => finish('cancel')}
      onLostPointerCapture={() => finish('cancel')}
    />
  )
}
const actions: Record<Quick, string> = {
  pause: 'Pause',
  start: 'Resume',
  reset: 'Restart phase',
  open: 'Open PokéFocus',
  garden: 'Visit garden',
  visibility: 'Hide companion',
  end: 'End session',
  close: 'Close',
}
export function QuickMenu() {
  const [view, set] = useState<Snapshot>(),
    [now, tick] = useState(Date.now),
    [confirm, ask] = useState<Quick>()
  useEffect(() => {
    const off = watch(set),
      timer = setInterval(() => tick(Date.now()), 100)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') quick('close')
    }
    window.addEventListener('keydown', key)
    return () => {
      off()
      clearInterval(timer)
      window.removeEventListener('keydown', key)
    }
  }, [])
  if (!view) return null
  const text = label(view, now),
    s = view.session,
    time = read(s, now),
    next = s.routine?.phases[time.phaseIndex + 1]
  return (
    <div className="quick">
      <div className="quickHead">
        <span title={text.title}>{text.title}</span>
        <b>{text.state === 'Idle' ? '♥' : text.clock}</b>
      </div>
      {confirm ? (
        <>
          <p>{consequence(s, confirm === 'end')}</p>
          <button autoFocus onClick={() => ask(undefined)}>
            Keep studying
          </button>
          <button className="danger" onClick={() => quick(confirm, true)}>
            Yes, {confirm === 'end' ? 'end session' : 'restart'}
          </button>
        </>
      ) : (
        <>
          {next && text.state !== 'Idle' && (
            <div className="nextUp" title={next.name}>
              Next: {next.name}
            </div>
          )}
          {menuItems(view, now).map((a) => (
            <button
              className={a === 'end' ? 'danger' : ''}
              key={a}
              onClick={() => (a === 'end' || a === 'reset' ? ask(a) : quick(a))}
            >
              {a === 'reset' && !s.routine ? 'Restart timer' : actions[a]}
            </button>
          ))}
        </>
      )}
    </div>
  )
}
function Portrait({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    paint(ctx, id, 'Idle', 300, false, 3)
  }, [id])
  return <canvas width="48" height="48" ref={ref} />
}
const choices = {
  Full: 'Hover for time. Right-click your companion for session controls.',
  Study: 'Hover for time. Right-click for controls. Quiet reactions.',
  Ghost: 'All clicks pass through. The timer keeps going.',
}
export function TouchPanel({ data, close }: { data: Snapshot; close: () => void }) {
  const p = data.settings.touch,
    lab = data.lab,
    s = data.session
  const change = (x: Partial<Preferences>) => send({ type: 'touch', value: { ...p, ...x } })
  const test = (x: Partial<Lab>) => {
    if (lab) send({ type: 'lab', value: { ...lab, ...x } })
  }
  const back = () => {
    if (lab) send({ type: 'lab', value: null })
    close()
  }
  return (
    <section className="touchPanel">
      <div className="touchHeading">
        <Portrait id={lab?.id ?? data.garden.partner ?? data.collection.equipped} />
        <div>
          <small>{s.mode ? 'TEST MODE · UNSAVED' : 'DESKTOP COMPANION'}</small>
          <h2>{lab ? 'Interaction demo' : 'Interactions'}</h2>
        </div>
        {!lab && <button onClick={back}>Done</button>}
      </div>
      {lab && (
        <div className="labControls">
          <div className="petChoices">
            {species.map((c) => (
              <button
                key={c.id}
                title={c.name}
                aria-label={c.name}
                aria-pressed={lab.id === c.id}
                onClick={() => test({ id: c.id })}
              >
                <Portrait id={c.id} />
              </button>
            ))}
          </div>
          <div className="group">
            {edges.map((e, i) => (
              <button key={e} aria-pressed={lab.edge === i} onClick={() => test({ edge: i, freeze: true })}>
                {e}
              </button>
            ))}
          </div>
          <div className="row">
            <label htmlFor="situation">{companion(lab.id).name}</label>
            <select
              id="situation"
              value={lab.scene}
              onChange={(e) => test({ scene: e.target.value as Lab['scene'] })}
            >
              {scenes.map((scene) => (
                <option key={scene}>{scene}</option>
              ))}
            </select>
          </div>
          <div className="row">
            <label>
              <input type="checkbox" checked={lab.freeze} onChange={() => test({ freeze: !lab.freeze })} />{' '}
              Freeze route
            </label>
            <button onClick={() => send({ type: 'lab', value: lab, replay: true })}>
              {s.visible ? 'Replay scene' : 'Bring back'}
            </button>
          </div>
          <p>
            {edges[lab.edge]} · {lab.freeze ? 'Movement frozen' : 'Following the route'} ·{' '}
            {read(s, Date.now()).running ? 'Clock running' : 'Clock stopped'}
          </p>
        </div>
      )}
      <div className="modeChoice group">
        {modes.map((mode) => (
          <button key={mode} aria-pressed={p.mode === mode} onClick={() => change({ mode })}>
            {mode}
          </button>
        ))}
      </div>
      <p>{choices[p.mode]}</p>
      <div className="row">
        <label htmlFor="delay">Hover delay</label>
        <select
          id="delay"
          disabled={p.mode === 'Ghost'}
          value={p.delay}
          onChange={(e) => change({ delay: +e.target.value })}
        >
          {delays.map((n) => (
            <option key={n} value={n}>
              {n} ms
            </option>
          ))}
        </select>
      </div>
      <div className="row">
        <label htmlFor="speech">Bubble size</label>
        <select
          id="speech"
          disabled={p.mode === 'Ghost'}
          value={p.size}
          onChange={(e) => change({ size: e.target.value as Preferences['size'] })}
        >
          {sizes.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      <div className="petChecks">
        {(['effects', 'awareness', 'petting', 'dragging'] as const).map((k, i) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={p[k]}
              disabled={p.mode !== 'Full' || data.settings.reduced}
              onChange={() => change({ [k]: !p[k] })}
            />
            {['Reaction effects', 'Cursor awareness', 'Petting', 'Dragging'][i]}
          </label>
        ))}
      </div>
      {data.settings.reduced && <p>Reduced motion is on in Garden settings. Only quiet reactions play.</p>}
      <div className="touchHint">
        {p.mode === 'Ghost' ? (
          'Choose Study or Full to bring back hover and right-click controls.'
        ) : (
          <>
            {p.mode === 'Full' && !data.settings.reduced && (
              <p>
                Double-click for a greeting. {p.petting && 'Stroke the head for hearts.'}{' '}
                {p.dragging && 'Drag and release to send your friend home.'}
              </p>
            )}
            <p>Hide task names in the bubble under Settings → Desktop companion.</p>
          </>
        )}
      </div>
    </section>
  )
}
