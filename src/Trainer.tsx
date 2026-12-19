import { useEffect, useRef, useState } from 'react'
import {
  badges,
  metals,
  categories,
  avatars,
  backgrounds,
  borders,
  effects,
  pins,
  meter,
  rank,
  balance,
  type TrainerState,
  type TrainerCommand,
  type Badge,
  type Outfit,
  type DemoAction,
} from './progression'
import { avatar } from './trainers'
import { drawCard, emblem } from './trainerArt'
import { paint, companion } from './companions'
import { formatDay, monday, shift } from './planner'
import type { Snapshot } from './session'
import { whileVisible } from './visible'
import './trainer.css'

function useStillPose(preference: boolean) {
  const [media] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)'))
  const [still, setStill] = useState(media.matches)
  useEffect(() => {
    const refresh = () => setStill(media.matches)
    media.addEventListener('change', refresh)
    return () => media.removeEventListener('change', refresh)
  }, [media])
  return preference || still
}

function stamp(demo: boolean, edit: TrainerCommand['edit']) {
  window.companion.send({ type: 'trainer', demo, edit })
}
function Icon({
  b,
  locked = false,
  face,
  icon = 9,
}: {
  b?: Badge
  locked?: boolean
  face?: number
  icon?: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const n = face === undefined ? 20 : 96
  useEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.clearRect(0, 0, n, n)
    if (face !== undefined) avatar(c, face)
    else emblem(c, b?.symbol ?? icon, b?.tier ?? 2, locked, b ? badges.indexOf(b) : 0)
  }, [face, icon, locked, b, n])
  return <canvas aria-hidden ref={ref} width={n} height={face === undefined ? n : 128} className="trIcon" />
}
function Bar({ value }: { value: number }) {
  return (
    <div className="trBar">
      <i style={{ width: 100 * Math.min(1, value) + '%' }} />
    </div>
  )
}
export function QuestSummary({ t }: { t: TrainerState }) {
  const quests = t.quests.filter((q) => q.period === 'daily')
  return (
    <details className="questMini">
      <summary>
        {t.rest ? 'Rest day · optional quests' : 'Daily quests'} · {quests.filter((q) => q.complete).length}{' '}
        / 3
      </summary>
      {quests.map((q) => (
        <div key={q.id}>
          {q.label} · {q.complete ? 'Done' : q.count + ' / ' + q.target}
        </div>
      ))}
      <button onClick={() => stamp(false, { op: 'open' })}>Open Trainer</button>
    </details>
  )
}
type Props = { t: TrainerState; demo: boolean }
function Tasks({ t, demo, weekly = false }: { weekly?: boolean } & Props) {
  const list = t.quests.filter((q) => q.period === (weekly ? 'weekly' : 'daily'))
  return (
    <div className="trPaper">
      <div className="trHeading">
        <Icon icon={weekly ? 9 : 2} />
        <div>
          <h3>{weekly ? 'Weekly challenges' : 'Daily quests'}</h3>
          <small>
            {weekly
              ? formatDay(monday(t.date)) + ' – ' + formatDay(shift(monday(t.date), 6))
              : formatDay(t.date)}
          </small>
        </div>
        <b>{list.filter((q) => q.complete).length} / 3</b>
      </div>
      {list.map((q) => (
        <div className={'trQuest' + (q.complete ? ' earned' : '')} key={q.id}>
          <small>{['Easy', 'Medium', 'Challenge'][q.difficulty]}</small>
          <strong>{q.label}</strong>
          <div className="trLine">
            <Bar value={q.count / q.target} />
            <b>{q.complete ? 'Done' : q.count + ' / ' + q.target}</b>
          </div>
          <div className="trLine">
            <span>
              +{balance[q.period].xp} XP · {balance[q.period].berries} {weekly ? 'berries' : 'berry'}
              {q.gift ? ' · ' + q.gift : ''}
            </span>
            {!weekly && !t.replaced && !q.complete && (
              <button
                aria-label={'Replace ' + q.label + ' · uses today’s only free replacement'}
                onClick={() => stamp(demo, { op: 'replace', date: q.date, id: q.id })}
              >
                Replace · 1 free today
              </button>
            )}
          </div>
        </div>
      ))}
      <p>
        {weekly
          ? 'A fresh set arrives on Monday. Rewards go straight to your collection.'
          : t.rest
            ? 'Rest day. These are optional and your streak is safe.'
            : t.replaced
              ? 'You used today’s free replacement.'
              : 'One free replacement today. Keep the progress you have earned.'}
      </p>
    </div>
  )
}
function Cabinet({ t, demo }: Props) {
  const [category, choose] = useState('All categories'),
    [status, filter] = useState('All')
  const pinned = t.look.showcase
  const ratio = (b: Badge) => t.metrics[b.metric] / b.target
  const visible = badges.filter((b) => category === 'All categories' || b.category === category)
  const list = visible
    .filter((b) => status === 'All' || (status === 'Unlocked') === !!t.unlocked[b.id])
    .sort((a, b) => Number(!!t.unlocked[b.id]) - Number(!!t.unlocked[a.id]) || ratio(b) - ratio(a))
  const tile = (b: Badge) => {
    const date = t.unlocked[b.id],
      on = pinned.includes(b.id)
    return (
      <div key={b.id} className={'trMedal' + (date ? ' earned' : '')}>
        <Icon b={b} locked={!date} />
        <div>
          <small>
            {metals[b.tier]} · {b.category}
          </small>
          <strong>{b.name}</strong>
          <p>{b.description}</p>
          {date ? (
            <div className="trLine">
              <span>
                {date === 'Earlier study'
                  ? date
                  : formatDay(date, { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <button
                aria-pressed={on}
                disabled={!on && pinned.length === 3}
                onClick={() =>
                  stamp(demo, {
                    op: 'look',
                    value: {
                      ...t.look,
                      showcase: on ? pinned.filter((id) => id !== b.id) : [...pinned, b.id],
                    },
                  })
                }
              >
                {on ? 'Unpin' : 'Pin'}
              </button>
            </div>
          ) : (
            <>
              <Bar value={ratio(b)} />
              <small>
                {t.metrics[b.metric]} / {b.target} · +{b.xp} XP
              </small>
            </>
          )}
        </div>
      </div>
    )
  }
  return (
    <>
      <div className="trFilters">
        <h3>
          {Object.keys(t.unlocked).length} / {badges.length} badges
        </h3>
        <select aria-label="Badge category" value={category} onChange={(e) => choose(e.target.value)}>
          {['All categories', ...categories].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Badge status" value={status} onChange={(e) => filter(e.target.value)}>
          {['All', 'Unlocked', 'Locked'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span>Showcase · {pinned.length}/3</span>
      </div>
      <h3>Trophy cabinet</h3>
      <div className="trGrid">{list.map(tile)}</div>
      {!list.length && <p>No badges match these filters yet.</p>}
    </>
  )
}
function Style({ t, demo }: Props) {
  const [name, edit] = useState(t.profile.name)
  const update = (patch: Partial<Outfit>) => stamp(demo, { op: 'look', value: { ...t.look, ...patch } })
  const prefs = (patch: Partial<TrainerState['profile']>) =>
    stamp(demo, { op: 'profile', value: { ...t.profile, ...patch } })
  return (
    <div className="trPaper trStyle">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          prefs({ name })
        }}
      >
        <label>
          Trainer name
          <input value={name} onChange={(e) => edit(e.target.value)} maxLength={20} />
        </label>
        <button disabled={!name.trim() || name.trim() === t.profile.name}>Save</button>
      </form>
      <div className="trFaces">
        {avatars.map((a, i) => (
          <button
            key={a}
            title={a}
            aria-label={a}
            aria-pressed={t.look.avatar === a}
            onClick={() => update({ avatar: a })}
          >
            <Icon face={i} />
            <span>{a}</span>
          </button>
        ))}
      </div>
      {(
        [
          ['background', 'Scenery', backgrounds],
          ['border', 'Frame', borders],
          ['pin', 'Card pin', pins],
          ['effect', 'Garden', effects],
        ] as const
      ).map(([field, label, choices]) => (
        <label key={field}>
          {label}
          <select value={t.look[field]} onChange={(e) => update({ [field]: e.target.value })}>
            {choices.map((a) => (
              <option value={a} disabled={!t.owned.includes(a)} key={a}>
                {a}
                {t.owned.includes(a) ? '' : ' · locked'}
              </option>
            ))}
          </select>
        </label>
      ))}
      <p>Weekly challenges unlock new styles.</p>
      <label>
        <input
          type="checkbox"
          checked={t.profile.widget}
          onChange={() => prefs({ widget: !t.profile.widget })}
        />
        Journal quest summary
      </label>
      <label>
        <input
          type="checkbox"
          checked={t.profile.notify}
          onChange={() => prefs({ notify: !t.profile.notify })}
        />
        Quest notifications
      </label>
    </div>
  )
}
function Card({
  t,
  demo,
  style,
  show,
  reduced,
}: { reduced: boolean; style: boolean; show: (tab: Page) => void } & Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [hide, privateView] = useState(false),
    [result, report] = useState('')
  const { level, next } = meter(t.xp)
  useEffect(() => {
    let ok = true
    const render = () => {
      if (ok && canvas.current)
        drawCard(
          canvas.current.getContext('2d')!,
          t,
          hide,
          reduced ? 0 : Math.floor(performance.now() / 100) * 100,
        )
    }
    const stop = whileVisible(() => {
      render()
      return reduced ? undefined : 100
    })
    void document.fonts.load('36px "Jersey 10"').then(render)
    return () => {
      ok = false
      stop()
    }
  }, [t, hide, reduced])
  async function save() {
    await document.fonts.ready
    const output = document.createElement('canvas')
    output.width = 960
    output.height = 600
    const c = output.getContext('2d')
    if (!c) return
    drawCard(c, t, hide)
    report(await window.companion.exportCard(c.getImageData(0, 0, 960, 600).data))
  }
  return (
    <div className="trColumns">
      <div>
        <canvas
          className="trCard"
          role="img"
          aria-label={
            'Trainer Card · Level ' +
            level +
            ' · ' +
            t.xp +
            ' XP · ' +
            t.look.avatar +
            ' · ' +
            companion(t.equipped).name +
            ' · ' +
            (t.look.showcase.map((id) => badges.find((b) => b.id === id)?.name).join(', ') ||
              'No badges pinned')
          }
          width="960"
          height="600"
          ref={canvas}
        />
        <div className="trLine trExport">
          <label>
            <input
              type="checkbox"
              checked={hide}
              onChange={() => {
                privateView(!hide)
                report('')
              }}
            />
            Hide name and study stats
          </label>
          <button onClick={save}>Export PNG</button>
        </div>
        <small role="status">{result}</small>
      </div>
      {style ? (
        <Style t={t} demo={demo} key={t.profile.name} />
      ) : (
        <div className="trPaper trProfile">
          <div className="trHeading">
            <Icon icon={5} />
            <div>
              <h3>Level {level}</h3>
              <small>{next ? next - t.xp + ' XP to level ' + (level + 1) : 'Maximum level'}</small>
            </div>
          </div>
          <Bar value={meter(t.xp).fraction} />
          <p>Favourite · {companion(t.favourite).name}</p>
          <p>Each minute of study time earns 1 XP. Short sessions add up, even when you stop early.</p>
          <button onClick={() => show('Quests')}>
            Quests · {t.quests.filter((q) => q.complete).length} / 6
          </button>
          <button onClick={() => show('Trophies')}>Fill badge slots</button>
          <button onClick={() => show('Style')}>Edit Trainer Card</button>
          <p>
            {t.rest
              ? 'Rest day · Your streak is safe.'
              : 'Five minutes counts as a study day. Rest days protect your streak.'}
          </p>
        </div>
      )}
    </div>
  )
}
const pages = ['Trainer Card', 'Quests', 'Trophies', 'Style'] as const
type Page = (typeof pages)[number]
function Lab({ t }: { t: TrainerState }) {
  const simulate = (action: DemoAction['action'], date?: string) =>
    stamp(true, { op: 'simulate', action, date })
  return (
    <div className="trLab">
      <label>
        Demo date <input type="date" value={t.date} onChange={(e) => simulate('date', e.target.value)} />
      </label>
      {(
        [
          ['new', 'New'],
          ['seasoned', 'Long term'],
          ['complete', 'All badges'],
          ['gain', '+5 XP'],
          ['level', 'Level up'],
          ['many', '+4 levels'],
          ['quest', 'Finish quests'],
          ['badge', 'Unlock badge'],
        ] as const
      ).map(([a, label]) => (
        <button key={a} onClick={() => simulate(a)}>
          {label}
        </button>
      ))}
    </div>
  )
}
export function Trainer({ data }: { data: Snapshot }) {
  const still = useStillPose(data.settings.reduced)
  const [tab, show] = useState<Page>('Trainer Card')
  const root = useRef<HTMLDivElement>(null)
  const demo = !!data.session.mode,
    t = data.trainer!
  useEffect(() => {
    root.current?.scrollTo(0, 0)
  }, [tab])
  useEffect(() => {
    const back = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stamp(demo, { op: 'close' })
    }
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [demo])
  return (
    <div className="trainer" ref={root}>
      <div className="trNav">
        <h2>{demo ? 'Progression demo' : 'Trainer'}</h2>
        <nav>
          {pages.map((page) => (
            <button key={page} aria-pressed={tab === page} onClick={() => show(page)}>
              {page}
            </button>
          ))}
        </nav>
        {!demo && (
          <button onClick={() => stamp(demo, { op: 'close' })}>
            {data.library.tab === 'routines' ? '← Routines' : '← Timer'}
          </button>
        )}
      </div>
      {demo && <Lab t={t} />}
      {tab === 'Trophies' ? (
        <Cabinet t={t} demo={demo} />
      ) : tab === 'Quests' ? (
        <div className="trColumns missions">
          <Tasks t={t} demo={demo} />
          <Tasks t={t} demo={demo} weekly />
        </div>
      ) : (
        <Card reduced={still} style={tab === 'Style'} show={show} t={t} demo={demo} />
      )}
    </div>
  )
}
export function Reward({ data }: { data: Snapshot }) {
  const t = data.trainer!,
    n = t.notice!,
    level = rank(n.xp),
    up = level > rank(n.before)
  const reduced = useStillPose(data.settings.reduced),
    actor = useRef<HTMLCanvasElement>(null),
    ref = useRef<HTMLCanvasElement>(null)
  const demo = !!data.session.mode
  const dismiss = () => stamp(demo, { op: 'seen', id: n.id })
  const [expanded, expand] = useState(false)
  const badge = badges.find((b) => n.rewards.some((r) => r.badge === b.id))
  useEffect(() => {
    let elapsed = 0
    return whileVisible(() => {
      if (up && ref.current)
        paint(ref.current.getContext('2d')!, t.equipped, 'Celebrating', reduced ? 320 : elapsed)
      if (up && actor.current) {
        const c = actor.current.getContext('2d')!
        c.clearRect(0, 0, 96, 128)
        avatar(c, avatars.indexOf(t.look.avatar), reduced ? 0 : elapsed, !reduced && elapsed < 4000)
      }
      elapsed += 80
      return reduced || !up || elapsed > 8000 ? undefined : 80
    })
  }, [expanded, n.id, up, reduced, t.equipped, t.look.avatar])
  return (
    <aside
      className={
        'trReward' + (reduced ? ' still' : '') + (up ? ' rankUp' : '') + (expanded ? ' expanded' : '')
      }
      role="status"
    >
      <div className="trBurst">
        {up && <canvas width={96} height={128} ref={actor} />}
        {up && <canvas width={48} height={48} ref={ref} />}
        <Icon b={badge} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} />
        ))}
      </div>
      <div className="rewardInfo">
        <h3>{up ? 'Level ' + level + '!' : 'Rewards saved'}</h3>
        <strong>{n.xp} XP total · includes earlier awards</strong>
        <Bar value={meter(n.xp).fraction} />
        <div className="rewardActions">
          {n.rewards.length > 1 && (
            <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
              {expanded ? 'Show less' : 'All ' + n.rewards.length + ' rewards'}
            </button>
          )}
          <button onClick={dismiss}>Dismiss</button>
        </div>
      </div>
      {n.rewards.length > 0 && (
        <div className="rewardList" tabIndex={0} aria-label="Rewards already credited">
          {n.rewards.slice(expanded ? 0 : -1).map((r, i) => (
            <div key={i}>
              {r.badge ? 'Badge' : 'Quest bonus'} · {r.title} · {r.xp} XP
              {r.berry ? ' · ' + r.berry + (r.berry === 1 ? ' berry' : ' berries') : ''}
              {r.gift ? ' · ' + r.gift : ''}
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}
