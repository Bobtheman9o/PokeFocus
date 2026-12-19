import { useState, type ReactNode } from 'react'
import { day, monday, formatDay, weekday, weekdays, pad } from './planner'
import {
  brief,
  exact,
  pct,
  minute,
  dayCount,
  groupings,
  strength,
  type Daily,
  type Range,
  type Report,
  type Query,
  type Bucket,
  type Group,
} from './statistics'
import { Glyph, Postcard } from './JournalArt'
import { Sheet } from './JournalForms'

export type PageProps = {
  q: Query
  r: Report
  change: (p: Partial<Query>) => void
  history: (from: string, to: string, sub?: string) => void
  compare: boolean
  goals?: () => void
}
const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const longDate = (d: string) => fmt.format(new Date(d + 'T12:00:00'))
export const stamp = (r: Pick<Range, 'from' | 'to'>) =>
  r.from === r.to
    ? longDate(r.from)
    : formatDay(r.from) +
      (r.from.slice(0, 4) !== r.to.slice(0, 4) ? ' ' + r.from.slice(0, 4) : '') +
      ' – ' +
      longDate(r.to)
export function Facts({ list }: { list: [string, ReactNode, ReactNode?][] }) {
  return (
    <dl className="statFacts">
      {list.map(([name, value, detail]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            {value} {detail && <small>{detail}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
export function delta(n: number, b: number, duration = false) {
  if (!b) return n ? 'No previous activity' : '—'
  if (n === b) return 'No change'
  const diff = Math.abs(n - b)
  return (n > b ? '+' : '−') + (duration ? brief(diff) : diff) + (duration ? ' (' + pct(diff, b) + ')' : '')
}
const palette: Record<string, string> = { Preparation: '#d99438', Focus: '#438963', Review: '#657bbc' }
export function Bars({
  q,
  r,
  change,
  history,
}: {
  q: Query
  r: Report
  change: PageProps['change']
  history: PageProps['history']
}) {
  const [style, choose] = useState('Phases')
  const [focus, pick] = useState<Bucket>()
  const cols = r.bars,
    n = cols.length,
    dense = n > 16,
    selected = focus && cols.includes(focus) ? focus : null
  const items =
    style === 'Phases'
      ? Object.keys(palette).map((k) => ({ id: k, name: k, colour: palette[k] }))
      : style === 'Subjects'
        ? r.catalog.filter((s) => cols.some((b) => b.subjects[s.id]))
        : []
  const peak = cols.reduce(
    (a, b) => Math.max(a, b.ms, q.group === 'Day' ? (b.goal ?? 0) * minute : 0),
    minute,
  )
  const step =
    [1, 5, 10, 15, 30, 60, 120, 240, 480, 960, 1800, 3600].find((x) => x * minute * 3 >= peak) ??
    Math.ceil(peak / (minute * 180)) * 60
  const ceiling = step * minute * 3
  const desc = (b: Bucket) =>
    stamp(b) +
    ' · ' +
    exact(b.ms) +
    items
      .map((k) => [k.name, (style === 'Phases' ? b.phases : b.subjects)[k.id]] as const)
      .filter(([, n]) => n)
      .map(([k, n]) => ' · ' + k + ' ' + exact(n))
      .join('') +
    (q.group === 'Day' && b.goal !== null
      ? ' · ' + (b.goal ? 'Goal ' + brief(b.goal * minute) : 'Rest day')
      : '')
  return (
    <section className="statPaper barsPaper">
      <div className="statLine">
        <h3>Study time</h3>
        <select aria-label="Bar colours" value={style} onChange={(e) => choose(e.target.value)}>
          {['Phases', 'Subjects', 'Total'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <div className="statToggle">
          {groupings.map((x) => (
            <button key={x} aria-pressed={q.group === x} onClick={() => change({ group: x })}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <div className="barLegend">
        {items.map((x) => (
          <span key={x.id}>
            <i style={{ background: x.colour }} />
            {x.name}
          </span>
        ))}
        {q.group === 'Day' && cols.some((c) => c.goal) && (
          <span>
            <i className="dash" />
            Daily goal
          </span>
        )}
      </div>
      {!cols.some((b) => b.ms) ? (
        <p className="sEmpty">
          No tracked time for this selection yet. Try another date range or start a focus session.
        </p>
      ) : (
        <>
          <div className="barGraph">
            <div className="barAxis">
              {[3, 2, 1, 0].map((k) => (
                <span key={k}>{brief(k * step * minute)}</span>
              ))}
            </div>
            <div className="barScroll">
              <div className="bars" style={{ minWidth: n * (dense ? 27 : 51) }}>
                {cols.map((b, i) => {
                  const text = desc(b),
                    d = b.from
                  return (
                    <button
                      key={d}
                      title={text}
                      aria-label={text}
                      onFocus={() => pick(b)}
                      onBlur={() => pick(undefined)}
                      onMouseEnter={() => pick(b)}
                      onMouseLeave={() => pick(undefined)}
                      onClick={() => history(b.from, b.to, q.detail || q.subject)}
                    >
                      <span className="barSpace">
                        {!dense && !!b.ms && (
                          <b style={{ bottom: (100 * b.ms) / ceiling + '%' }}>{brief(b.ms)}</b>
                        )}
                        <span
                          className="barFill"
                          style={{
                            visibility: b.ms ? 'visible' : 'hidden',
                            height: b.ms ? Math.max(0.9, (100 * b.ms) / ceiling) + '%' : 0,
                          }}
                        >
                          {items.map((x) => {
                            const ms = (style === 'Phases' ? b.phases : b.subjects)[x.id]
                            return (
                              !!ms && (
                                <i
                                  key={x.id}
                                  style={{ height: (100 * ms) / b.ms + '%', background: x.colour }}
                                />
                              )
                            )
                          })}
                        </span>
                        {q.group === 'Day' && !!b.goal && (
                          <span
                            className="barGoal"
                            style={{ bottom: (100 * b.goal * minute) / ceiling + '%' }}
                          />
                        )}
                      </span>
                      <span className="barName">
                        {q.group === 'Month'
                          ? formatDay(d, { month: 'short' })
                          : dense
                            ? +d.slice(8)
                            : q.group === 'Day' && n <= 7
                              ? weekdays[weekday(d)]
                              : formatDay(d)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
          <div className="statReadout" aria-live="polite">
            {selected ? desc(selected) : 'Select a bar to see its sessions.'}
          </div>
        </>
      )}
    </section>
  )
}
function Meter({ label, ms, goal }: { label: string; ms: number; goal: number | null }) {
  return (
    <div className="statMeter">
      <span>
        {label} <strong>{brief(ms)}</strong>{' '}
        {goal ? ' / ' + brief(goal * minute) : goal === null ? ' · Unknown' : ' · Rest'}
      </span>
      <div>
        <i style={{ width: (goal ? Math.min(100, (ms * 100) / (goal * minute)) : 0) + '%' }} />
      </div>
    </div>
  )
}
export function Overview(p: PageProps) {
  const { r, compare, goals, change } = p,
    s = r.summary,
    b = r.prior
  return (
    <>
      <section className="statHero">
        <div>
          <small>Study time</small>
          <strong title={exact(s.ms)}>{brief(s.ms)}</strong>
          <span>{compare ? delta(s.ms, b.ms, true) + ' · vs ' + stamp(r.previous) : stamp(r.range)}</span>
        </div>
        <div>
          <Meter label="Today" ms={r.today} goal={r.dailyTarget} />
          <Meter label="This week" ms={r.thisWeek} goal={r.target} />
        </div>
        <Postcard id={r.equipped} />
      </section>
      <div className="statTools">
        <span>Goals and streaks use your whole journal.</span>
        {goals && <button onClick={goals}>Edit goals</button>}
        <button
          className="jGo"
          onClick={() =>
            change({
              view: 'Weekly',
              week: Math.round((1 - dayCount(monday(r.range.to), monday(day()))) / 7),
            })
          }
        >
          Weekly report ›
        </button>
      </div>
      <Bars {...p} />
      {(r.matches > 0 || s.tasks > 0) && (
        <>
          <Facts
            list={[
              ['Completed sessions', s.completed, compare && delta(s.completed, b.completed)],
              ['Interrupted', s.interrupted, compare && delta(s.interrupted, b.interrupted)],
              ['Tasks completed', s.tasks, compare && delta(s.tasks, b.tasks)],
              ['Average session', s.avg ? brief(s.avg) : '—', compare && delta(s.avg, b.avg, true)],
              ['Active days', s.active, compare && delta(s.active, b.active)],
              ['Study streak', r.active + (r.active === 1 ? ' day' : ' days'), 'Best ' + r.best],
              ['Goal streak', r.goals + (r.goals === 1 ? ' day' : ' days'), 'Best ' + r.bestGoals],
              ['Study harvests', s.berries, compare && delta(s.berries, b.berries)],
            ]}
          />
          <small>
            Five minutes makes an active day. Rest days protect a streak without adding a day. Session
            counts use the date they ended.
          </small>
        </>
      )}
    </>
  )
}

const subjectSort = [
  'Study time',
  'Sessions',
  'Tasks completed',
  'Average session',
  'Last studied',
] as const
const average = (g: Group) => (g.tracked ? g.ms / g.tracked : 0)
export function Subjects(p: PageProps) {
  const { q, r, change } = p
  const [sort, set] = useState<string>('Study time')
  const value = (g: Group) =>
    sort === 'Sessions'
      ? g.count
      : sort === 'Tasks completed'
        ? g.tasks
        : sort === 'Average session'
          ? average(g)
          : sort === 'Last studied'
            ? Date.parse(g.last || '1900-01-01')
            : g.ms
  const selected = r.subjects.find((x) => x.id === q.detail)
  const high = Math.max(1, ...r.subjects.map((s) => s.ms))
  const rows = [...r.subjects].sort((a, b) => value(b) - value(a))
  return (
    <>
      <div className="statLine">
        <h3>{selected ? selected.name : 'Study by subject'}</h3>
        {selected ? (
          <button onClick={() => change({ detail: '' })}>← All subjects</button>
        ) : (
          <select value={sort} aria-label="Sort subjects" onChange={(e) => set(e.target.value)}>
            {subjectSort.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
      </div>
      <div className="statPaper subCompare">
        {(selected ? [selected] : rows).map((g) => {
          const s = r.catalog.find((x) => x.id === g.id)!
          return (
            <button
              className="subGroup"
              key={s.id}
              onClick={() => change({ detail: selected ? '' : s.id })}
            >
              <Glyph size={38} colour={s.colour} icon={s.icon} />
              <span>
                <b>
                  {s.name} {s.archived && '· Archived'}
                </b>
                <span className="subBar">
                  <i
                    style={{
                      background: s.colour,
                      width: g.ms ? Math.max(0.7, (g.ms * 100) / high) + '%' : 0,
                    }}
                  />
                </span>
                <small>
                  {g.count} sessions · {g.completed} finished · {g.interrupted} interrupted · {g.tasks}{' '}
                  tasks done · {g.remaining} active now
                </small>
              </span>
              <span>
                <b title={exact(g.ms)}>
                  {brief(g.ms)} · {pct(g.ms, r.summary.ms)}
                </b>
                <small>
                  Avg {g.tracked ? brief(average(g)) : '—'} · Last {g.last ? formatDay(g.last) : '—'}
                </small>
                <small>
                  {g.pairs ? (
                    <span className="statPair">
                      <span>Est. {brief(g.estimated)}</span>
                      <span>Actual {brief(g.actual)}</span>
                    </span>
                  ) : (
                    'No paired estimates'
                  )}
                </small>
              </span>
            </button>
          )
        })}
      </div>
      {selected ? (
        <>
          <Bars {...p} />
          <div className="statLine">
            <h3>Associated tasks</h3>
            <button onClick={() => p.history(r.range.from, r.range.to, selected.id)}>
              Session history
            </button>
          </div>
          {!r.tasks.length && <p>No linked tasks.</p>}
          {r.tasks.slice(0, 100).map((t) => (
            <div key={t.id} className="taskSummary">
              <b>
                {t.completed ? '✓ ' : ''}
                {t.title} {t.scheduled && <small>{longDate(t.scheduled)}</small>}
              </b>
              <span>
                {t.repeat !== 'Never' ? t.repeat + ' · ' : ''}
                {brief(t.ms)} studied · {t.estimate ? brief(t.estimate) + ' estimated' : 'No estimate'}
              </span>
            </div>
          ))}
          {r.tasks.length > 100 && (
            <small>Showing the first 100 tasks. Narrow the task filter to see more.</small>
          )}
        </>
      ) : (
        <small>
          Shares use all selected study time. Estimates pair completed tasks with their full recorded time.
          Choose a subject for its timeline.
        </small>
      )}
    </>
  )
}

const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short' })
function dayDesc(d: Daily, r: Report, today: string) {
  const status =
    d.date > today
      ? 'Future'
      : d.date < r.tracking
        ? 'Before detailed tracking'
        : d.goal === null
          ? 'Goal unknown'
          : d.goal === 0
            ? 'Rest day'
            : (d.ms >= d.goal * minute ? 'Goal reached · ' : 'Goal ') + brief(d.goal * minute)
  return (
    longDate(d.date) +
    ' · ' +
    (d.date < r.tracking || d.date > today ? '' : exact(d.ms) + ' · ') +
    d.count +
    (d.count === 1 ? ' session · ' : ' sessions · ') +
    d.tasks +
    (d.tasks === 1 ? ' task done' : ' tasks done') +
    (d.main ? ' · ' + d.main : '') +
    ' · ' +
    status
  )
}
export function Activity({ r, q, change, history }: PageProps) {
  const today = day(),
    [hover, peek] = useState<Daily>(),
    [selected, pick] = useState<Daily>(),
    [hot, over] = useState<number>()
  const offset = weekday(r.daily[0].date)
  const count = Math.ceil((r.daily.length + offset) / 7)
  const active = hover && r.daily.includes(hover) ? hover : undefined
  const hourDesc = (i: number) =>
    weekdays[Math.floor(i / 24)] +
    ' ' +
    pad(i % 24) +
    ':00 – ' +
    pad(1 + (i % 24)) +
    ':00 · ' +
    exact(r.hours[i])
  const hours = Array.from({ length: 24 }, (_, i) =>
    r.hours.reduce((s, n, j) => s + (j % 24 === i ? n : 0), 0),
  )
  const week = weekdays.map((_, i) => r.hours.slice(i * 24, i * 24 + 24).reduce((a, b) => a + b, 0))
  const peak = (a: number[]) => a.indexOf(Math.max(...a))
  const h = peak(hours),
    max = Math.max(...r.hours),
    s = r.summary,
    ended = s.completed + s.interrupted
  const evidence = s.active >= 3 && s.count >= 5
  const routine = r.routines.filter((g) => g.id !== '_').sort((a, b) => b.count - a.count)[0]
  const [dayCursor, setDayCursor] = useState(0),
    [hourCursor, setHourCursor] = useState(0)
  const windowStart = r.range.from < r.tracking ? r.tracking : r.range.from
  const daysCount = Math.max(0, dayCount(windowStart, r.range.to))
  return (
    <>
      <div className="statPaper actMap">
        <div className="statLine">
          <h3>Year in pixels</h3>
          <div className="statToggle">
            <button aria-pressed={!q.rolling} onClick={() => change({ rolling: false })}>
              Calendar year
            </button>
            <button aria-pressed={q.rolling} onClick={() => change({ rolling: true })}>
              52 weeks
            </button>
          </div>
          {!q.rolling && (
            <div className="statToggle">
              <button
                disabled={q.year <= 1900}
                aria-label="Previous year"
                onClick={() => change({ year: q.year - 1 })}
              >
                ‹
              </button>
              <b>{q.year}</b>
              <button
                aria-label="Next year"
                disabled={q.year >= new Date().getFullYear()}
                onClick={() => change({ year: q.year + 1 })}
              >
                ›
              </button>
            </div>
          )}
        </div>
        <div className="statReadout" aria-live="polite">
          {dayDesc(active ?? r.daily[Math.min(dayCursor, r.daily.length - 1)], r, today)} · Scroll ↔ or use
          arrow keys
        </div>
        <div className="heatScroll">
          <div
            className="dayGrid"
            style={{ gridTemplateColumns: '32px repeat(' + count + ',minmax(13px,1fr))' }}
          >
            {weekdays.map((d, i) => (
              <small key={d} style={{ gridRow: i + 2, gridColumn: 1 }}>
                {d}
              </small>
            ))}
            {r.daily.map((d, i) => {
              const col = 2 + Math.floor((i + offset) / 7)
              return (d.date.endsWith('-01') || (i === 0 && +d.date.slice(8) < 14)) && col < count + 1 ? (
                <b key={i} style={{ gridColumn: col, gridRow: 1 }}>
                  {monthName.format(new Date(d.date + 'T12:00'))}
                </b>
              ) : null
            })}
            {r.daily.map((d, i) => {
              const title = dayDesc(d, r, today)
              const state =
                d.date > today
                  ? 'future'
                  : d.date < r.tracking
                    ? 'unknown'
                    : d.goal === 0
                      ? 'rest'
                      : d.goal && d.ms >= d.goal * minute
                        ? 'achieved'
                        : ''
              return (
                <button
                  className={'pixel l' + strength(d.ms) + ' ' + state}
                  key={d.date}
                  style={{ gridColumn: 2 + Math.floor((i + offset) / 7), gridRow: 2 + ((i + offset) % 7) }}
                  aria-label={title}
                  title={title}
                  tabIndex={i === Math.min(dayCursor, r.daily.length - 1) ? 0 : -1}
                  onMouseEnter={() => peek(d)}
                  onMouseLeave={() => peek(undefined)}
                  onFocus={() => {
                    peek(d)
                    setDayCursor(i)
                  }}
                  onBlur={() => peek(undefined)}
                  onClick={() => pick(d)}
                  onKeyDown={(e) => {
                    const jump = (
                      { ArrowUp: -1, ArrowDown: 1, ArrowRight: 7, ArrowLeft: -7 } as Record<string, number>
                    )[e.key]
                    if (jump) {
                      e.preventDefault()
                      e.currentTarget.parentElement
                        ?.querySelectorAll<HTMLButtonElement>('button')
                        [i + jump]?.focus()
                    }
                  }}
                />
              )
            })}
          </div>
        </div>
        <div className="heatKey">
          {['0', '<30m', '30m', '1h', '2h', '3h+'].map((x, i) => (
            <span key={x}>
              <i className={'pixel l' + i} />
              {x}
            </span>
          ))}
          {['Goal', 'Rest', 'Future', 'Before tracking'].map((x, i) => (
            <span key={x}>
              <i className={'pixel l0 ' + ['achieved', 'rest', 'future', 'unknown'][i]} />
              {x}
            </span>
          ))}
        </div>
      </div>
      <div className="statPaper">
        <div className="statLine">
          <h3>Study habits</h3>
          <b>{stamp(r.range)}</b>
        </div>
        <div className="heatScroll">
          <div className="hourGrid">
            <span />
            {hours.map((_, i) => (
              <small key={i}>{pad(i)}</small>
            ))}
            {weekdays.map((d, k) => (
              <div className="hourRow" key={d}>
                <small>{d}</small>
                {hours.map((_, j) => {
                  const i = k * 24 + j,
                    n = r.hours[i]
                  return (
                    <button
                      className={'pixel l' + (n ? Math.ceil((5 * n) / max) : 0)}
                      key={j}
                      title={hourDesc(i)}
                      aria-label={hourDesc(i)}
                      tabIndex={hourCursor === i ? 0 : -1}
                      onKeyDown={(e) => {
                        const jump = (
                          { ArrowUp: -24, ArrowDown: 24, ArrowLeft: -1, ArrowRight: 1 } as Record<
                            string,
                            number
                          >
                        )[e.key]
                        if (jump) {
                          e.preventDefault()
                          e.currentTarget
                            .closest('.hourGrid')
                            ?.querySelectorAll<HTMLButtonElement>('button')
                            [i + jump]?.focus()
                        }
                      }}
                      onClick={() => over(i)}
                      onFocus={() => {
                        over(i)
                        setHourCursor(i)
                      }}
                      onBlur={() => over(undefined)}
                      onMouseEnter={() => over(i)}
                      onMouseLeave={() => over(undefined)}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="statReadout">
          {hot !== undefined
            ? hourDesc(hot)
            : evidence
              ? 'Most recorded time on ' +
                weekdays[peak(week)] +
                ' and in the ' +
                pad(h) +
                ':00–' +
                pad(h + 1) +
                ':00 hour.'
              : 'Study on at least 3 days across 5 sessions to see a pattern.'}
        </div>
      </div>
      <Facts
        list={[
          ['Daily average', daysCount ? brief(s.ms / daysCount) : '—'],
          ['Session average', s.avg ? brief(s.avg) : '—'],
          ['Typical · median', r.median ? brief(r.median) : '—'],
          ['Completion rate', pct(s.completed, ended)],
          ['Interrupted', s.interrupted, pct(s.interrupted, ended)],
          ['Most used routine', routine?.name ?? '—'],
          ['Most time by day', evidence ? weekdays[peak(week)] : '—'],
          ['Most time by hour', evidence ? pad(h) + ':00' : '—'],
        ]}
      />
      <div className="statPaper">
        <h3>Routines and estimates</h3>
        {r.routines.map((g) => (
          <div key={g.id} className="taskSummary">
            <b>{g.name}</b>
            <span>
              {g.completed} finished · {g.interrupted} interrupted ·{' '}
              {pct(g.completed, g.completed + g.interrupted)}
            </span>
          </div>
        ))}
        <p>
          {r.estimates.count >= 3
            ? 'Across ' +
              r.estimates.count +
              ' completed tasks, study time averaged ' +
              brief(Math.abs(r.estimates.difference / r.estimates.count)) +
              (r.estimates.difference >= 0 ? ' above' : ' below') +
              ' the estimate.'
            : 'Complete three estimated tasks with tracked time to compare estimates.'}
        </p>
        <small>These patterns describe time spent studying. They cannot measure learning or grades.</small>
      </div>
      {selected && (
        <Sheet title={longDate(selected.date)} close={() => pick(undefined)}>
          <p>{dayDesc(selected, r, today)}</p>
          {Object.entries(selected.subjects).map(([id, n]) => (
            <p key={id}>
              {r.catalog.find((s) => s.id === id)?.name} · {exact(n)}
            </p>
          ))}
          <div className="paperActions">
            <button onClick={() => pick(undefined)}>Close</button>
            <button
              className="jGo"
              disabled={selected.date > today}
              onClick={() => history(selected.date, selected.date)}
            >
              Session history
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
