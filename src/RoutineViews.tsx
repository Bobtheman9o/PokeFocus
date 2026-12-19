import { useEffect, useRef, useState } from 'react'
import { clock, copyRoutine, kinds, totalMinutes, validRoutine, type Phase, type Routine } from './routines'
import { initial, read, type Snapshot } from './session'
import { Garden } from './Garden'

const { send } = window.companion
const focus = (): Phase => ({ kind: 'Focus', name: 'Focus', minutes: 25 })
export function RoutinePicker({
  data,
  open,
  phaseIndex,
}: {
  data: Snapshot
  open: (r: Routine) => void
  phaseIndex: number
}) {
  const [confirm, ask] = useState(false)
  useEffect(() => {
    ask(false)
  }, [data.active])
  const {
    library,
    active,
    session: { routine: r },
  } = data
  function create() {
    open({ id: crypto.randomUUID(), name: '', phases: [focus()] })
  }
  if (!r)
    return (
      <div className="empty">
        <strong>Plan your first routine</strong>
        <p>Choose your phases and set how long each lasts.</p>
        <button onClick={create}>+ New routine</button>
      </div>
    )
  if (confirm && !active)
    return (
      <div
        className="confirmDelete"
        role="alert"
        onKeyDown={(e) => {
          if (e.key === 'Escape') ask(false)
        }}
      >
        <div>Delete “{r.name}”?</div>
        <div className="group">
          <button
            className="end"
            onClick={() => {
              ask(false)
              send({ type: 'deleteRoutine', value: r.id })
            }}
          >
            Delete routine
          </button>
          <button autoFocus onClick={() => ask(false)}>
            Cancel
          </button>
        </div>
      </div>
    )
  return (
    <div className="routinePicker">
      <div className="row">
        <label htmlFor="routine">Routine</label>
        <select
          id="routine"
          disabled={active}
          value={r.id}
          onChange={(e) => send({ type: 'selectRoutine', value: e.target.value })}
        >
          {library.routines.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      {active ? (
        <div className="phaseStrip" aria-label="Routine plan">
          {r.phases.map((p, i) => (
            <span
              key={i}
              title={p.name + ' · ' + p.minutes + ' min'}
              data-kind={p.kind}
              aria-current={i === phaseIndex ? 'step' : undefined}
            >
              {i < phaseIndex ? '✓ ' : ''}
              {p.minutes}m
            </span>
          ))}
        </div>
      ) : (
        <>
          <div className="planHint">
            <strong>{totalMinutes(r)} min total</strong> ·{' '}
            {r.phases.map((p) => p.name + ' ' + p.minutes + 'm').join(' → ')}
          </div>
          <div className="group routineActions">
            <button onClick={create}>+ New</button>
            <button onClick={() => open(r)}>Edit</button>
            <button
              onClick={() => open({ ...r, id: crypto.randomUUID(), name: r.name.slice(0, 55) + ' copy' })}
            >
              Duplicate
            </button>
            <button onClick={() => ask(true)}>Delete</button>
          </div>
        </>
      )}
    </div>
  )
}

type Row = Phase & { key: string }
const row = (p: Phase): Row => ({ ...p, key: crypto.randomUUID() })
export function Editor({ data, draft, close }: { data: Snapshot; draft: Routine; close: () => void }) {
  const [name, rename] = useState(draft.name)
  const [rows, set] = useState(() => draft.phases.map(row))
  const [submitted, submit] = useState<Snapshot | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const editing = data.library.routines.some((p) => p.id === draft.id)
  const routine = { id: draft.id, name, phases: rows }
  const valid = validRoutine(routine)
  function change(i: number, values: Partial<Phase>) {
    set(rows.map((p, j) => (i === j ? { ...p, ...values } : p)))
  }
  function focusRow(index: number) {
    requestAnimationFrame(() => {
      const input = list.current?.querySelectorAll<HTMLInputElement>('.phaseName')[index]
      input?.focus()
      input?.select()
    })
  }
  function move(i: number, delta: number) {
    const changed = [...rows]
    changed.splice(i + delta, 0, ...changed.splice(i, 1))
    set(changed)
    focusRow(i + delta)
  }
  useEffect(() => {
    if (!submitted || submitted === data) return
    if (
      !data.error &&
      data.library.routines.some(
        (r) => r.id === draft.id && JSON.stringify(r) === JSON.stringify(copyRoutine(routine)),
      )
    )
      close()
    else submit(null)
  }, [submitted, data])
  return (
    <section className="editor">
      <div className="viewTitle">
        <h2>{editing ? 'Edit routine' : 'New routine'}</h2>
        <span>
          {rows.length} {rows.length === 1 ? 'phase' : 'phases'}
        </span>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid && !submitted) {
            submit(data)
            send({ type: 'saveRoutine', value: copyRoutine(routine) })
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
      >
        <label className="nameLabel">
          Routine name
          <input
            required
            autoFocus
            value={name}
            onFocus={(e) => e.target.select()}
            maxLength={60}
            placeholder="e.g. Morning study"
            onChange={(e) => rename(e.target.value)}
          />
        </label>
        <div className="phaseList" ref={list}>
          {rows.map((p, i) => (
            <div
              className="phaseEdit"
              onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' })}
              key={p.key}
              data-kind={p.kind}
            >
              <div className="phaseTop">
                <span className="lapNumber">{i + 1}</span>
                <select
                  aria-label={'Type for phase ' + (i + 1)}
                  value={p.kind}
                  onChange={(e) => {
                    const kind = e.target.value as Phase['kind']
                    change(i, { kind, name: p.name === p.kind ? kind : p.name })
                  }}
                >
                  {kinds.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!i}
                  aria-label={'Move phase ' + (i + 1) + ' up'}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={i === rows.length - 1}
                  aria-label={'Move phase ' + (i + 1) + ' down'}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={'Remove phase ' + (i + 1)}
                  onClick={() => {
                    set(rows.filter((v) => v.key !== p.key))
                    focusRow(Math.min(i, rows.length - 2))
                  }}
                >
                  ×
                </button>
              </div>
              <div className="phaseFields">
                <input
                  className="phaseName"
                  aria-label={'Name for phase ' + (i + 1)}
                  placeholder="Phase name"
                  required
                  maxLength={60}
                  value={p.name}
                  onChange={(e) => change(i, { name: e.target.value })}
                />
                <label>
                  <input
                    aria-label={'Minutes for phase ' + (i + 1)}
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    required
                    value={p.minutes || ''}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => {
                      if (/^\d*$/.test(e.target.value)) change(i, { minutes: +e.target.value })
                    }}
                  />{' '}
                  min
                </label>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="addPhase"
          onClick={() => {
            set([
              ...rows,
              row(rows.at(-1)?.kind === 'Focus' ? { kind: 'Break', name: 'Break', minutes: 5 } : focus()),
            ])
            focusRow(rows.length)
          }}
        >
          + Add phase
        </button>
        <div className="editorFoot">
          <div className="editorHelp">
            <span>
              {!rows.length
                ? 'Add a phase'
                : !name.trim() || rows.some((p) => !p.name.trim())
                  ? 'Fill in every name'
                  : '1–180 min per phase'}
            </span>
            <strong aria-live="polite">{totalMinutes(routine)} min total</strong>
          </div>
          <div className="controls">
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button className="primary" type="submit" disabled={!valid || !!submitted}>
              Save
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

export function PhaseLine({ routine: r, time: t }: { routine: Routine; time: ReturnType<typeof read> }) {
  const p = r.phases[t.phaseIndex]
  const next = r.phases[t.phaseIndex + 1]
  return (
    <div className="phaseLine" key={t.phaseIndex} data-kind={p.kind}>
      <div aria-live="polite">
        <strong title={p.name}>{t.complete ? 'Routine complete!' : p.name}</strong>
        <span>
          {t.phaseIndex + 1} / {r.phases.length}
        </span>
      </div>
      <div>
        <span>{t.complete ? 'All phases finished' : next ? 'Next · ' + next.name : 'Final phase'}</span>
        <span>{clock(t.totalRemaining)} total left</span>
      </div>
    </div>
  )
}

export function Recovery({ data }: { data: Snapshot }) {
  const { session: s } = data
  const t = read(s, 0)
  return (
    <section className="recovery">
      <Garden session={initial(s.monitor)} garden={data.garden} />
      <h2>Welcome back!</h2>
      <p>Your session is paused.</p>
      <h3>{s.routine?.name ?? 'Single timer'}</h3>
      {s.routine && <PhaseLine routine={s.routine} time={t} />}
      <div className="timer">
        <time>{clock(t.remaining)}</time>
      </div>
      <p>left in this {s.routine ? 'phase' : 'timer'}</p>
      <div className="controls">
        <button className="primary" onClick={() => send({ type: 'recover' })}>
          Resume
        </button>
        <button onClick={() => send({ type: 'discard' })}>Discard</button>
      </div>
      <p>
        Discard ends this session. Study time and XP stay in History and Trainer. No study berries,
        friendship or egg progress.
      </p>
    </section>
  )
}
