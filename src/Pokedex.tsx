import { Sheet } from './JournalForms'
import { useEffect, useRef, useState } from 'react'
import {
  bonds,
  eggChoices,
  type Collection,
  friend,
  incubation,
  level,
  nickname,
  percent,
  rarities,
  stages,
  type Discovery,
  type Egg,
  type Friend,
  type PracticeAction,
  type Rarity,
} from './collection'
import { companions, companion } from './companions'
import { egg as drawEgg, hatch, hatchDuration, nest } from './eggArt'
import { brush, hero } from './harvestArt'
import { paintLand } from './landscape'
import { palette } from './palettes'
import { atmosphere } from './atmosphere'
import { environment, type Settings } from './environment'
import { whileVisible } from './visible'
import { busy } from './rewards'
import type { Snapshot } from './session'

const { send } = window.companion
const practice = (action: PracticeAction['action'], value?: number) =>
  send({ type: 'practice', action, value })
const number = (id: string) => String(companions.findIndex((d) => d.id === id) + 1).padStart(3, '0')
const duration = (m: number) =>
  m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '')
function MiniEgg({ kind, pct = 0, reduced = false }: { kind: Rarity; pct?: number; reduced?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const draw = () => {
      ctx.clearRect(0, 0, 30, 30)
      drawEgg(ctx, 15, 27, kind, pct, reduced ? 0 : Date.now())
    }
    return whileVisible(() => {
      draw()
      return reduced || pct < 75 ? undefined : 85
    })
  }, [kind, pct, reduced])
  return <canvas aria-hidden ref={ref} width={30} height={30} />
}

function eggLabel(egg: Egg) {
  return companion(egg.species).name + ' egg'
}

function EggChoice({
  id,
  minutes,
  disabled,
  full = false,
}: {
  id: string
  minutes: number
  disabled: boolean
  full?: boolean
}) {
  const [confirm, ask] = useState(false)
  const name = id ? companion(id).name : ''
  return (
    <>
      <button className="equip" disabled={disabled} onClick={() => ask(true)}>
        Incubate{full ? ' ' + name : ''}
      </button>
      {confirm && id && (
        <Sheet title={'Incubate ' + name + '?'} close={() => ask(false)}>
          <div className="jReflect">
            <strong>1 of 1 slots free · {duration(minutes)} of study</strong>
            <p>
              Only study time in completed sessions counts. You can’t cancel or switch eggs until you hatch{' '}
              {name} in Garden.
            </p>
            <div className="paperActions">
              <button data-first onClick={() => ask(false)}>
                Cancel
              </button>
              <button
                className="jGo"
                disabled={disabled}
                onClick={() => {
                  ask(false)
                  send({ type: 'incubate', id })
                }}
              >
                Confirm {name}
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  )
}
export function EggPicker({ book, locked }: { book: Collection; locked: string }) {
  const [id, choose] = useState('')
  const available = eggChoices(book)
  if (!available.length) return null
  const choice = available.find((d) => d.id === id)
  const rarity = choice?.rarity
  return (
    <>
      <small>{locked || 'One egg at a time · No swaps until hatch'}</small>
      <div className="incubator eggPicker">
        <MiniEgg kind={rarity ?? 'Common'} />
        <select
          disabled={!!locked}
          value={id}
          onChange={(e) => choose(e.target.value)}
          aria-label="Choose your next egg"
        >
          <option value="" disabled>
            {book.friends.length === 1 ? `First egg · ${incubation.Common} min` : 'Choose your next egg'}
          </option>
          {available.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} · {duration(incubation[d.rarity])}
            </option>
          ))}
        </select>
        <EggChoice id={id} minutes={rarity ? incubation[rarity] : 0} disabled={!!locked || !choice} />
      </div>
    </>
  )
}

export function Incubator({
  egg,
  active,
  waiting,
  reduced,
}: {
  egg: Egg
  active: boolean
  waiting: boolean
  reduced: boolean
}) {
  const pct = percent(egg)
  const left = egg.target - egg.minutes
  return (
    <div className="incubator">
      <MiniEgg kind={egg.rarity} pct={pct} reduced={reduced} />
      <div>
        <div className="between">
          <b title={egg.rarity + ' egg'}>{eggLabel(egg)}</b>
          <span>
            {left
              ? duration(left) + ' left · ' + pct + '%'
              : active
                ? 'Ready after your session'
                : 'Ready to hatch!'}
          </span>
        </div>
        <progress aria-label="Egg incubation" value={egg.minutes} max={egg.target} />
      </div>
      {!left && (
        <button disabled={active || waiting} onClick={() => send({ type: 'hatch', egg: egg.id })}>
          Hatch
        </button>
      )}
    </div>
  )
}

export function Portrait({
  id,
  locked = false,
  animate = false,
}: {
  id: string
  locked?: boolean
  animate?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!,
      d = companion(id)
    const start = Date.now()
    function draw() {
      const age = Date.now() - start
      const { pose, tick } =
        animate && !locked
          ? age % 7200 < 950
            ? { pose: 'Celebrating' as const, tick: age % 7200 }
            : d.gardenIdle(age)
          : { pose: d.portrait, tick: 0 }
      ctx.clearRect(0, 0, 48, 48)
      hero(ctx, 0, 0, pose, tick, false, id, locked)
    }
    return whileVisible(() => {
      draw()
      return !animate || locked ? undefined : 55
    })
  }, [id, locked, animate])
  return <canvas aria-hidden width={48} height={48} ref={ref} />
}
// Hold the same light during a reveal, keeping the whole stage free for
// the egg, shell fragments, new companion and dialogue.
function backdrop(ctx: CanvasRenderingContext2D, wide: boolean, s: Settings) {
  const e = environment({ ...s, enabled: [], life: false }, Date.now())
  const p = palette(e)
  paintLand(ctx, wide, e, p)
  atmosphere(ctx, e, p, Date.now(), wide)
  return p
}
function Field({ id, rarity, settings }: { id: string; rarity?: string; settings: Settings }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current!.getContext('2d')!
    const p = backdrop(g, false, settings)
    const { oval } = brush(g)
    oval(99, 69, 34, 4, '#' + p.turf[2])
    oval(99, 69, 24, 3, '#' + p.turf[0])
  }, [settings])
  return (
    <div className="field">
      <canvas ref={ref} width={198} height={76} aria-hidden />
      <Portrait id={id} animate={!settings.reduced} />
      <div>№ {number(id)}</div>
      <div>{rarity ?? companion(id).rarity}</div>
    </div>
  )
}
function Bond({ f }: { f: Friend }) {
  const rank = level(f.minutes),
    goal = bonds[rank],
    base = bonds[rank - 1]
  const reward = companion(f.id)
    .rewards.filter((r) => r.level <= rank)
    .at(-1)
  return (
    <div className="bond">
      <div className="between">
        <b>Friendship · Lv. {rank}</b>
        {reward ? (
          <span className="badge">
            {reward.icon} {reward.title}
          </span>
        ) : (
          <span>{duration(f.minutes)} together</span>
        )}
      </div>
      <progress
        aria-label="Friendship progress"
        value={goal ? f.minutes - base : 1}
        max={goal ? goal - base : 1}
      />
      <small>
        {goal ? duration(goal - f.minutes) + ' until level ' + (rank + 1) : 'Highest friendship level'}
      </small>
    </div>
  )
}
function Profile({ data, id, now }: { data: Snapshot; id: string; now: number }) {
  const book = data.collection,
    d = companion(id),
    f = friend(book, id)!
  const [value, set] = useState(f.nickname)
  const chosen = book.equipped === id
  const queued = data.active && id !== data.garden.partner
  const disabled = busy(data.garden, now)
  return (
    <>
      <div className="friendTitle">
        <strong title={f.nickname || d.name}>{f.nickname || d.name}</strong>
        {f.nickname && <small>{d.name}</small>}
        <button
          className="heart"
          aria-label="Favourite"
          aria-pressed={f.favourite}
          onClick={() => send({ type: 'favourite', id })}
        >
          {f.favourite ? '♥' : '♡'}
        </button>
        <button className="equip" disabled={chosen || disabled} onClick={() => send({ type: 'equip', id })}>
          {chosen ? (queued ? 'Next session' : 'Equipped') : queued ? 'Equip next' : 'Equip'}
        </button>
      </div>
      <small>♥ marks a favourite. Equip chooses your next study partner.</small>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (nickname(value) !== null) send({ type: 'nickname', id, value })
        }}
      >
        <input
          aria-label="Nickname"
          maxLength={20}
          placeholder="Give a nickname"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
        <button disabled={nickname(value) === null || f.nickname === value.trim()}>Save</button>
      </form>
      <Bond f={f} />
      <dl className="stats">
        <div>
          <dt>Obtained</dt>
          <dd>
            {new Date(f.obtained).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </dd>
        </div>
        <div>
          <dt>Study time</dt>
          <dd>{duration(f.minutes)}</dd>
        </div>
        <div>
          <dt>Sessions</dt>
          <dd>{f.sessions}</dd>
        </div>
      </dl>
    </>
  )
}
function EggDetails({
  id,
  data,
  now,
  garden,
}: {
  id: string
  data: Snapshot
  now: number
  garden: () => void
}) {
  const { egg } = data.collection
  const d = companion(id)
  const current = egg?.species === id
  if (d.rarity === 'Starter') return null
  const choice = eggChoices(data.collection).find((x) => x.id === id)
  const rarity = choice?.rarity ?? d.rarity
  const target = incubation[rarity]
  return (
    <div className="unknown">
      <MiniEgg kind={rarity} pct={current ? percent(egg) : 0} reduced={data.settings.reduced} />
      <b>{d.name}</b>
      <p>
        {current
          ? percent(egg) === 100
            ? 'Your egg is ready! Open Garden to hatch it.'
            : duration(egg.target - egg.minutes) + ' of study left. Hatch your egg in Garden.'
          : rarity + ' egg · ' + duration(target) + ' of study'}
      </p>
      {current && <button onClick={garden}>Open Garden</button>}
      {!current &&
        (egg ? (
          <small>Hatch your {eggLabel(egg)} first.</small>
        ) : !choice ? (
          <small>In Garden, hatch Squirtle, Charmander or Bulbasaur first.</small>
        ) : data.active ? (
          <small>Choose your egg after your session.</small>
        ) : (
          <>
            <small>One egg at a time · No swaps until hatch</small>
            <EggChoice id={id} minutes={target} full disabled={busy(data.garden, now)} />
          </>
        ))}
    </div>
  )
}

export function Pokedex({ data, now, garden }: { data: Snapshot; now: number; garden: () => void }) {
  const book = data.collection
  const [id, select] = useState(book.equipped)
  const found = friend(book, id)
  return (
    <div className="dex">
      <div className="device">
        <i />
        Pokédex{' '}
        <span>
          {book.friends.length} / {companions.length} found
        </span>
      </div>
      <div className="entries" role="group" aria-label="Companions">
        {companions.map((d) => {
          const f = friend(book, d.id)
          return (
            <button
              key={d.id}
              title={f?.nickname || d.name}
              aria-pressed={d.id === id}
              onClick={() => select(d.id)}
              className={f ? 'owned' : book.egg?.species === d.id ? 'warming' : 'locked'}
              aria-label={
                (f?.nickname || d.name) +
                (f ? '' : book.egg?.species === d.id ? ', incubating' : ', unhatched')
              }
            >
              <Portrait id={d.id} locked={!f && id !== d.id} />
              {f?.favourite && (
                <span className="marker" aria-label="Favourite">
                  ♥
                </span>
              )}
              {book.egg?.species === d.id && (
                <span className="marker">
                  <MiniEgg kind={book.egg.rarity} />
                </span>
              )}
              <b>{f?.nickname || d.name}</b>
            </button>
          )
        })}
      </div>
      <Field settings={data.settings} id={id} rarity={eggChoices(book).find((d) => d.id === id)?.rarity} />
      {found ? (
        <Profile key={id} id={id} data={data} now={now} />
      ) : (
        <EggDetails garden={garden} id={id} data={data} now={now} />
      )}
    </div>
  )
}

export function DiscoveryView({
  discovery: d,
  practice: demo,
  settings,
}: {
  settings: Settings
  discovery: Discovery
  practice: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [skip, finish] = useState(!d.started || Date.now() - d.started >= hatchDuration)
  const [name, set] = useState('')
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const bg = document.createElement('canvas')
    bg.width = 198
    bg.height = 180
    backdrop(bg.getContext('2d')!, true, settings)
    const start = Date.now()
    function draw() {
      const t = skip ? hatchDuration + Date.now() - start : Date.now() - d.started
      ctx.drawImage(bg, 0, 0)
      hatch(ctx, d.rarity, d.result, t)
      if (!skip && t >= hatchDuration) finish(true)
    }
    return whileVisible(() => {
      draw()
      return skip ? (settings.reduced ? undefined : 105) : 35
    })
  }, [d, skip, settings])
  const welcome = (equip: boolean) =>
    send({ type: 'welcome', egg: d.egg, value: name, equip, practice: demo })
  return (
    <section className="discovery">
      <div className="device">
        <i />
        {skip ? 'New discovery' : 'A little rustle…'}
        <span>{demo ? 'Practice' : d.rarity + ' egg'}</span>
      </div>
      <canvas ref={ref} width={198} height={180} aria-label="Egg hatching in the garden" />
      {skip ? (
        <div className="dialogue">
          <strong role="status">{companion(d.result).name} hatched!</strong>
          <p>
            {demo
              ? 'Practice only · Your collection is unchanged.'
              : 'A new friend has joined your Pokédex.'}
          </p>
          <input
            placeholder="Nickname (optional)"
            aria-label="Nickname"
            maxLength={20}
            value={name}
            onChange={(e) => set(e.target.value)}
          />
          <div>
            <button disabled={nickname(name) === null} onClick={() => welcome(false)}>
              Keep current
            </button>
            <button className="equip" disabled={nickname(name) === null} onClick={() => welcome(true)}>
              Equip now
            </button>
          </div>
        </div>
      ) : (
        <button className="skip" onClick={() => finish(true)}>
          Skip animation ›
        </button>
      )}
    </section>
  )
}

function EggPreview({ kind, pct, id }: { kind: Rarity; pct: number; id: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const draw = () => {
      ctx.clearRect(0, 0, 44, 36)
      nest(ctx, false, 22, 28)
      drawEgg(ctx, 22, 28, kind, pct, Date.now())
      nest(ctx, true, 22, 28)
    }
    return whileVisible(() => {
      draw()
      return 60
    })
  }, [kind, pct])
  const caption = [
    'Fresh egg',
    'First crack',
    'More cracks',
    'Starting to stir',
    'Almost there',
    'Ready to hatch',
  ][stages.filter((s) => pct >= s).length - 1]
  return (
    <div className="eggSample">
      <canvas ref={ref} width={44} height={36} aria-hidden />
      <div>
        <b>{caption}</b>
        <small>{companion(id).name} will hatch.</small>
      </div>
    </div>
  )
}
export function CollectionDemo({
  data,
  running,
  remaining,
}: {
  data: Snapshot
  running: boolean
  remaining: number
}) {
  const book = data.collection,
    e = book.egg!,
    id = book.equipped,
    p = Math.round((e.minutes * 100) / e.target)
  const f = friend(book, id)!
  return (
    <section className="practice">
      <div className="demoHead">
        Collection demo <button onClick={() => practice('reset')}>Reset</button>
      </div>
      <Field settings={data.settings} id={id} />
      <div className="practiceRow">
        <select
          aria-label="Practice companion"
          value={id}
          onChange={(e) => send({ type: 'equip', id: e.target.value, practice: true })}
        >
          {companions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <button className="equip" onClick={() => practice('lap')}>
          {running ? 'Stop · ' + remaining + 's' : 'Desktop lap'}
        </button>
      </div>
      <Bond f={f} />
      <div className="practiceRow">
        {bonds.map((m, i) => (
          <button key={m} aria-pressed={level(f.minutes) === i + 1} onClick={() => practice('level', i)}>
            Lv. {i + 1}
          </button>
        ))}
      </div>
      <div className="eggLab">
        <div className="between">
          <b>{e.rarity} egg</b>
          <span>{e.target} min · Practice only</span>
        </div>
        <div className="practiceRow shells">
          {rarities.map((kind, i) => (
            <button
              key={kind}
              aria-label={kind}
              title={kind + ' · ' + incubation[kind] + ' min'}
              aria-pressed={kind === e.rarity}
              onClick={() => practice('egg', i)}
            >
              <MiniEgg kind={kind} pct={kind === e.rarity ? p : 0} />
            </button>
          ))}
        </div>
        <EggPreview kind={e.rarity} pct={p} id={e.species} />
        <label>
          Incubation{' '}
          <input
            type="range"
            min={0}
            max={100}
            value={p}
            onChange={(e) => practice('percent', +e.target.value)}
          />
          <output>{p}%</output>
        </label>
        <div className="practiceRow">
          {stages.map((n) => (
            <button key={n} aria-pressed={p === n} onClick={() => practice('percent', n)}>
              {n}%
            </button>
          ))}
        </div>
        <button
          className="equip"
          disabled={running}
          onClick={() => {
            practice('percent', 100)
            send({ type: 'hatch', egg: e.id, practice: true })
          }}
        >
          Preview hatch · {companion(e.species).name}
        </button>
      </div>
    </section>
  )
}
