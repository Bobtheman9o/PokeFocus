import { useEffect, useRef, useState, type ReactNode } from 'react'
import { totalMinutes } from './routines'
import { species } from './collection'
import { busy } from './rewards'
import {
  day,
  shift,
  weekdays,
  icons,
  colours,
  priorities,
  statuses,
  repeats,
  outcomes,
  duration,
  blankTask,
  blankSubject,
  focusDefaults,
  type JournalEdit,
  type Planner,
  type Task,
  type TaskFields,
  type SubjectFields,
  type Subject,
  type Reflection,
  type Focus,
} from './planner'
import type { Snapshot } from './session'
import { Glyph } from './JournalArt'

export type BookProps = { data: Snapshot; p: Planner; edit: (e: JournalEdit) => void; close: () => void }
export function Sheet({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    const opener = document.activeElement
    el.showModal()
    const first = el.querySelector<HTMLElement>('[data-first]')
    first?.focus()
    if (first instanceof HTMLInputElement && first.type === 'text') {
      first.setSelectionRange(0, 0)
      first.scrollLeft = 0
    }
    el.scrollTop = 0
    return () => {
      el.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      aria-label={title}
      className="paper"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="paperHead">
        <Glyph icon="Pencil" size={27} />
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}
function RoutineSelect({
  data,
  value,
  onChange,
  empty,
}: {
  data: Snapshot
  value: string
  onChange: (id: string) => void
  empty: string
}) {
  const options = data.library.routines
  return (
    <select
      value={options.some((x) => x.id === value) ? value : ''}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{empty}</option>
      {options.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name}
        </option>
      ))}
    </select>
  )
}
function PartnerSelect({
  data,
  value,
  onChange,
  optional,
}: {
  data: Snapshot
  value: string
  onChange: (id: string) => void
  optional?: boolean
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {optional && <option value="">Equipped companion</option>}
      {species
        .filter((c) => data.planningDemo || data.collection.friends.some((f) => f.id === c.id))
        .map((c) => (
          <option key={c.id} value={c.id}>
            {data.collection.friends.find((f) => f.id === c.id)?.nickname || c.name}
          </option>
        ))}
    </select>
  )
}
function Actions({ close, label }: { close: () => void; label: string }) {
  return (
    <div className="paperActions">
      <button type="button" onClick={close}>
        Cancel
      </button>
      <button className="jGo">{label}</button>
    </div>
  )
}
export function SubjectForm({ data, p, edit, close, subject }: BookProps & { subject?: Subject }) {
  const [s, set] = useState<SubjectFields>(subject ?? blankSubject(p.subjects.length))
  const change = (x: Partial<SubjectFields>) => set({ ...s, ...x })
  return (
    <Sheet title={subject ? 'Edit subject' : 'New subject'} close={close}>
      <form
        className="jForm"
        onSubmit={(e) => {
          e.preventDefault()
          if (!s.name.trim()) return
          edit({ op: 'subject', id: subject?.id ?? '', fields: s })
          close()
        }}
      >
        <label className="whole">
          Subject name
          <input
            data-first
            required
            maxLength={80}
            value={s.name}
            onChange={(e) => change({ name: e.target.value })}
            placeholder="Physics SL"
          />
        </label>
        <label>
          Short name
          <input
            maxLength={22}
            placeholder="Physics"
            value={s.short}
            onChange={(e) => change({ short: e.target.value })}
          />
        </label>
        <label>
          Qualification or level
          <input
            maxLength={50}
            placeholder="IB Standard Level"
            value={s.level}
            onChange={(e) => change({ level: e.target.value })}
          />
        </label>
        <details className="whole">
          <summary>Colour and icon</summary>
          <div className="whole jSwatches">
            {colours.map((c) => (
              <button
                type="button"
                key={c}
                aria-pressed={c === s.colour}
                aria-label={'Colour ' + c}
                style={{ background: c }}
                onClick={() => change({ colour: c })}
              />
            ))}
            <input
              aria-label="Custom colour"
              type="color"
              value={s.colour}
              onChange={(e) => change({ colour: e.target.value })}
            />
          </div>
          <div className="whole jIcons">
            {icons.map((icon) => (
              <button
                type="button"
                key={icon}
                aria-label={icon}
                title={icon}
                aria-pressed={s.icon === icon}
                onClick={() => change({ icon })}
              >
                <Glyph icon={icon} colour={s.colour} />
              </button>
            ))}
          </div>
        </details>
        <label>
          Preferred routine
          <RoutineSelect
            data={data}
            value={s.routine}
            empty="Use current plan"
            onChange={(routine) => change({ routine })}
          />
        </label>
        <label>
          Companion
          <PartnerSelect
            data={data}
            value={s.partner}
            optional
            onChange={(partner) => change({ partner })}
          />
        </label>
        <Actions label="Save subject" close={close} />
      </form>
    </Sheet>
  )
}
export function TaskForm({
  data,
  p,
  edit,
  close,
  task,
  seed,
}: BookProps & { task?: Task; seed?: Partial<TaskFields> }) {
  const [t, set] = useState<TaskFields>(task ?? { ...blankTask(), ...seed })
  const [check, tick] = useState('')
  const change = (x: Partial<TaskFields>) => set({ ...t, ...x })
  const child = !!(task?.series && task.series !== task.id)
  function save() {
    if (!t.title.trim() || (t.repeat === 'Custom' && !t.days.length)) return
    const subtasks = t.subtasks.filter((x) => x.title.trim())
    if (check.trim()) subtasks.push({ title: check.trim(), done: false })
    edit({ op: 'task', id: task?.id ?? '', fields: { ...t, subtasks } })
    close()
  }
  return (
    <Sheet title={task ? 'Edit task' : 'New task'} close={close}>
      <form
        className="jForm"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label className="whole">
          Task title
          <input
            data-first
            value={t.title}
            maxLength={180}
            required
            placeholder="What would you like to study?"
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
        <label>
          Subject
          <select value={t.subject} onChange={(e) => change({ subject: e.target.value })}>
            <option value="">No subject</option>
            {p.subjects
              .filter((s) => !s.archived || s.id === t.subject)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Estimate in minutes
          <input
            type="number"
            min={0}
            max={100000}
            value={t.estimate || ''}
            placeholder="No estimate"
            onChange={(e) => change({ estimate: +e.target.value })}
          />
        </label>
        <label>
          Priority
          <select
            value={t.priority}
            onChange={(e) => change({ priority: e.target.value as TaskFields['priority'] })}
          >
            {priorities.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            value={t.status}
            onChange={(e) => change({ status: e.target.value as TaskFields['status'] })}
          >
            {statuses.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Study on
          <input
            type="date"
            min="1900-01-01"
            max="9998-12-31"
            value={t.scheduled}
            onChange={(e) => change({ scheduled: e.target.value })}
          />
        </label>
        <label>
          Repeat
          <select
            disabled={child}
            value={t.repeat}
            onChange={(e) => change({ repeat: e.target.value as TaskFields['repeat'] })}
          >
            {repeats.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <small>
          {child
            ? 'This edit applies to one occurrence.'
            : t.repeat === 'Never'
              ? 'Your study date and deadline are independent.'
              : 'The first study date starts this series. Future untouched occurrences follow this rule.'}
        </small>
        {t.repeat === 'Custom' && (
          <div className="whole jWeek">
            {weekdays.map((w, i) => (
              <button
                type="button"
                key={w}
                disabled={child}
                aria-pressed={t.days.includes(i)}
                onClick={() =>
                  change({ days: t.days.includes(i) ? t.days.filter((d) => d !== i) : [...t.days, i] })
                }
              >
                {w}
              </button>
            ))}
            {!t.days.length && <small>Choose at least one weekday.</small>}
          </div>
        )}
        <label>
          Preferred routine
          <RoutineSelect
            data={data}
            value={t.routine}
            empty="Use subject or current plan"
            onChange={(routine) => change({ routine })}
          />
        </label>
        <label>
          Due date
          <input
            type="date"
            min="1900-01-01"
            max="9998-12-31"
            value={t.due}
            onChange={(e) => change({ due: e.target.value, time: e.target.value ? t.time : '' })}
          />
        </label>
        <label>
          Due time
          <input
            type="time"
            value={t.time}
            disabled={!t.due}
            onChange={(e) => change({ time: e.target.value })}
          />
        </label>
        <label className="whole">
          Description
          <textarea
            rows={2}
            maxLength={2400}
            placeholder="Notes, links or a page number"
            value={t.description}
            onChange={(e) => change({ description: e.target.value })}
          />
        </label>
        <div className="whole jSubs">
          {t.subtasks.map((a, i) => (
            <div key={i}>
              <input
                aria-label="Subtask done"
                type="checkbox"
                checked={a.done}
                onChange={() =>
                  change({ subtasks: t.subtasks.map((x, j) => (i === j ? { ...a, done: !a.done } : x)) })
                }
              />
              <input
                aria-label="Subtask"
                maxLength={180}
                value={a.title}
                onChange={(e) =>
                  change({
                    subtasks: t.subtasks.map((x, j) => (i === j ? { ...a, title: e.target.value } : x)),
                  })
                }
              />
              <button
                type="button"
                aria-label="Remove subtask"
                onClick={() => change({ subtasks: t.subtasks.filter((_, j) => i !== j) })}
              >
                ×
              </button>
            </div>
          ))}
          {t.subtasks.length < 100 && (
            <div>
              <input
                value={check}
                maxLength={180}
                onChange={(e) => tick(e.target.value)}
                placeholder="Add a subtask"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    e.currentTarget.nextElementSibling?.dispatchEvent(
                      new MouseEvent('click', { bubbles: true }),
                    )
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (check.trim()) {
                    change({ subtasks: [...t.subtasks, { title: check.trim(), done: false }] })
                    tick('')
                  }
                }}
              >
                + Add
              </button>
            </div>
          )}
        </div>
        {task && (
          <small className="whole">
            Studied {duration(p.actual[task.id] ?? 0)} · Created{' '}
            {new Date(task.created).toLocaleDateString()}{' '}
            {task.completed && ' · Finished ' + new Date(task.completed).toLocaleDateString()}
          </small>
        )}
        <Actions label="Save task" close={close} />
      </form>
    </Sheet>
  )
}
export function FocusForm({
  data,
  p,
  close,
  task,
  subject,
  start,
}: BookProps & { task?: Task; subject?: Subject; start: (f: Focus) => void }) {
  const [f, set] = useState(() =>
    focusDefaults(p, data.library, data.collection.equipped, task, subject?.id),
  )
  const routine = data.library.routines.find((r) => r.id === f.routine)
  const sub = p.subjects.find((x) => x.id === f.subject)
  return (
    <Sheet title={task?.status === 'Completed' ? 'Study again' : 'Start Focus'} close={close}>
      <form
        className="jForm"
        onSubmit={(e) => {
          e.preventDefault()
          start(f)
        }}
      >
        <div className="whole focusTitle">
          <Glyph icon={sub?.icon} colour={sub?.colour} size={42} />
          <div>
            <small>{sub?.name ?? 'Independent study'}</small>
            <h3>{task?.title ?? 'Subject focus'}</h3>
          </div>
        </div>
        {task?.status === 'Completed' && (
          <small className="whole">This task stays complete. Study time will still count.</small>
        )}
        <label className="whole">
          {routine
            ? routine.id === task?.routine
              ? 'Task routine'
              : routine.id === sub?.routine
                ? 'Subject routine'
                : routine.id === data.library.selected && data.library.tab === 'routines'
                  ? 'Current routine'
                  : 'Selected routine'
            : 'Single timer'}{' '}
          ·{' '}
          {data.planningDemo
            ? (routine?.phases.length ?? 1) * 10 + 's'
            : (routine ? totalMinutes(routine) : f.minutes) + ' min'}{' '}
          total {task?.estimate ? ' · Task estimate ' + task.estimate + ' min' : ''}
          <RoutineSelect
            data={data}
            value={f.routine}
            onChange={(routine) => set({ ...f, routine })}
            empty="Single timer"
          />
        </label>
        {routine ? (
          <div className="whole jPhases">
            {routine.phases.map((p, i) => (
              <span key={i}>
                {p.name} · {data.planningDemo ? '10s' : p.minutes + 'm'}
              </span>
            ))}
          </div>
        ) : (
          <label>
            Minutes
            <input
              type="number"
              required
              min={1}
              max={180}
              value={f.minutes || ''}
              onChange={(e) => set({ ...f, minutes: +e.target.value })}
            />
          </label>
        )}
        <label>
          Companion
          <PartnerSelect data={data} value={f.partner} onChange={(partner) => set({ ...f, partner })} />
        </label>
        {data.planningDemo && (
          <small className="whole">Demo · Each phase lasts 10 seconds. No real rewards or history.</small>
        )}
        <Actions label="Start now" close={close} />
      </form>
    </Sheet>
  )
}
export function ReflectionForm({
  item,
  p,
  edit,
  close,
  again,
}: {
  item: Reflection
  p: Planner
  edit: (e: JournalEdit) => void
  close: () => void
  again: (t: Task) => void
}) {
  const [note, set] = useState(''),
    [choice, choose] = useState<(typeof outcomes)[number]>('Made progress')
  const task = p.tasks.find((t) => t.id === item.context.task && t.status !== 'Archived')
  const submit = (result: (typeof outcomes)[number]) => {
    edit({ op: 'reflect', run: item.run, note, result })
    close()
  }
  return (
    <Sheet title="Session complete!" close={close}>
      <div className="jReflect">
        <small>{item.context.name}</small>
        <h3>{item.context.title}</h3>
        <p>
          {duration(item.ms)} study time · {item.berries} study {item.berries === 1 ? 'berry' : 'berries'}{' '}
          earned
        </p>
        <strong>How did it go?</strong>
        <div className="jChoices">
          {outcomes.slice(0, 4).map((x) => (
            <button key={x} aria-pressed={choice === x} onClick={() => choose(x)}>
              {x}
            </button>
          ))}
        </div>
        <small>
          {choice === outcomes[0]
            ? 'Save marks the task complete.'
            : choice === outcomes[1]
              ? 'Records progress without changing task status.'
              : choice === outcomes[2]
                ? 'Records that you need more time. Schedule it separately.'
                : 'Records a distraction. Study time and task status stay unchanged.'}{' '}
          Dismiss keeps your time and note without changing status.
        </small>
        <textarea
          aria-label="Reflection"
          value={note}
          maxLength={600}
          rows={3}
          onChange={(e) => set(e.target.value)}
          placeholder="A short reflection (optional)"
        />
        <div className="paperActions">
          <button onClick={() => submit('Dismissed')}>Dismiss</button>
          {task && choice !== outcomes[0] && (
            <button
              onClick={() => {
                submit(choice)
                again(task)
              }}
            >
              Study again
            </button>
          )}
          <button className="jGo" onClick={() => submit(choice)}>
            Save
          </button>
        </div>
      </div>
    </Sheet>
  )
}
export function ReflectionButton({
  data,
  now,
  open,
}: {
  data: Snapshot
  now: number
  open: (r: Reflection) => void
}) {
  const r = data.planner?.reflections[0]
  if (!r || data.active || busy(data.garden, now) || now - r.ended < 2150) return null
  return (
    <button className="jFinished" onClick={() => open(r)}>
      <Glyph icon="Star" size={23} />
      Reflect · {r.context.title}
    </button>
  )
}
export function GoalsForm({ p, edit, close }: BookProps) {
  const [values, set] = useState([...p.goals])
  const [weekly, customise] = useState(p.weekly?.toString() ?? '')
  return (
    <Sheet title="Daily goals" close={close}>
      <form
        className="jForm"
        onSubmit={(e) => {
          e.preventDefault()
          edit({ op: 'goals', values, weekly: weekly === '' ? null : Number(weekly) })
          close()
        }}
      >
        <p className="whole">Minutes of productive study. Set a day to zero for a rest day.</p>
        {values.map((n, i) => (
          <label key={i}>
            {weekdays[i]}
            {!n && ' · Rest'}
            <input
              type="number"
              min="0"
              max="1440"
              value={n || ''}
              placeholder="Rest"
              onChange={(e) => set(values.map((v, j) => (i === j ? +e.target.value : v)))}
            />
          </label>
        ))}
        <label className="whole">
          Weekly target in minutes
          <input
            type="number"
            min={0}
            max={10080}
            placeholder={'Automatic · ' + values.reduce((a, b) => a + b, 0) + ' minutes'}
            value={weekly}
            onChange={(e) => customise(e.target.value)}
          />
          <small>Leave blank to add the seven daily goals. Changes apply from today.</small>
        </label>
        <Actions label="Save goals" close={close} />
      </form>
    </Sheet>
  )
}
export function ScheduleForm({ tasks, edit, close }: BookProps & { tasks: Task[] }) {
  const [date, set] = useState(shift(day(), 1)),
    [ids, pick] = useState<string[]>(tasks.length === 1 ? [tasks[0].id] : [])
  return (
    <Sheet title="Plan another day" close={close}>
      <form
        className="jForm"
        onSubmit={(e) => {
          e.preventDefault()
          if (ids.length) {
            edit({ op: 'schedule', ids, date })
            close()
          }
        }}
      >
        <label className="whole">
          Study on
          <input
            required
            type="date"
            min="1900-01-01"
            max="9998-12-31"
            value={date}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <small className="whole">Deadlines will stay the same.</small>
        {tasks.map((t) => (
          <label key={t.id} className="whole jPick">
            <input
              type="checkbox"
              checked={ids.includes(t.id)}
              onChange={() => pick(ids.includes(t.id) ? ids.filter((x) => x !== t.id) : [...ids, t.id])}
            />
            {t.title}
          </label>
        ))}
        <Actions label="Reschedule" close={close} />
      </form>
    </Sheet>
  )
}
