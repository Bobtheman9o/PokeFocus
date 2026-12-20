import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { whileVisible } from './visible'
import { gardenFrame } from './gardenFrame'
import { defaults, environment, type Settings } from './environment'
import { Incubator, EggPicker } from './Pokedex'
import { friend, type Egg } from './collection'
import { companion, companions } from './companions'
import { clearingHeight } from './clearing'
import { fruitIcon } from './harvestArt'
import { read, type Session, type Snapshot, celebrateMs, exitMs } from './session'
import { clock } from './routines'
import {
  batch,
  busy,
  desktopMs,
  grew,
  growth,
  mealEnd,
  minutesPerBerry,
  stage,
  tripAge,
  type Scene,
} from './rewards'

const { send } = window.companion
const berries = (n: number) => n + (n === 1 ? ' berry' : ' berries')

type Props = {
  session: Session
  garden: Scene
  effect?: string
  visit?: () => void
  wide?: boolean
  children?: ReactNode
  incubating?: Egg | null
  settings?: Settings
  cycle?: number
  layers?: RefObject<HTMLDivElement | null>
}
export function Garden({
  effect,
  session,
  garden,
  visit,
  wide = false,
  children,
  incubating,
  settings = defaults,
  cycle,
  layers,
}: Props) {
  const bg = useRef<HTMLCanvasElement>(null)
  const fg = useRef<HTMLCanvasElement>(null)
  const height = wide ? clearingHeight : 76
  const render = useRef<ReturnType<typeof gardenFrame> | null>(null)
  useEffect(() => {
    render.current = gardenFrame(bg.current!.getContext('2d')!, fg.current!.getContext('2d')!, wide)
  }, [wide])
  useEffect(() => {
    const ctx = fg.current!.getContext('2d')!
    return whileVisible(() => {
      const now = Date.now(),
        t = read(session, now)
      ctx.clearRect(0, 0, 198, height)
      render.current!(environment(settings, now, cycle), session, garden, now, incubating)
      if (effect && effect !== 'None' && !busy(garden, now)) {
        const t = settings.reduced ? 0 : now / 1200
        for (let i = 0; i < 8; i++) {
          const x = Math.round(12 + 24 * i + 5 * Math.sin(i + t)),
            petal = effect === 'Petals'
          const y = Math.round(
            petal ? (11 * i + t * 6) % (height - 10) : height * 0.4 + 12 * Math.sin(i * 9 + t),
          )
          ctx.fillStyle = petal ? '#e68494' : '#e5ad45'
          ctx.fillRect(x, y, 2, 2)
          ctx.fillStyle = petal ? '#ffd3dd' : '#fffea2'
          ctx.fillRect(x + 1, y - 1, petal ? 2 : 1, 2)
        }
      }
      const fast =
        busy(garden, now) || t.leaving || (t.returned && t.elapsed - t.duration < celebrateMs + exitMs)
      if (fast) return 35
      if (!settings.reduced || cycle !== undefined) return 85
      // Session state, interaction and manual preferences invalidate this effect.
      return settings.time === 'Auto' || settings.weather === 'Auto' || settings.season === 'Auto'
        ? 5000
        : undefined
    })
  }, [session, garden, wide, height, incubating, settings, cycle, effect])
  const pending = garden.pantry.pending
  return (
    <div ref={layers} className={'scene' + (wide ? ' fullGarden' : '')}>
      <canvas ref={bg} width={198} height={height} aria-hidden="true" />
      <canvas ref={fg} width={198} height={height} aria-label="Snorlax resting in the garden" />
      {visit && (
        <button
          className="basketTarget"
          title="Visit garden"
          aria-label="Visit the berry basket"
          onClick={visit}
        />
      )}
      {visit && pending > 0 && (
        <button className="arrival" onClick={visit}>
          +{berries(pending)}
          <span>Visit garden ›</span>
        </button>
      )}
      {children}
    </div>
  )
}

function Fruit({ seed }: { seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    ctx.clearRect(0, 0, 16, 16)
    fruitIcon(ctx, 0, 0, seed)
  }, [seed])
  return <canvas aria-hidden="true" width={16} height={16} ref={ref} />
}

export function GardenView({
  data,
  now,
  back,
  customise,
}: {
  data: Snapshot
  now: number
  back: () => void
  customise: () => void
}) {
  const { garden: g, session: s } = data
  const { pantry: p, meal, trip, demo } = g
  const { revision, pending, eaten } = p
  const i = stage(eaten),
    goal = growth[i + 1]
  const waiting = busy(g, now)
  const locked = waiting || !p.berries
  const count = Math.min(batch, p.berries)
  const feed = (count: number) => send({ type: 'feed', count, revision, demo })
  const t = read(s, now)
  const action = (
    action: 'stage' | 'grow' | 'reset' | 'deliver' | 'back' | 'speed' | 'courier',
    index?: number,
  ) => send({ type: 'demo', action, index })
  const eating = meal && now < mealEnd(meal)
  const courier = companion(g.returning ?? g.partner)
  const name = friend(data.collection, courier.id)?.nickname
  const message = eating
    ? grew(meal) && now - meal.start > 3150 / meal.rate
      ? 'Snorlax grew!'
      : 'Munching · ' + berries(meal.count)
    : waiting && trip
      ? tripAge(trip, now) < desktopMs
        ? (name && name.length <= 10 ? name : courier.name) + ' is on the way!'
        : '+' + berries(trip.amount) + ' delivered!'
      : pending
        ? '+' + berries(pending) + ' in the basket!'
        : ''
  useEffect(() => {
    if (!pending || waiting || demo) return
    function acknowledge() {
      if (document.visibilityState === 'visible') send({ type: 'seen', revision })
    }
    const timer = setTimeout(acknowledge, 2200)
    return () => clearTimeout(timer)
  }, [pending, revision, waiting, demo])
  const needed = minutesPerBerry - p.minutes
  return (
    <div className="orchard">
      {demo && (
        <div className="demoHead">
          Garden demo
          <select
            aria-label="Practice courier"
            disabled={waiting}
            value={companions.indexOf(courier)}
            onChange={(e) => action('courier', +e.target.value)}
          >
            {companions.map((d, i) => (
              <option key={d.id} value={i}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <Garden
        session={s}
        garden={g}
        effect={data.trainer?.look.effect}
        settings={data.settings}
        wide
        incubating={demo ? null : data.collection.egg}
      >
        <button
          className="basketTarget"
          disabled={locked}
          onClick={() => feed(1)}
          title="Feed one berry"
          aria-label="Feed one berry from the basket"
        />
        {!!message && (
          <div className="gardenMessage" role="status">
            {message}
          </div>
        )}
      </Garden>
      {data.active && (
        <button className="livePhase" onClick={back}>
          <span>
            {t.running ? '' : 'Paused · '}
            {s.routine?.phases[t.phaseIndex].name || 'Timer'}
          </span>{' '}
          {clock(t.remaining)} ‹
        </button>
      )}
      {!demo &&
        (data.collection.egg ? (
          <Incubator
            reduced={data.settings.reduced}
            egg={data.collection.egg}
            active={data.active}
            waiting={waiting}
          />
        ) : (
          <EggPicker
            book={data.collection}
            locked={
              data.active
                ? 'Choose an egg after your session.'
                : waiting
                  ? 'Wait for the garden animation to finish.'
                  : ''
            }
          />
        ))}
      <div className="harvestLine">
        <strong>
          <span className="fruitRow">
            {Array.from({ length: p.berries >= 1000 ? 2 : count || 1 }, (_, n) => (
              <Fruit key={n} seed={p.berries ? eaten + n : 0} />
            ))}
          </span>
          {berries(p.berries)}
        </strong>
        <div>
          {p.minutes} / {minutesPerBerry} min to next study berry
        </div>
      </div>
      <div className="feedRow">
        <button className="primary" disabled={locked} onClick={() => feed(1)}>
          Feed one
        </button>
        <button disabled={locked || count <= 1} onClick={() => feed(count)}>
          {count > 1 ? 'Feed ' + count : 'Feed up to ' + batch}
        </button>
      </div>
      <div className="growth">
        <div>
          <strong>Snorlax · Size {i + 1}</strong>
          <span>{eaten} eaten</span>
        </div>
        <progress aria-label="Lifetime berries toward next size" value={goal ? eaten : 1} max={goal || 1} />
        <div className="nextSize">
          {goal ? berries(goal - eaten) + ' to size ' + (i + 2) : 'Fully grown! Always room for berries.'}
        </div>
      </div>
      {!demo && (
        <div className="planHint">
          Feed Snorlax to grow. Quest bonuses go straight into the basket and leave study progress
          unchanged.
        </div>
      )}
      {demo ? (
        <div className="demoControls">
          <div className="group">
            {growth.map((v, k) => (
              <button key={v} disabled={waiting} aria-pressed={i === k} onClick={() => action('stage', k)}>
                Size {k + 1}
              </button>
            ))}
          </div>
          <div>
            <button disabled={waiting} onClick={() => action('deliver')}>
              Deliver +{batch}
            </button>
            <button disabled={waiting || !goal} onClick={() => action('grow')}>
              Grow
            </button>
            <button aria-pressed={g.slow} disabled={waiting} onClick={() => action('speed')}>
              ½ speed
            </button>
            <button onClick={() => action('reset')}>Reset</button>
          </div>
        </div>
      ) : (
        <div className="earnHint">
          <span>
            {p.berries
              ? '1 berry per 5 study min'
              : needed + ' study ' + (needed === 1 ? 'min' : 'mins') + ' to a berry'}{' '}
            · Breaks excluded
          </span>
          <button className="customise" onClick={customise}>
            Customise
          </button>
        </div>
      )}
    </div>
  )
}
