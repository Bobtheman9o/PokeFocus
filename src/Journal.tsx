import { useEffect, useState, useRef } from 'react'
import { read, type Snapshot } from './session'
import { clock } from './routines'
import { busy } from './rewards'
import { Glyph, Postcard } from './JournalArt'
import { Statistics } from './StatPages'
import { QuestSummary } from './Trainer'
import {
  Sheet,
  GoalsForm,
  SubjectForm,
  TaskForm,
  FocusForm,
  ReflectionForm,
  ReflectionButton,
  ScheduleForm,
} from './JournalForms'
import {
  activeTask,
  calendar,
  day,
  first,
  formatDay,
  month,
  monday,
  matchesDay,
  overdue,
  minutes,
  duration,
  priorities,
  shift,
  todayGroups,
  validDay,
  weekdays,
  workload,
  goalProgress,
  type Task,
  type TaskFields,
  type Subject,
  type JournalEdit,
  type Reflection,
  type Focus,
} from './planner'
const { send } = window.companion
type Dialog = {
  view: 'task' | 'menu' | 'delete' | 'focus' | 'subject' | 'goals' | 'schedule' | 'reflect' | 'archive'
  task?: Task
  seed?: Partial<TaskFields>
  sub?: Subject
  tasks?: Task[]
  item?: Reflection
}
const tabs = ['Today', 'Subjects', 'Upcoming', 'Statistics'] as const
const prioritiesIcon = ['▴', '▴▴', '▴▴▴', '!']
export function Journal({ data, now }: { data: Snapshot; now: number }) {
  const p = data.planner!,
    demo = !!data.planningDemo,
    session = data.session,
    time = read(session, now)
  const today = day(now),
    [tab, show] = useState<(typeof tabs)[number]>('Today')
  const [selected, select] = useState(today),
    [grid, setGrid] = useState(false)
  const [dialog, open] = useState<Dialog>(),
    [draft, type] = useState(''),
    [subject, setSubject] = useState(''),
    [showArchived, toggle] = useState(false)
  const [filter, filterBy] = useState(''),
    [priority, priorityBy] = useState(''),
    [sort, sortBy] = useState('Manual'),
    [deadline, setDeadline] = useState(''),
    [max, setMax] = useState(''),
    [all, setAll] = useState(false)
  const [feedback, note] = useState('')
  const close = () => open(undefined)
  const edit = (edit: JournalEdit) => send({ type: 'plan', demo, edit })
  const start = (value: Focus) => {
    close()
    send({ type: 'focus', demo, value })
  }
  const props = { data, p, edit, close }
  const exit = () => send({ type: 'journal', demo, open: false })
  const schedule = workload(p, today),
    groups = todayGroups(p, now)
  const pinned = (p.top[today] ?? [])
    .map((id) => p.tasks.find((t) => t.id === id))
    .filter((t): t is Task => !!t)
  const tags = p.subjects.filter((s) => s.archived === showArchived)
  const sub = tags.find((s) => s.id === subject) ?? tags[0]
  const studied = groups.done.length
  const current = [
    ...new Set([...groups.due, ...groups.late, ...groups.done, ...pinned.filter(activeTask)]),
  ]
  const plan = p.tasks.filter((t) => activeTask(t) && t.scheduled === today)
  const progress = goalProgress(schedule.done, schedule.goal)
  const blocked = data.active || busy(data.garden, now) || (!!data.context && !demo && time.complete)
  const root = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, number>())
  useEffect(() => {
    root.current?.scrollTo(0, positions.current.get(tab) ?? 0)
  }, [tab, grid])
  const page = calendar(selected)
  const through = grid ? page[41] : shift(selected, 30)
  useEffect(() => {
    if (tab === 'Upcoming' && through > p.through) edit({ op: 'through', date: through })
  }, [tab, through])
  useEffect(() => {
    if (p.through < shift(today, 42)) edit({ op: 'through', date: shift(today, 42) })
  }, [today])
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => note(''), 1700)
      return () => clearTimeout(timer)
    }
  }, [feedback])
  function pin(t: Task) {
    if (pinned.length === 3 && !pinned.includes(t)) {
      note('Unpin a task to make room in your Top 3.')
      return
    }
    edit({ op: 'pin', id: t.id, date: today })
  }
  function move(id: string, kind: 'task' | 'top' | 'subject', offset: number, other?: string) {
    edit({ op: 'move', id, kind, offset, date: today, other })
  }
  function filterList(tasks: Task[]) {
    const list = tasks.filter(
      (t) =>
        (!filter || filter === (t.subject || 'none')) &&
        (!priority || priority === t.priority) &&
        (!deadline || (!!t.due && t.due <= deadline)) &&
        (!max || t.estimate <= +max),
    )
    if (sort !== 'Manual')
      list.sort((a, b) =>
        sort === 'Priority'
          ? priorities.indexOf(b.priority) - priorities.indexOf(a.priority)
          : sort === 'Estimate'
            ? a.estimate - b.estimate
            : sort === 'Subject'
              ? (p.subjects.find((x) => x.id === a.subject)?.name ?? '').localeCompare(
                  p.subjects.find((x) => x.id === b.subject)?.name ?? '',
                )
              : (a.due || 'z').localeCompare(b.due || 'z') || a.time.localeCompare(b.time),
      )
    return list
  }
  function row(t: Task, i: number, list: Task[], top = false, when = '') {
    const sub = p.subjects.find((s) => s.id === t.subject),
      done = t.status === 'Completed',
      archived = t.status === 'Archived',
      pinnedHere = pinned.includes(t),
      pos = priorities.indexOf(t.priority)
    const colour = sub?.colour ?? '#876446'
    const subtext = t.subtasks.length
      ? t.subtasks.filter((a) => a.done).length + '/' + t.subtasks.length + ' steps'
      : ''
    return (
      <div
        key={t.id}
        className={'taskLine' + (top ? ' topLine' : '') + (done ? ' checked' : '')}
        draggable={!archived && !done}
        onDragStart={(e) => e.dataTransfer.setData('application/x-pokefocus-task', t.id)}
      >
        {top && <span className="rank">{i + 1}</span>}
        <button
          title={done ? 'Reopen' : 'Complete'}
          aria-label={(done ? 'Reopen ' : 'Complete ') + t.title}
          disabled={archived}
          className="jCheck"
          aria-pressed={done}
          onClick={() => {
            edit({ op: 'toggle', id: t.id })
            if (!done) note('★  Task complete!')
          }}
        >
          {done ? '✓' : ''}
        </button>
        <button className="jTitle" onClick={() => open({ view: 'task', task: t })}>
          <span className="jStamp" style={{ borderColor: colour, backgroundColor: colour + '21' }}>
            <Glyph icon={sub?.icon} colour={colour} size={26} />
          </span>
          <span>
            <b>{t.title}</b>
            <small>
              {[
                done ? 'Completed' : '',
                sub?.short || sub?.name || 'No subject',
                t.status === 'In progress' ? 'In progress' : '',
                subtext,
                t.repeat !== 'Never' ? '↻ ' + t.repeat : '',
                when && t.scheduled === when ? 'Study' : '',
                t.due
                  ? (overdue(t, now) ? 'Past due ' : 'Due ') +
                    (t.due === today ? 'today' : formatDay(t.due)) +
                    (t.time ? ' ' + t.time : '')
                  : '',
                t.scheduled && t.scheduled !== today && t.scheduled !== when
                  ? 'Plan ' + formatDay(t.scheduled)
                  : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
          </span>
        </button>
        <span className="jEffort" title="Studied / estimated">
          {duration(p.actual[t.id] ?? 0)} / {t.estimate ? minutes(t.estimate) : '—'}
          <small className={'priority p' + pos}>
            {prioritiesIcon[pos]} {t.priority}
          </small>
        </span>
        {!archived && (
          <button
            className="jStar"
            aria-label={pinnedHere ? 'Unpin' : 'Pin to Top 3'}
            title={pinnedHere ? 'Unpin' : 'Pin to Top 3'}
            onClick={() => pin(t)}
          >
            {pinnedHere ? '★' : '☆'}
          </button>
        )}
        {top && (
          <div className="jOrder">
            <button
              aria-label="Move pinned task up"
              title="Move up"
              disabled={!i}
              onClick={() => move(t.id, 'top', -1)}
            >
              ▲
            </button>
            <button
              aria-label="Move pinned task down"
              title="Move down"
              disabled={i === list.length - 1}
              onClick={() => move(t.id, 'top', 1)}
            >
              ▼
            </button>
          </div>
        )}
        {!archived && (
          <button
            className={done ? 'studyAgain' : 'jGo startFocus'}
            disabled={blocked}
            onClick={() => open({ view: 'focus', task: t })}
          >
            {done ? 'Study again' : 'Start Focus'}
          </button>
        )}
        <button
          className="jMore"
          aria-label={'Actions for ' + t.title}
          onClick={() => open({ view: 'menu', task: t, tasks: list })}
        >
          •••
        </button>
      </div>
    )
  }
  function rows(list: Task[], when = '') {
    return list.map((t, i) => row(t, i, list, false, when))
  }
  function group(title: string, list: Task[], fold = false) {
    const matches = filterList(list.filter((t) => all || fold || !pinned.includes(t)))
    if (!matches.length) return null
    const h = (
      <>
        {title} <small>{matches.length}</small>
      </>
    )
    return fold ? (
      <details className="jBlock">
        <summary>{h}</summary>
        {rows(matches)}
      </details>
    ) : (
      <div className="jBlock">
        <h3>{h}</h3>
        {rows(matches)}
      </div>
    )
  }
  const viewSubject = tab === 'Subjects' ? sub : undefined
  const scheduled = tab === 'Upcoming' ? selected : today
  const seed = {
    subject: viewSubject?.id ?? (tab === 'Today' && filter !== 'none' ? filter : ''),
    scheduled,
  }
  const quick = (
    <form
      className="jQuick"
      onSubmit={(e) => {
        e.preventDefault()
        if (!draft.trim()) return
        edit({ op: 'quick', title: draft.trim(), ...seed })
        type('')
        note('Added to ' + (scheduled === today ? 'today' : formatDay(scheduled)))
      }}
    >
      <Glyph icon="Pencil" size={27} />
      <input
        aria-label="Quick add"
        value={draft}
        maxLength={180}
        placeholder={tab === 'Upcoming' ? 'Add for ' + formatDay(scheduled) : 'Add a task and press Enter'}
        onChange={(e) => type(e.target.value)}
      />
      <button className="jGo">+ Add</button>
      <button type="button" onClick={() => open({ view: 'task', seed: { ...seed, title: draft } })}>
        Details
      </button>
    </form>
  )
  const active = (
    <div className="jActive">
      <Glyph icon="Book" colour={data.context?.colour} />
      <b>{data.context?.title || data.context?.name || 'Study session'}</b>
      <span>{clock(time.remaining)}</span>
      <button
        onClick={(e) => {
          if (e.detail < 2)
            send({ type: time.running ? 'pause' : 'start', run: data.runId, phase: time.phaseIndex })
        }}
      >
        {time.running ? 'Pause' : 'Resume'}
      </button>
      {demo && <button onClick={() => send({ type: 'end' })}>End demo session</button>}
    </div>
  )
  const filters = (
    <div className="jFilters">
      <select aria-label="Filter by subject" value={filter} onChange={(e) => filterBy(e.target.value)}>
        <option value="">All subjects</option>
        <option value="none">No subject</option>
        {p.subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <select aria-label="Filter by priority" value={priority} onChange={(e) => priorityBy(e.target.value)}>
        <option value="">All priorities</option>
        {priorities.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <label>
        Due by
        <input
          aria-label="Due by"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </label>
      <input
        aria-label="Maximum minutes"
        type="number"
        min="1"
        value={max}
        placeholder="Max min"
        onChange={(e) => setMax(e.target.value)}
      />
      <select aria-label="Sort" value={sort} onChange={(e) => sortBy(e.target.value)}>
        {['Manual', 'Subject', 'Priority', 'Deadline', 'Estimate'].map((x) => (
          <option value={x} key={x}>
            Sort · {x}
          </option>
        ))}
      </select>
      <button onClick={() => setAll(!all)}>{all ? 'Today only' : 'All tasks'}</button>
    </div>
  )
  const taskDialog = dialog?.task,
    idx = dialog?.tasks?.findIndex((t) => t.id === taskDialog?.id) ?? -1
  const agendaEnd = shift(selected, 30)
  const agendaDays = [
    ...new Set([
      selected,
      ...p.tasks
        .flatMap((t) => [t.scheduled, t.due, t.completed ? day(t.completed) : ''])
        .filter((d) => d >= selected && d <= agendaEnd),
    ]),
  ].sort()
  const listFor = (d: string) => p.tasks.filter((t) => t.status !== 'Archived' && matchesDay(t, d))
  const dayHeading = (d: string) => (
    <h3>
      {formatDay(d, { weekday: 'short', day: 'numeric', month: 'short' })}{' '}
      <small>{minutes(Math.ceil(workload(p, d).planned / 60000))} planned</small>
    </h3>
  )
  return (
    <div
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !dialog && !document.querySelector('dialog[open]')) exit()
      }}
      ref={root}
      className={'journal' + (data.settings.reduced ? ' jStill' : '')}
    >
      {data.error && <p role="alert">{data.error}</p>}
      <div className="journalNav">
        <div>
          <Glyph size={36} />
          <h2>{demo ? 'Planner demo' : 'Study journal'}</h2>
        </div>
        <nav>
          {tabs
            .filter((x) => !demo || x !== 'Statistics')
            .map((x) => (
              <button
                aria-pressed={tab === x}
                key={x}
                onClick={() => {
                  positions.current.set(tab, root.current?.scrollTop ?? 0)
                  show(x)
                  type('')
                }}
              >
                {x}
              </button>
            ))}
        </nav>
        {!demo && (
          <button className="jBack" onClick={exit}>
            {data.library.tab === 'routines' ? '← Routines' : '← Timer'}
          </button>
        )}
      </div>
      {demo && (
        <div className="sampleNote">
          Practice journal · Fictional tasks, 10-second phases, no real saves
        </div>
      )}
      {data.active && !time.complete && active}
      <ReflectionButton data={data} now={now} open={(item) => open({ view: 'reflect', item })} />
      {tab === 'Statistics' && (
        <Statistics
          now={now}
          reduced={data.settings.reduced}
          goals={() => open({ view: 'goals' })}
          revision={p}
        />
      )}
      {tab === 'Today' && (
        <>
          {quick}
          {feedback && (
            <div className="jToast" role="status">
              {feedback}
            </div>
          )}
          {!p.tasks.length && (
            <p>
              Start Focus links a task to your session. Edit goals to change your target or set zero for a
              rest day.
            </p>
          )}
          {data.trainer?.profile.widget && <QuestSummary t={data.trainer} />}
          <div className="jBanner">
            <div className="jProgress">
              <div>
                <h2>{formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
                <button onClick={() => open({ view: 'goals' })}>Edit goals</button>
              </div>
              <strong>{duration(schedule.done)} studied</strong>{' '}
              {schedule.goal ? 'of ' + minutes(schedule.goal) : '· Rest day'}
              <div
                className="jMeter"
                role="progressbar"
                aria-label="Daily goal"
                aria-valuenow={progress.percent}
                aria-valuetext={
                  schedule.goal ? duration(schedule.done) + ' of ' + minutes(schedule.goal) : 'Rest day'
                }
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <i key={i} className={i < progress.blocks ? 'green' : ''} />
                ))}
              </div>
              <small>
                {minutes(Math.ceil(schedule.planned / 60000))} planned left · {studied} of {current.length}{' '}
                tasks complete
              </small>
            </div>
            <Postcard id={data.garden.partner ?? data.collection.equipped} />
          </div>
          {schedule.over > 0 && !!plan.length && (
            <div className="jNotice">
              <Glyph icon="Leaf" size={22} />
              <span>
                {schedule.goal
                  ? minutes(schedule.over) + ' over today’s goal with planned work.'
                  : 'You have study planned on a rest day.'}
              </span>
              <button onClick={() => open({ view: 'schedule', tasks: plan })}>Reschedule</button>
            </div>
          )}
          {!all && !!p.tasks.length && (
            <div className="jBlock topThree">
              <h3>
                <Glyph icon="Star" size={26} />
                Today’s Top 3 <small>Choose your focus</small>
              </h3>
              {pinned.map((t, i) => row(t, i, pinned, true))}
              {pinned.length < 3 && (
                <p className="jEmpty">
                  Select ☆ beside a task to pin it here. {3 - pinned.length} spaces left.
                </p>
              )}
            </div>
          )}
          {!!p.tasks.length && filters}
          {!!p.tasks.length &&
            !filterList(
              all
                ? p.tasks
                : [...groups.late, ...groups.due, ...groups.free, ...groups.done].filter(
                    (t) => t.status === 'Completed' || !pinned.includes(t),
                  ),
            ).length && (
              <div className="jEmpty" role="status">
                {filter || priority || deadline || max
                  ? 'No matching tasks · Try fewer filters.'
                  : 'No more tasks for today. See All tasks for other dates.'}
                {!!(filter || priority || deadline || max) && (
                  <button
                    onClick={() => {
                      filterBy('')
                      priorityBy('')
                      setDeadline('')
                      setMax('')
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          {all ? (
            <>
              {group('Open tasks', p.tasks.filter(activeTask))}
              {group(
                'Completed',
                p.tasks.filter((t) => t.status === 'Completed'),
                true,
              )}
              {group(
                'Archived',
                p.tasks.filter((t) => t.status === 'Archived'),
                true,
              )}
            </>
          ) : (
            <>
              {group('Overdue & carried forward', groups.late)}
              {group(
                'Scheduled for today',
                groups.due.filter((t) => t.scheduled === today),
              )}
              {group(
                'Due today',
                groups.due.filter((t) => t.scheduled !== today),
              )}
              {group('Unscheduled', groups.free)}
              {group('Completed today', groups.done, true)}
            </>
          )}
          {!p.tasks.length && (
            <div className="jEmpty">
              Add your first task above or visit Subjects for an optional IB starter list.
            </div>
          )}
        </>
      )}
      {tab === 'Subjects' && (
        <>
          <div className="jToolbar">
            <button className="jGo" onClick={() => open({ view: 'subject' })}>
              + Subject
            </button>
            <button
              onClick={() => {
                edit({ op: 'template' })
                toggle(false)
              }}
            >
              Add IB starter list
            </button>
            <button onClick={() => toggle(!showArchived)}>
              {showArchived ? 'Active subjects' : 'Archived subjects'}
            </button>
          </div>
          <small>The IB starter list adds 10 editable subjects. You can rename or archive them.</small>
          <div className="jSubjects">
            <div>
              {tags.map((s, i) => (
                <div className="subjectLine" key={s.id}>
                  <button onClick={() => setSubject(s.id)} aria-pressed={sub?.id === s.id}>
                    <Glyph icon={s.icon} colour={s.colour} />
                    <span>
                      {s.name}
                      <small>{duration(p.actual[s.id] ?? 0)} studied</small>
                    </span>
                  </button>
                  <div className="jOrder">
                    <button
                      disabled={i === 0}
                      aria-label="Move subject up"
                      title="Move up"
                      onClick={() => move(s.id, 'subject', -1, tags[i - 1].id)}
                    >
                      ▲
                    </button>
                    <button
                      disabled={i === tags.length - 1}
                      aria-label="Move subject down"
                      title="Move down"
                      onClick={() => move(s.id, 'subject', 1, tags[i + 1].id)}
                    >
                      ▼
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {sub ? (
              <div>
                <div className="jSubjectHead" style={{ borderColor: sub.colour }}>
                  <Glyph icon={sub.icon} colour={sub.colour} size={56} />
                  <div>
                    <h2>{sub.name}</h2>
                    <small>
                      {[sub.level, sub.short, duration(p.actual[sub.id] ?? 0) + ' studied']
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </div>
                </div>
                <div className="jToolbar">
                  {!sub.archived && (
                    <button className="jGo" disabled={blocked} onClick={() => open({ view: 'focus', sub })}>
                      Start Focus
                    </button>
                  )}
                  <button onClick={() => open({ view: 'subject', sub })}>Edit</button>
                  <button onClick={() => open({ view: 'archive', sub })}>
                    {sub.archived ? 'Restore' : 'Archive'}
                  </button>
                </div>
                {!sub.archived && quick}
                <div className="jBlock compactRows">
                  <h3>Associated tasks</h3>
                  {rows(p.tasks.filter((t) => t.subject === sub.id && t.status !== 'Archived'))}
                </div>
              </div>
            ) : (
              <p className="jEmpty">
                {showArchived
                  ? 'No archived subjects.'
                  : 'Choose + Subject to start from scratch, or add the editable IB list.'}
              </p>
            )}
          </div>
        </>
      )}
      {tab === 'Upcoming' && (
        <>
          <div className="jToolbar">
            <button aria-pressed={!grid} onClick={() => setGrid(false)}>
              Agenda
            </button>
            <button aria-pressed={grid} onClick={() => setGrid(true)}>
              Calendar
            </button>
            {['Today', 'Tomorrow', 'This week', 'Next week'].map((x, i) => (
              <button
                key={x}
                onClick={() => select([today, shift(today, 1), monday(today), shift(monday(today), 7)][i])}
              >
                {x}
              </button>
            ))}
            <input
              aria-label="Selected date"
              type="date"
              min="1900-01-01"
              max="9998-12-31"
              value={selected}
              onChange={(e) => {
                if (validDay(e.target.value)) select(e.target.value)
              }}
            />
          </div>
          <div className={grid ? 'jCalendar' : ''}>
            {grid && (
              <div>
                <div className="jMonth">
                  <button aria-label="Previous month" onClick={() => select(month(selected, -1))}>
                    ‹
                  </button>
                  <h2>{formatDay(selected, { month: 'long', year: 'numeric' })}</h2>
                  <button aria-label="Next month" onClick={() => select(month(selected, 1))}>
                    ›
                  </button>
                </div>
                <div>
                  {formatDay(selected)} · {listFor(selected).length} tasks below
                </div>
                <div className="jGrid">
                  {weekdays.map((x) => (
                    <b key={x}>{x}</b>
                  ))}
                  {page.map((d) => {
                    const entries = listFor(d),
                      load = workload(p, d)
                    return (
                      <button
                        key={d}
                        className={
                          (first(d) !== first(selected) ? 'outside ' : '') + (d === today ? 'now' : '')
                        }
                        aria-label={formatDay(d) + ' · ' + entries.length + ' tasks'}
                        aria-pressed={d === selected}
                        onClick={() => select(d)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault()
                          const id = e.dataTransfer.getData('application/x-pokefocus-task')
                          if (id) {
                            edit({ op: 'schedule', ids: [id], date: d })
                            select(d)
                          }
                        }}
                      >
                        <span>{+d.slice(-2)}</span>
                        <small>{load.planned ? minutes(Math.ceil(load.planned / 60000)) : ''}</small>
                        <div>
                          {entries.slice(0, 4).map((t) => (
                            <i
                              key={t.id}
                              title={t.title}
                              style={{
                                color: p.subjects.find((x) => x.id === t.subject)?.colour ?? '#755438',
                              }}
                            >
                              {t.status === 'Completed' ? '✓' : t.due === d ? '◆' : '■'}
                            </i>
                          ))}
                          {entries.length > 4 && '+'}
                        </div>
                      </button>
                    )
                  })}
                </div>
                <p className="jLegend">■ Study day　 ◆ Deadline　 ✓ Completed</p>
              </div>
            )}
            <div className={grid ? 'compactRows' : ''}>
              {quick}
              {feedback && (
                <div className="jToast" role="status">
                  {feedback}
                </div>
              )}
              {!grid && p.tasks.some((t) => overdue(t, now)) && (
                <div className="jBlock">
                  <h3>Overdue</h3>
                  {rows(p.tasks.filter((t) => overdue(t, now)))}
                </div>
              )}
              {(grid ? [selected] : agendaDays).map((d) => (
                <div className="jBlock" key={d}>
                  {dayHeading(d)}
                  {rows(listFor(d), d)}
                  {!listFor(d).length && <p className="jEmpty">A clear page. Add a task above.</p>}
                </div>
              ))}
              {!grid && (
                <button
                  onClick={() => {
                    select(shift(selected, 31))
                    root.current?.scrollTo(0, 0)
                  }}
                >
                  Next 31 days →
                </button>
              )}
            </div>
          </div>
        </>
      )}
      {demo && (
        <div className="jFooter">
          <label>
            <input
              type="checkbox"
              checked={p.privateTitles}
              onChange={(e) => edit({ op: 'privacy', hide: e.target.checked })}
            />{' '}
            Hide task names in the desktop bubble
          </label>
        </div>
      )}

      {dialog?.view === 'task' && (
        <TaskForm
          {...props}
          task={taskDialog}
          seed={dialog.seed}
          edit={(e) => {
            edit(e)
            type('')
          }}
        />
      )}
      {dialog?.view === 'subject' && <SubjectForm {...props} subject={dialog.sub} />}
      {dialog?.view === 'focus' && (
        <FocusForm {...props} task={taskDialog} subject={dialog.sub} start={start} />
      )}
      {dialog?.view === 'goals' && <GoalsForm {...props} />}
      {dialog?.view === 'schedule' && <ScheduleForm {...props} tasks={dialog.tasks ?? []} />}
      {dialog?.view === 'reflect' && dialog.item && (
        <ReflectionForm {...props} item={dialog.item} again={(task) => open({ view: 'focus', task })} />
      )}
      {dialog?.view === 'menu' && taskDialog && (
        <Sheet title="Task actions" close={close}>
          <div className="jActions">
            <h3>{taskDialog.title}</h3>
            <button onClick={() => open({ view: 'task', task: taskDialog })}>Edit</button>
            <button
              onClick={() => {
                edit({ op: 'duplicate', id: taskDialog.id })
                close()
              }}
            >
              Duplicate
            </button>
            <button
              disabled={idx <= 0}
              onClick={() => {
                move(taskDialog.id, 'task', -1, dialog.tasks![idx - 1].id)
                close()
              }}
            >
              Move up
            </button>
            <button
              disabled={idx < 0 || idx === dialog.tasks!.length - 1}
              onClick={() => {
                move(taskDialog.id, 'task', 1, dialog.tasks![idx + 1].id)
                close()
              }}
            >
              Move down
            </button>
            <button
              disabled={!activeTask(taskDialog)}
              onClick={() => open({ view: 'schedule', tasks: [taskDialog] })}
            >
              Reschedule
            </button>
            <button
              onClick={() => {
                edit({ op: 'archive', id: taskDialog.id })
                close()
              }}
            >
              {taskDialog.status === 'Archived' ? 'Restore' : 'Archive'}
            </button>
            <button className="jDanger" onClick={() => open({ view: 'delete', task: taskDialog })}>
              Delete…
            </button>
          </div>
        </Sheet>
      )}
      {dialog?.view === 'delete' && taskDialog && (
        <Sheet title="Delete task?" close={close}>
          <p>{taskDialog.title}</p>
          <p>
            Remove this task permanently? Logged time stays in your study records.{' '}
            {taskDialog.series === taskDialog.id && 'Untouched future repeats will stop.'}
          </p>
          <div className="paperActions">
            <button onClick={close}>Cancel</button>
            <button
              className="jDanger"
              onClick={() => {
                edit({ op: 'delete', id: taskDialog.id })
                close()
              }}
            >
              Delete task
            </button>
          </div>
        </Sheet>
      )}
      {dialog?.view === 'archive' && dialog.sub && (
        <Sheet title={dialog.sub.archived ? 'Restore subject?' : 'Archive subject?'} close={close}>
          <p>Tasks and past sessions for {dialog.sub.name} stay in your records.</p>
          <div className="paperActions">
            <button onClick={close}>Cancel</button>
            <button
              onClick={() => {
                edit({ op: 'archiveSubject', id: dialog.sub!.id })
                close()
              }}
            >
              Confirm
            </button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
