import { useEffect, useRef, useState } from 'react'
import { day, validDay, type Planner } from './planner'
import { species } from './collection'
import { Glyph } from './JournalArt'
import { Sheet } from './JournalForms'
import { Overview, Subjects, Activity, stamp, longDate } from './StatCharts'
import { Companions, History, Weekly, paintWeek } from './StatDetails'
import {
  datasets,
  dayCount,
  periods,
  periodsFor,
  results,
  initialQuery,
  noFilters,
  exportsList,
  type Query,
  type Report,
  type ExportName,
  type Source,
} from './statistics'

const { statistics } = window.companion
const tabs = [
  ['Overview', 'Star'],
  ['Subjects', 'Book'],
  ['Activity', 'Leaf'],
  ['History', 'Pencil'],
  ['Companions', 'Planet'],
] as const
export function StatisticsDemo({ now, reduced }: { now: number; reduced: boolean }) {
  const [source, pick] = useState<Source>('One year')
  return (
    <div className={'journal' + (reduced ? ' jStill' : '')}>
      <div className="journalNav statDemo">
        <div>
          <Glyph size={35} icon="Calculator" />
          <h2>Statistics demo</h2>
        </div>
        <label>
          Fictional data{' '}
          <select aria-label="Demo size" value={source} onChange={(e) => pick(e.target.value as Source)}>
            {datasets.slice(1).map((x) => (
              <option key={x} value={x}>
                {x === 'Large' ? 'Large · 14,000+ sessions' : x}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Statistics key={source} now={now} reduced={reduced} source={source} />
    </div>
  )
}
function ExportForm({
  q,
  r,
  close,
  filtered,
}: {
  q: Query
  r: Report
  close: () => void
  filtered: boolean
}) {
  const [kind, pick] = useState<ExportName>(q.view === 'Weekly' ? 'Weekly report' : 'Sessions')
  const [titles, include] = useState(false),
    [notes, privateNotes] = useState(false),
    [info, update] = useState(''),
    [busy, wait] = useState(false)
  const png = kind === 'Weekly report'
  async function save() {
    wait(true)
    try {
      let pixels: Uint8ClampedArray | undefined
      if (png) {
        const c = document.createElement('canvas')
        c.width = 960
        c.height = 680
        await document.fonts.ready
        paintWeek(c, r, q.source !== 'Real', filtered)
        pixels = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      }
      const result = await statistics({
        op: 'export',
        query: {
          ...q,
          subject: q.detail || q.subject,
          from: png ? r.range.from : q.from,
          to: png ? r.range.to : q.to,
        },
        kind,
        titles,
        notes,
        pixels,
      })
      if (typeof result === 'string') update(result)
    } catch {
      update('Could not export. Try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <Sheet title="Export locally" close={close}>
      <div className="statExport">
        <p>
          {stamp(r.range)} · {filtered ? 'Filtered' : 'All subjects'}{' '}
          {q.source !== 'Real' && '· Fictional data'}
        </p>
        <label>
          Save as{' '}
          <select
            aria-label="Export format"
            value={kind}
            onChange={(e) => {
              pick(e.target.value as ExportName)
              update('')
            }}
          >
            {exportsList.map((x) => (
              <option key={x} value={x} disabled={x === 'Weekly report' && q.view !== 'Weekly'}>
                {x} · {x === 'Weekly report' ? 'PNG' : 'CSV'}
              </option>
            ))}
          </select>
        </label>
        {kind === 'Sessions' && (
          <>
            <label>
              <input type="checkbox" checked={titles} onChange={(e) => include(e.target.checked)} /> Include
              task titles
            </label>
            <label>
              <input type="checkbox" checked={notes} onChange={(e) => privateNotes(e.target.checked)} />{' '}
              Include private reflection notes
            </label>
          </>
        )}
        <small>
          {q.view !== 'Weekly' ? 'For an illustrated PNG, open Weekly report in Overview. ' : ''}Choose a
          folder on your computer. A synced folder may copy the file to your cloud account.
        </small>
        <p role="status">{info}</p>
        <div className="paperActions">
          <button onClick={close}>Close</button>
          <button className="jGo" disabled={busy} onClick={save}>
            Save {png ? 'PNG' : 'CSV'}…
          </button>
        </div>
      </div>
    </Sheet>
  )
}
type Props = { now: number; source?: Source; reduced: boolean; goals?: () => void; revision?: Planner }
export function Statistics({ now, source = 'Real', reduced, goals, revision }: Props) {
  const [view, display] = useState<Query['view']>()
  const [q, set] = useState(() => initialQuery(source, now)),
    [r, show] = useState<Report>(),
    [error, fail] = useState(''),
    [loading, load] = useState(true)
  const [taskTerm, typeTask] = useState(''),
    [filter, toggle] = useState(false),
    [compare, vs] = useState(true),
    [exporting, save] = useState(false),
    [version, reload] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const refresh = () => reload((v) => v + 1)
  const today = day(now),
    weekly = q.view === 'Weekly'
  const filtered = !!(q.subject || q.partner || q.outcome || q.task || q.routine)
  const change = (x: Partial<Query>) =>
    set((old) => ({ ...old, page: 0, ...(x.view ? { search: '', detail: '' } : {}), ...x }))
  const [previous, remember] = useState<Query>()
  const history = (from: string, to: string, subject = q.subject) => {
    remember(q)
    change({ view: 'History', period: 'Custom', step: 0, from, to, subject })
  }
  useEffect(() => {
    root.current?.closest('.journal')?.scrollTo(0, 0)
  }, [q.view, q.page, q.detail])
  useEffect(() => {
    let live = true
    load(true)
    fail('')
    void statistics({ op: 'read', query: q })
      .then((value) => {
        if (!live) return
        if (typeof value === 'string') fail(value)
        else {
          show(value)
          display(q.view)
        }
        load(false)
      })
      .catch(() => {
        if (live) {
          fail('Could not load statistics.')
          load(false)
        }
      })
    return () => {
      live = false
    }
  }, [q, revision, version, today])
  function period(x: Query['period']) {
    const group = x === 'This year' || x === 'All time' ? 'Month' : 'Day'
    change({ period: x, step: 0, group })
  }
  function move(step: number) {
    const range = periodsFor({ ...q, step }, now, today).current
    if (!validDay(range.from) || !validDay(range.to) || range.from > today) return
    if (q.period === 'Custom') return change({ step: 0, from: range.from, to: range.to })
    change({ step })
  }
  const next = periodsFor({ ...q, step: q.step + 1 }, now, today).current.from
  const custom = (from: string, to: string) => {
    if (!validDay(from) || !validDay(to) || dayCount(from, to) > 36600) return
    change({ from, to, step: 0 })
  }
  const options = r?.options.tasks ?? []
  const choices =
    options.length <= 250
      ? options
      : options.filter(
          ([id, label]) =>
            id === q.task || id === '_' || label.toLowerCase().includes(taskTerm.trim().toLowerCase()),
        )
  const taskOptions = choices.slice(0, 250)
  if (q.task && !taskOptions.some(([id]) => id === q.task))
    taskOptions.unshift(...choices.filter(([id]) => id === q.task))
  const filterControl = (key: keyof typeof noFilters, label: string, items: [string, string][]) => (
    <label>
      {label}
      <select
        aria-label={'Filter ' + label}
        value={q[key]}
        onChange={(e) => change({ [key]: e.target.value, detail: '' })}
      >
        <option value="">All</option>
        {items.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
  const props = r && { r, q, change, history, compare: compare && q.period !== 'All time', goals }
  return (
    <div className="studyStats" ref={root} aria-busy={loading}>
      <div className="statTabs" aria-label="Statistics views">
        {tabs.map(([v, icon]) => (
          <button
            key={v}
            aria-pressed={q.view === v || (weekly && v === 'Overview')}
            onClick={() => {
              remember(undefined)
              change({ view: v })
            }}
          >
            <Glyph icon={icon} size={23} />
            {v}
          </button>
        ))}
      </div>
      {previous && q.view === 'History' && (
        <button
          onClick={() => {
            set(previous)
            remember(undefined)
          }}
        >
          ← {previous.view} {r?.catalog.find((x) => x.id === previous.detail)?.name}
        </button>
      )}
      <div className="statRange">
        {!weekly && (
          <div className="statToggle">
            <button
              aria-label="Previous period"
              disabled={q.period === 'All time' || q.step <= -36600}
              onClick={() => move(q.step - 1)}
            >
              ‹
            </button>
            <select
              aria-label="Date range"
              value={q.period}
              onChange={(e) => period(e.target.value as Query['period'])}
            >
              {periods.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button
              disabled={q.period === 'All time' || next > today}
              aria-label="Next period"
              onClick={() => move(q.step + 1)}
            >
              ›
            </button>
          </div>
        )}
        {r && <b>{stamp(r.range)}</b>}
        {!weekly && !!q.step && <button onClick={() => move(0)}>Reset dates</button>}
        {q.view === 'Overview' && q.period !== 'All time' && (
          <label>
            <input type="checkbox" checked={compare} onChange={() => vs(!compare)} />
            Compare
          </label>
        )}
        <button aria-pressed={filter || filtered} onClick={() => toggle(!filter)}>
          {filtered ? 'Filters •' : 'Filters'}
        </button>
        <button disabled={!r || loading || !!error} onClick={() => save(true)}>
          {weekly ? 'Export PNG / CSV' : 'Export CSV'}
        </button>
      </div>
      {!weekly && q.period === 'Custom' && (
        <div className="statRange">
          <label>
            From{' '}
            <input
              type="date"
              value={q.from}
              max={today}
              onChange={(e) => {
                const d = e.target.value
                custom(d, d > q.to ? d : q.to)
              }}
            />
          </label>
          <label>
            To{' '}
            <input
              type="date"
              value={q.to}
              min={q.from}
              max={today}
              onChange={(e) => custom(q.from, e.target.value)}
            />
          </label>
        </div>
      )}
      {filter && r && (
        <div className="statFilters">
          {filterControl(
            'subject',
            'Subject',
            r.catalog.map((x) => [x.id, x.name]),
          )}
          {options.length > 250 && (
            <label>
              Find task or date
              <input
                type="search"
                value={taskTerm}
                placeholder={choices.length > 250 ? 'First 250 shown' : 'Name or date'}
                onChange={(e) => typeTask(e.target.value)}
              />
            </label>
          )}
          {filterControl('task', 'Task', taskOptions)}
          {filterControl('routine', 'Routine', r.options.routines)}
          {filterControl('partner', 'Companion', [
            ...species.map((s) => [s.id, s.name] as [string, string]),
            ['_', 'Unknown'],
          ])}
          {filterControl(
            'outcome',
            'Outcome',
            results.map((x) => [x, x]),
          )}
          <button
            onClick={() => {
              typeTask('')
              change({ ...noFilters, detail: '' })
            }}
          >
            Clear
          </button>
        </div>
      )}
      {error ? (
        <p role="alert">
          {error} <button onClick={refresh}>Retry</button>
        </p>
      ) : !r || !props || q.view !== view ? (
        <p>Opening your journal…</p>
      ) : (
        <>
          {r.legacy > 0 && (
            <div className="statHint">
              {r.legacy} older or partial sessions · History preserves available records. Detailed time
              starts {longDate(r.tracking)}.
            </div>
          )}
          {r.earliest === today && r.matches === 0 && !filtered && q.view === 'Overview' && (
            <p className="statHint">
              0 min of study time · Return to Today and choose Start Focus on a task.
            </p>
          )}
          {q.view === 'Overview' && <Overview {...props} />}
          {q.view === 'Activity' && <Activity {...props} />}
          {q.view === 'Subjects' && <Subjects {...props} />}
          {q.view === 'History' && <History {...props} refresh={refresh} />}
          {q.view === 'Companions' && <Companions {...props} reduced={reduced} />}
          {weekly && <Weekly {...props} filtered={filtered} />}
          {exporting && (
            <ExportForm
              q={q}
              r={r}
              close={() => save(false)}
              filtered={filtered || !!q.detail || !!q.search}
            />
          )}
        </>
      )}
    </div>
  )
}
