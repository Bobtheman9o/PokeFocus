import { useEffect, useRef, useState } from 'react'
import { level, species } from './collection'
import { day, formatDay } from './planner'
import { growth, stage } from './rewards'
import { meadow } from './meadow'
import { snorlax } from './snorlax'
import { hero } from './harvestArt'
import { Portrait } from './Pokedex'
import {
  brief,
  exact as precise,
  minute,
  timeText,
  pageSize,
  type Report,
  type Entry,
  type Query,
} from './statistics'
import { delta, Facts, longDate, stamp, type PageProps } from './StatCharts'
import { Glyph } from './JournalArt'

const exact = (ms: number) => (ms > 0 && ms < 1000 ? '<1s' : precise(Math.round(ms / 1000) * 1000))
const companionName = (id: string) => species.find((s) => s.id === id)?.name ?? 'Unknown'
const fullTime = (e: Entry) => e.spans.reduce((a, b) => a + b.ms, 0)
function SessionLine({
  e,
  ms,
  q,
  r,
  refresh,
}: {
  e: Entry
  ms: number
  q: Query
  r: Report
  refresh: () => void
}) {
  const [expanded, toggle] = useState(false),
    [note, set] = useState(e.note),
    [feedback, show] = useState('')
  const sub = r.catalog.find((x) => x.id === e.subject),
    total = fullTime(e)
  const actual = (kind: string) => e.spans.filter((s) => s.kind === kind).reduce((a, b) => a + b.ms, 0)
  const rest = e.phases.filter((x) => x.kind === 'Break').reduce((n, x) => n + x.elapsed, 0)
  return (
    <article className="sessionItem">
      <button className="sessionHead" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
        <span>
          <b>
            {timeText(e.start)} – {e.endDay ? timeText(e.end) : '…'}
          </b>
          <small>{e.endDay && e.endDay !== e.date ? longDate(e.endDay) : e.plan}</small>
        </span>
        <span>
          <b>{e.title || e.name || 'Uncategorised'}</b>
          <small>
            {[
              e.title ? e.name : '',
              e.endDay && e.endDay !== e.date ? e.plan : '',
              companionName(e.partner),
            ]
              .filter(Boolean)
              .join(' · ')}
          </small>
        </span>
        <span>
          <b>{e.legacy ? 'Legacy' : brief(ms) + ' studied'}</b>
          <small>{brief(e.elapsed)} timer</small>
        </span>
        <span>
          <b className={'outcome ' + e.status}>
            {e.status}
            {e.legacy ? ' · Legacy' : e.partial ? ' · Partial' : ''}
          </b>
          <small>
            {e.berries ?? (e.legacy ? '—' : 0)} {e.berries === 1 ? 'berry' : 'berries'}{' '}
            {e.result && e.result !== 'Dismissed' ? ' · ' + e.result : ''}
          </small>
        </span>
        <i>{expanded ? '−' : '+'}</i>
      </button>
      {expanded && (
        <div className="sessionInside">
          <div className="statLine">
            <Glyph icon={sub?.icon} colour={sub?.colour} />
            <b>
              {e.name || 'Uncategorised'} · {e.plan}
            </b>
            <span>{companionName(e.partner)}</span>
          </div>
          <p>
            {longDate(e.date)} {timeText(e.start)} →{' '}
            {e.endDay ? longDate(e.endDay) + ' ' + timeText(e.end) : 'Still active'} · {exact(e.elapsed)} on
            timer · {exact(e.phases.reduce((a, p) => a + p.planned, 0))} planned
          </p>
          {e.legacy || e.partial ? (
            <p>
              Older record ·{' '}
              {e.legacy ? 'No detailed intervals were saved.' : 'Only the tracked portion counts.'}{' '}
              Available phase records are shown below.
            </p>
          ) : null}
          {!e.legacy && (
            <p>
              <b>{exact(total)} studied</b> {ms !== total && ' · ' + exact(ms) + ' in range'} · {e.attempt}{' '}
              {e.attempt === 1 ? 'restart' : 'restarts'}
            </p>
          )}
          {e.phases.map((p, i) => (
            <div className="taskSummary" key={i}>
              <b>
                {p.name}
                {p.kind !== p.name ? ' · ' + p.kind : ''}
              </b>
              <span>
                {p.status === 'Unrecorded'
                  ? e.legacy
                    ? 'No phase record'
                    : !e.endDay
                      ? 'Pending'
                      : 'Phase not reached'
                  : exact(p.elapsed) + ' / ' + exact(p.planned) + ' · ' + p.status}
              </span>
            </div>
          ))}
          {!e.legacy && (
            <p>
              {['Preparation', 'Focus', 'Review'].map((k) => k + ' ' + exact(actual(k))).join(' · ')} ·
              Break {exact(rest)} on record
            </p>
          )}
          {e.attempt > 0 && (
            <div>
              {Array.from(new Set(e.spans.map((s) => s.attempt))).map((i) => (
                <small key={i}>
                  Attempt {i + 1} ·{' '}
                  {exact(e.spans.filter((s) => s.attempt === i).reduce((sum, s) => sum + s.ms, 0))}　
                </small>
              ))}
            </div>
          )}
          <p>
            {e.berries === null
              ? e.status === 'Completed'
                ? 'No study berries recorded'
                : 'No study harvest'
              : e.berries +
                (e.berries === 1 ? ' study berry · ' : ' study berries · ') +
                e.eligible +
                ' reward-eligible minutes'}
            {e.result && ' · ' + e.result}
          </p>
          {e.editable && (
            <form
              onSubmit={async (ev) => {
                ev.preventDefault()
                const msg = await window.companion.statistics({ op: 'note', query: q, id: e.id, note })
                if (typeof msg === 'string') show(msg)
                if (msg === 'Saved') refresh()
              }}
            >
              <label>
                Reflection note
                <textarea
                  rows={2}
                  value={note}
                  maxLength={600}
                  onChange={(ev) => {
                    set(ev.target.value)
                    show('')
                  }}
                />
              </label>
              <button className="jGo">Save note</button> <small role="status">{feedback}</small>
            </form>
          )}
        </div>
      )}
    </article>
  )
}
export function History({ q, r, change, refresh }: PageProps & { refresh: () => void }) {
  const [term, type] = useState(q.search)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (term !== q.search) change({ search: term, page: 0 })
    }, 220)
    return () => clearTimeout(timer)
  }, [term])
  const pages = Math.max(1, Math.ceil(r.matches / pageSize))
  return (
    <>
      <div className="statLine historyTop">
        <h3>Session history</h3>
        <span>
          {r.matches} {r.matches === 1 ? 'session' : 'sessions'}
        </span>
        <input
          aria-label="Search history"
          value={term}
          maxLength={180}
          placeholder="Search tasks, subjects or routines"
          onChange={(ev) => type(ev.target.value)}
        />
      </div>
      <div className="statPaper sessionList">
        {!r.history.length && (
          <p className="sEmpty">No matching sessions. Try a different name, date or filter.</p>
        )}
        {r.history.map(({ entry: e, ms }, i) => (
          <div key={e.id}>
            {e.date !== r.history[i - 1]?.entry.date && (
              <h4>
                {formatDay(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </h4>
            )}
            <SessionLine e={e} ms={ms} q={q} r={r} refresh={refresh} />
          </div>
        ))}
      </div>
      <div className="statLine">
        <button disabled={!q.page} onClick={() => change({ page: q.page - 1 })}>
          ‹ Newer
        </button>
        <span>
          Page {q.page + 1} of {pages}
        </span>
        <button disabled={q.page + 1 >= pages} onClick={() => change({ page: q.page + 1 })}>
          Older ›
        </button>
      </div>
      <small>
        Grouped by start date. Study time shows the part inside this range. Timer elapsed is the saved
        position after any restarts. Earlier sessions use the local time zone if no offset was saved.
      </small>
    </>
  )
}

function landscape(id: string, eaten: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 198
  canvas.height = 76
  const ctx = canvas.getContext('2d')!
  meadow(ctx)
  snorlax(ctx, 0, 500, eaten, null, false)
  hero(ctx, 137, 19, 'Idle', 580, false, id)
  return canvas
}
function GardenStrip({ r }: { r: Report }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    ref.current!.getContext('2d')!.drawImage(landscape(r.equipped, r.eaten), 0, 0)
  }, [r])
  return <canvas className="statStrip" width={198} height={76} ref={ref} />
}

export function Companions({ q, r, change, reduced }: PageProps & { reduced: boolean }) {
  const [rank, by] = useState('Study time'),
    key = rank === 'Study time' ? 'ms' : 'completed'
  const list = r.partners.filter((g) => g.id !== '_').sort((a, b) => b[key] - a[key])
  const top = list.filter((g) => g[key] > 0).slice(0, 3)
  const size = stage(r.eaten),
    goal = growth[size + 1]
  return (
    <>
      <div className="statLine">
        <h3>Study companions</h3>
        <div className="statToggle">
          {['Study time', 'Completed sessions'].map((x) => (
            <button key={x} aria-pressed={x === rank} onClick={() => by(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      {top.length ? (
        <div className="podium">
          {[1, 0, 2].map((n) => {
            const g = top[n]
            return (
              g && (
                <button
                  className={'place podium' + n}
                  key={g.id}
                  onClick={() => change({ view: 'History', partner: g.id })}
                >
                  <Portrait id={g.id} animate={!reduced} />
                  <span>
                    <b>
                      {n + 1} · {g.name}
                    </b>
                    {key === 'ms' ? brief(g.ms) : g.completed + ' completed'}
                  </span>
                </button>
              )
            )
          })}
        </div>
      ) : (
        <p className="sEmpty">Your podium will fill up as you study together.</p>
      )}
      <div className="statPaper roster">
        <div className="statLine">
          <b>Most sessions · {r.favourite}</b>
          <small>Friendship and acquisition are lifetime records</small>
        </div>
        {list.map((g) => {
          const f = r.friends.find((x) => x.id === g.id)
          return (
            <button
              className="statFriend"
              key={g.id}
              onClick={() => change({ view: 'History', partner: g.id })}
            >
              <Portrait id={g.id} locked={!f} />
              <span>
                <b>{g.name}</b>
                <small>{f ? 'Since ' + longDate(day(f.obtained)) : 'Undiscovered'}</small>
              </span>
              <span>
                <b>{brief(g.ms)} studied</b>
                <small>{g.completed} completed</small>
              </span>
              <span>
                {f ? 'Friendship Lv. ' + level(f.minutes) : '—'}
                <small>{f ? brief(f.minutes * minute) + ' eligible' : ' '}</small>
              </span>
            </button>
          )
        })}
      </div>
      <div className="statPaper growthStrip">
        <GardenStrip r={r} />
        <div>
          <h3>Snorlax · Size {size + 1}</h3>
          <p>{goal ? goal - r.eaten + ' more berries until size ' + (size + 2) : 'Fully grown'}</p>
          <progress value={r.eaten} max={goal ?? Math.max(r.eaten, 1)} />
        </div>
      </div>
      <Facts
        list={[
          ['Eggs hatched', r.hatches],
          ['Lifetime berries', r.earned],
          ['Study harvests', r.earned - r.bonus],
          ['Quest bonuses', r.bonus],
          ['Eaten', r.eaten],
          ['In basket', r.inventory],
        ]}
      />
      <div className="statPaper">
        <h3>Growth journal</h3>
        {growth.slice(1, size + 1).map((v, i) => {
          const record = r.growth.find((g) => g.stage === i + 1)
          return (
            <div key={v} className="taskSummary">
              <b>
                Size {i + 2} · {v} berries
              </b>
              <span>{record ? longDate(record.date) : 'Date not recorded'}</span>
            </div>
          )
        })}
        {!size && <p>New growth milestones will appear here.</p>}
        <small>
          Friendship counts reward-eligible minutes. Study time also includes interrupted attempts. Garden
          totals are lifetime figures.
        </small>
      </div>
    </>
  )
}

const highlights = (r: Report) =>
  [
    ['Top subject', r.top],
    ['Least time · active', r.least],
    ['Tasks completed', String(r.summary.tasks)],
    ['Daily goals reached', r.summary.known ? r.summary.hit + ' of ' + r.summary.known : 'Unknown'],
    ['Most sessions with', r.favourite],
    ['Study harvests', String(r.summary.berries)],
    [
      'Best study day',
      r.bestDay ? formatDay(r.bestDay, { weekday: 'long', day: 'numeric', month: 'short' }) : '—',
    ],
    ['Active days', String(r.summary.active)],
  ] as [string, string][]
export function paintWeek(canvas: HTMLCanvasElement, r: Report, practice: boolean, filtered: boolean) {
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const text = (x: number, y: number, s: string, size: number, max: number, px = false, c = '#493128') => {
    ctx.fillStyle = c
    ctx.font = px ? size + 'px "Jersey 10"' : '800 ' + size + 'px Nunito'
    let t = s
    while (t && ctx.measureText(t + (t.length < s.length ? '…' : '')).width > max) t = t.slice(0, -1)
    ctx.fillText(t + (t.length < s.length ? '…' : ''), x, y)
  }
  box(0, 0, 960, 680, '#553829')
  box(5, 5, 950, 670, '#f2cd88')
  box(10, 10, 940, 660, '#fff6df')
  box(21, 21, 918, 194, '#694631')
  box(24, 24, 912, 188, '#ffecb4')
  ctx.drawImage(landscape(r.equipped, r.eaten), 446, 24, 490, 188)
  text(46, 66, 'Weekly study report', 43, 385, true)
  text(46, 94, stamp(r.range), 18, 370)
  text(45, 154, brief(r.summary.ms), 65, 388, true, '#366249')
  text(46, 188, delta(r.summary.ms, r.prior.ms, true) + ' vs prior week', 17, 388)
  highlights(r).forEach(([k, v], i) => {
    const x = 27 + (i % 4) * 230,
      y = 236 + Math.floor(i / 4) * 89
    box(x, y, 214, 3, '#e1ba7d')
    text(x + 3, y + 29, k, 16, 209, false, '#80593e')
    text(x + 3, y + 63, v, 32, 211, true)
  })
  box(26, 422, 908, 186, '#e6efc8')
  box(26, 422, 6, 186, '#68854b')
  text(50, 464, 'Field notes', 37, 850, true, '#425732')
  const observations = r.observations.length
    ? r.observations
    : ['More tracked sessions will help reveal a pattern.']
  observations.forEach((s, i) => text(51, 500 + i * 38, s, 18, 856))
  text(
    32,
    649,
    'PokéFocus  ·  ' +
      (practice ? 'Fictional practice data' : 'Study journal') +
      (filtered ? '  ·  Filtered' : '') +
      '  ·  ' +
      companionName(r.equipped),
    17,
    890,
    false,
    '#765639',
  )
}
export function Weekly({ q, r, change, filtered }: PageProps & { filtered: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    void document.fonts.ready.then(() => {
      if (ref.current) paintWeek(ref.current, r, q.source !== 'Real', filtered)
    })
  }, [r, q.source, filtered])
  return (
    <>
      <div className="statLine">
        <button onClick={() => change({ view: 'Overview' })}>‹ Overview</button>
        <div className="statToggle">
          <button disabled={r.range.from <= r.earliest} onClick={() => change({ week: q.week - 1 })}>
            ‹ Earlier
          </button>
          <button onClick={() => change({ week: 0 })}>This week</button>
          <button disabled={!q.week} onClick={() => change({ week: q.week + 1 })}>
            Later ›
          </button>
        </div>
      </div>
      <canvas className="weekReport" width={960} height={680} ref={ref} aria-hidden="true" />
      <div className="reportText">
        <h3>Weekly study report · {stamp(r.range)}</h3>
        <GardenStrip r={r} />
        <p>
          {exact(r.summary.ms)} · {delta(r.summary.ms, r.prior.ms, true)} vs prior week
        </p>
        <Facts list={highlights(r)} />
        {r.observations.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </div>
      <small>
        Compared with {stamp(r.previous)} through the same local time. Goals count only where targets were
        recorded. Select Export for a PNG.
      </small>
    </>
  )
}
