import mark from '../packaging/mark.png'
import { UpdateCard, UpdateSettings } from './UpdateViews'
import { shouldNotify } from './updates'
import { WindowsSettings, About } from './WindowsSettings'
import { Sheet } from './JournalForms'
import { consequence } from './touch'
import { duration } from './planner'
import './usability.css'
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { read, styles, type Style, type Pose, type Snapshot } from './session'
import { locate } from './route'
import { DesktopPet } from './DesktopPet'
import { ContactPad, QuickMenu, TouchPanel } from './TouchPanel'
import { busy, desktopMs, tripAge } from './rewards'
import { companion } from './companions'
import { Garden, GardenView } from './Garden'
import { clock, type Routine } from './routines'
import { Editor, PhaseLine, Recovery, RoutinePicker } from './RoutineViews'
import { Viewer } from './Viewer'
import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource/nunito/latin-800.css'
import './panel.css'
import './routines.css'
import './garden.css'
import { Pokedex, CollectionDemo, DiscoveryView } from './Pokedex'
import './collection.css'
import { EnvironmentView, SoundOptions } from './EnvironmentView'
import { defaults, decorations, type Settings } from './environment'
import { useGardenAudio } from './sound'
import './environment.css'

const portable = import.meta.env.MODE === 'portable'
const desktop = location.hash === '#overlay'
const { send, watch } = window.companion
const monitorOf = ({ session, monitors }: Snapshot) =>
  monitors.find((m) => m.id === session.monitor) ?? monitors[0]

import './touch.css'
import './journal.css'
import './statistics.css'
import { StatisticsDemo } from './StatPages'
import { Journal } from './Journal'
import { Trainer, Reward } from './Trainer'
import { ReflectionButton, ReflectionForm, FocusForm } from './JournalForms'
import type { Reflection, Task } from './planner'
const icons = {
  clock:
    'M6 1h4v2h2v1h2v2h1v5h-2v2h-2v2H5v-2H3v-2H1V6h1V4h2V3h2zM4 5v1H3v5h2v1h1v1h4v-1h1v-1h2V6h-1V5h-2V4H6v1zM7 5h2v3h2v2H7z',
  size: 'M1 1h6v2H4v3H2V3H1zm8 0h6v5h-2V3H9zM2 10h2v3h3v2H2zm11 0h2v5H9v-2h4zM6 6h5v5H6z',
  monitor: 'M0 2h16v10H9v1h4v2H3v-2h4v-1H0zm2 2v6h12V4z',
  play: 'M3 1h2v1h2v1h2v1h2v2h2v1h2v2h-2v1h-2v2H9v1H7v1H5v1H3z',
  pause: 'M3 2h4v12H3zm7 0h4v12h-4z',
  reset: 'M1 2h2v3h1V3h2V2h6v2h2v2h1v5h-2v2h-2v1H5v-2H3v-2h3v2h5v-2h2V6h-2V4H6v1H5v1h2v2H1z',
  end: 'M2 2h12v12H2z',
  test: 'M2 3h12v2h1v3h1v6h-3v-1h-2v-2H5v2H3v1H0V8h1V5h1zm2 2v2H2v1h2v2h1V8h2V7H5V5zm7 1v2h2V6z',
  close: 'M2 2h2v2h2v2h4V4h2V2h2v3h-2v2h-2v2h2v2h2v3h-2v-2h-2v-2H6v2H4v2H2v-3h2V9h2V7H4V5H2z',
  min: 'M2 11h12v2H2z',
  star: 'M7 0h2v4h2v2h3v1h2v2h-2v1h-3v2H9v4H7v-4H5v-2H2V9H0V7h2V6h3V4h2z',
}
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <path d={icons[name]} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}
function Ball() {
  return (
    <svg className="ball" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path
        fill="#442f30"
        d="M5 0h6v1h2v1h1v1h1v2h1v6h-1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2v-1H1v-2H0V5h1V3h1V2h1V1h2z"
      />
      <path fill="#f0644d" d="M5 1h6v1h2v1h1v2h1v2h-4V6H9V5H7v1H5v1H1V5h1V3h1V2h2z" />
      <path fill="#bf493d" d="M12 3h2v2h1v2h-4V6h1z" />
      <path
        fill="#fffdf0"
        d="M1 9h4v1h2v1h2v-1h2V9h4v2h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1zM7 7h2v2H7zM4 3h2v1H4v1H3V4h1z"
      />
      <path fill="#d2c4ae" d="M13 9h2v2h-1v2h-1v1h-2v1H5v-1h5v-1h2v-2h1z" />
    </svg>
  )
}
function Duration({ value, disabled }: { value: number; disabled: boolean }) {
  const [draft, set] = useState(String(value))
  useEffect(() => set(String(value)), [value])
  const change = (v: number) => {
    const minutes = Math.min(180, Math.max(1, Math.round(v)))
    set(String(minutes))
    send({ type: 'minutes', value: minutes })
  }
  return (
    <div className="stepper">
      <button
        aria-label="One minute less"
        disabled={disabled || value === 1}
        onClick={() => change(value - 1)}
      >
        −
      </button>
      <div>
        <input
          aria-label="Duration in minutes"
          type="text"
          inputMode="numeric"
          maxLength={3}
          value={draft}
          disabled={disabled}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const text = e.target.value.replace(/\D/g, '')
            set(text)
            if (+text > 0 && +text <= 180) send({ type: 'minutes', value: +text })
          }}
          onBlur={() => change(+draft || value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />{' '}
        min
      </div>
      <button
        aria-label="One minute more"
        disabled={disabled || value === 180}
        onClick={() => change(value + 1)}
      >
        +
      </button>
    </div>
  )
}
function Panel() {
  const lastPrimary = useRef<{ x: number; y: number; time: number } | null>(null)
  const [about, describe] = useState(false)
  const [confirm, ask] = useState<{ end: boolean; run: string; phase: number }>()
  const [reviewed, markReviewed] = useState<string>()
  const [reflection, reflect] = useState<Reflection>()
  const [again, repeat] = useState<Task>()
  const [data, setData] = useState<Snapshot>()
  const [now, setNow] = useState(Date.now)
  const [debug, toggle] = useState(false)
  const [draft, edit] = useState<Routine | null>(null)
  const [viewer, show] = useState(false)
  const [gardenOpen, visit] = useState(false)
  const [dex, browse] = useState(false)
  const [preferences, configure] = useState(false)
  const [touch, setTouch] = useState(false)
  useEffect(
    () =>
      window.companion.visit((where) => {
        if (draft || document.querySelector('dialog[open]')) return
        if (data?.training) send({ type: 'trainer', demo: false, edit: { op: 'close' } })
        else if (data?.journal) send({ type: 'journal', demo: false, open: false })
        configure(where === 'settings')
        visit(where === 'garden')
        browse(false)
        setCustom(false)
        show(false)
        setTouch(false)
        document.querySelector('main')?.scrollTo(0, 0)
      }),
    [data?.training, data?.journal, draft],
  )
  const [custom, setCustom] = useState(false)
  useEffect(() => {
    if (!preferences || touch || custom || about) return
    const back = (event: KeyboardEvent) => {
      if (event.key === 'Escape') configure(false)
    }
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [preferences, touch, custom, about])
  const [demo, setDemo] = useState<Settings | null>(null)
  const [cycle, setCycle] = useState<number>()
  const settings = demo ?? data?.settings ?? defaults
  useGardenAudio(data, settings, cycle)
  useEffect(() => {
    const off = watch((data) => {
      setData(data)
      setNow(Date.now())
    })
    return off
  }, [])
  const ticking =
    data &&
    ((!data.journal && read(data.session, now).running) ||
      busy(data.garden, now) ||
      (!!data.session.mode && debug) ||
      !!data.planner?.reflections.some((r) => now - r.ended < 2300))
  const liveJournal = data?.journal && (data.active || ticking)
  useEffect(() => {
    if (!ticking && !data?.journal) return
    const timer = setInterval(() => setNow(Date.now()), data?.journal ? (liveJournal ? 500 : 15000) : 80)
    return () => clearInterval(timer)
  }, [ticking, data?.journal, liveJournal])
  const phase = data && read(data.session, now).phaseIndex
  useEffect(() => {
    if (confirm && (confirm.run !== data?.runId || confirm.phase !== phase)) ask(undefined)
  }, [phase, data?.runId, confirm])
  useEffect(() => {
    if ((data?.review || data?.runId) && !data.journal) document.querySelector('main')?.scrollTo(0, 0)
  }, [data?.review?.run, data?.journal, data?.runId])
  if (!data) return null
  const { session: s, monitors } = data
  const time = read(s, now)
  const { running, complete, remaining } = time
  const paused = !running && !complete && (data.active || s.bank > 0)
  const review = data.review && reviewed !== data.review.run ? data.review : undefined
  const test = !portable && !!s.mode
  const routines = !test && (data.context ? !!s.routine : data.library.tab === 'routines')
  const returning = !test && complete && (!time.returned || busy(data.garden, now))
  const locked = running || (!test && data.active) || returning
  const inGarden = gardenOpen || data.garden.demo
  function choose(tab: 'timer' | 'routines') {
    visit(false)
    browse(false)
    if (data?.library.tab !== tab) send({ type: 'tab', value: tab })
  }
  const label = running
    ? 'Pause'
    : returning
      ? 'Finishing…'
      : paused
        ? 'Resume'
        : complete
          ? 'Run again'
          : 'Start'
  const progress = complete && !test && !returning ? 0 : time.progress
  const decide = (end: boolean) => {
    if (data.runId) ask({ end, run: data.runId, phase: time.phaseIndex })
    else if (test) send({ type: end ? 'end' : 'reset' })
  }
  const movementControl = (
    <div className="row">
      <label htmlFor="style">
        <Icon name="play" />
        Movement
      </label>
      <select
        id="style"
        disabled={locked || paused}
        value={s.style}
        onChange={(e) => send({ type: 'style', value: e.target.value as Style })}
      >
        {styles.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </div>
  )
  const update = (patch: Partial<Settings>) =>
    send({ type: 'environment', value: { ...data.settings, ...patch } })
  const exitDemo = () => {
    if (data.training) send({ type: 'trainer', demo: true, edit: { op: 'close' } })
    else if (data.journal) send({ type: 'journal', demo: true, open: false })
    else if (data.lab) send({ type: 'lab', value: null })
    else if (data.garden.demo) send({ type: 'demo', action: 'back' })
    else if (data.collection.practice) send({ type: 'practice', action: 'back' })
    else {
      show(false)
      setDemo(null)
      setCycle(undefined)
    }
  }
  const inDemo =
    test && (data.journal || data.lab || data.garden.demo || data.collection.practice || viewer || demo)
  const mode = (value: number) => send({ type: 'mode', value })
  return (
    <main
      data-test={test}
      data-still={settings.reduced}
      className={data.journal ? 'bookOpen' : ''}
      onKeyDownCapture={(e) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLButtonElement)
          e.preventDefault()
      }}
    >
      {confirm && confirm.run === data.runId && confirm.phase === phase && !complete && (
        <Sheet
          title={confirm.end ? 'End session?' : s.routine ? 'Restart phase?' : 'Restart timer?'}
          close={() => ask(undefined)}
        >
          <div className="jReflect">
            <p>{consequence(s, confirm.end)}</p>
            <div className="paperActions">
              <button data-first onClick={() => ask(undefined)}>
                Keep studying
              </button>
              <button
                className="end"
                onClick={() => {
                  send({ type: confirm.end ? 'end' : 'restart', run: confirm.run, phase: confirm.phase })
                  ask(undefined)
                }}
              >
                {confirm.end ? 'End session' : 'Restart'}
              </button>
            </div>
          </div>
        </Sheet>
      )}
      <header>
        <img src={mark} width={32} height={32} alt="" />
        <h1>PokéFocus</h1>
        {test && <small className="testMark">No saves</small>}
        {inDemo && (
          <button className="petButton" onClick={exitDemo}>
            Exit demo
          </button>
        )}
        {!inDemo &&
          !data.journal &&
          !data.lab &&
          !data.recovery &&
          !data.collection.discovery &&
          !demo &&
          !custom &&
          !draft &&
          !viewer &&
          !data.collection.practice &&
          !touch && (
            <button
              className="petButton"
              title={test ? 'Interaction settings' : preferences ? 'Close settings' : 'Settings'}
              onClick={() => (test ? setTouch(true) : configure(!preferences))}
            >
              {test ? 'Pet' : preferences ? 'Done' : 'Settings'}
            </button>
          )}
        <button title="Minimize" aria-label="Minimize" onClick={() => send({ type: 'minimize' })}>
          <Icon name="min" />
        </button>
        <button
          title={data.windows?.close ? 'Close to tray' : 'Quit PokéFocus'}
          aria-label={data.windows?.close ? 'Close to tray' : 'Quit PokéFocus'}
          onClick={() => send({ type: data.windows ? 'closePanel' : 'quit' })}
        >
          <Icon name="close" />
        </button>
      </header>
      {data.error && (
        <div className="saveError" role="alert">
          {data.error}
        </div>
      )}
      {data.trainer?.notice &&
        !data.active &&
        !data.recovery &&
        !data.collection.discovery &&
        !busy(data.garden, now) &&
        (!complete || time.returned) &&
        !custom &&
        !preferences &&
        !touch &&
        !draft &&
        !dex &&
        !reflection &&
        !again &&
        (!data.journal || data.training) &&
        !document.documentElement.hasAttribute('data-minimized') && (
          <Reward key={data.trainer.notice.id} data={data} />
        )}
      {data.recovery ? (
        <Recovery data={data} />
      ) : data.collection.discovery ? (
        <DiscoveryView
          settings={settings}
          discovery={data.collection.discovery}
          practice={data.collection.practice}
        />
      ) : data.training && data.trainer ? (
        <Trainer data={data} />
      ) : !portable && data.statisticsDemo ? (
        <StatisticsDemo now={now} reduced={settings.reduced} />
      ) : data.journal && data.planner ? (
        <Journal data={data} now={now} />
      ) : data.lab || touch ? (
        <TouchPanel data={data} close={() => setTouch(false)} />
      ) : custom || demo ? (
        <EnvironmentView
          data={data}
          settings={settings}
          demo={!!demo}
          change={(value) => (demo ? setDemo(value) : send({ type: 'environment', value }))}
          cycle={cycle}
          setCycle={setCycle}
          close={() => {
            setCustom(false)
            setDemo(null)
            setCycle(undefined)
          }}
        />
      ) : preferences && !test ? (
        <section className="preferences environment">
          <div className="prefHeading">
            <strong>Settings</strong>
            {data.windows ? (
              <button className="aboutButton" onClick={() => describe(true)}>
                About PokéFocus
              </button>
            ) : (
              !portable && (
                <label className="prefDev" title="Show the Test mode button on the timer">
                  <input
                    id="developerMode"
                    type="checkbox"
                    checked={settings.developer}
                    onChange={(e) => update({ developer: e.target.checked })}
                  />{' '}
                  Developer mode
                </label>
              )
            )}
          </div>
          {data.windows && <UpdateSettings info={data.windows} />}
          {data.windows && <WindowsSettings info={data.windows} />}
          {data.windows && about && <About info={data.windows} close={() => describe(false)} />}
          <div className="prefGroup">
            <h2>Sound</h2>
            <SoundOptions settings={settings} update={update} />
            <small>Music controls the garden soundscape.</small>
          </div>
          <div className="prefGroup">
            <h2>Desktop companion</h2>
            {movementControl}
            <div className="group prefLinks">
              <button onClick={() => setTouch(true)}>Interactions ›</button>
              <button onClick={() => setCustom(true)}>Garden ›</button>
            </div>
            <label>
              <input
                type="checkbox"
                checked={settings.reduced}
                onChange={() => update({ reduced: !settings.reduced })}
              />{' '}
              Reduced motion
            </label>
            <label>
              <input
                type="checkbox"
                checked={data.planner?.privateTitles ?? false}
                onChange={(e) =>
                  send({ type: 'plan', demo: false, edit: { op: 'privacy', hide: e.target.checked } })
                }
              />{' '}
              Hide task names in the desktop bubble
            </label>
          </div>
        </section>
      ) : !portable && data.collection.practice ? (
        <CollectionDemo data={data} running={running} remaining={remaining} />
      ) : draft ? (
        <Editor data={data} draft={draft} close={() => edit(null)} />
      ) : !portable && viewer ? (
        <Viewer data={data} close={() => show(false)} />
      ) : (
        <>
          <section className={!test && !inGarden && !dex ? 'focusHome' : ''}>
            {!test && (
              <div className="group modeTabs">
                <button
                  disabled={locked && routines}
                  aria-pressed={!dex && !inGarden && !routines}
                  onClick={() => choose('timer')}
                >
                  Timer
                </button>
                <button
                  disabled={locked && !routines}
                  aria-pressed={!dex && !inGarden && routines}
                  onClick={() => choose('routines')}
                >
                  Routines
                </button>
                <button
                  aria-pressed={inGarden}
                  onClick={() => {
                    browse(false)
                    visit(true)
                  }}
                >
                  Garden
                </button>
                <button
                  aria-pressed={dex}
                  onClick={() => {
                    visit(false)
                    browse(true)
                  }}
                >
                  Pokédex
                </button>
                <button
                  className="jTab"
                  onClick={() => {
                    visit(false)
                    browse(false)
                    send({ type: 'journal', demo: false, open: true })
                  }}
                >
                  Study
                </button>
                <button
                  className="trainerHome"
                  onClick={() => send({ type: 'trainer', demo: false, edit: { op: 'open' } })}
                >
                  Trainer
                </button>
              </div>
            )}
            {review && !dex && !inGarden && (
              <div className="sessionReview" role="status">
                <strong>{review.finished ? 'Session complete' : 'Session ended · saved to History'}</strong>
                <div>{review.title || review.plan}</div>
                {review.title && <small>{review.plan}</small>}
                <div>
                  {duration(review.ms)} study time · {review.studyXp} study XP · {review.berries} study{' '}
                  {review.berries === 1 ? 'berry' : 'berries'}
                </div>
                {review.restarted && <small>Study time includes work before restart.</small>}
                {!!review.bonusXp && (
                  <div>
                    Badges & quests · {review.bonusXp} XP · {review.bonusBerries} bonus{' '}
                    {review.bonusBerries === 1 ? 'berry' : 'berries'}
                  </div>
                )}
                <small>Completed phases · {review.phases.join(' → ') || 'None'}</small>
                <button onClick={() => markReviewed(review.run)}>Done reviewing</button>
              </div>
            )}
            {data.planner && (
              <>
                <ReflectionButton data={data} now={now} open={reflect} />
                {reflection && (
                  <ReflectionForm
                    item={reflection}
                    p={data.planner}
                    close={() => reflect(undefined)}
                    edit={(edit) => send({ type: 'plan', demo: false, edit })}
                    again={repeat}
                  />
                )}
                {again && (
                  <FocusForm
                    data={data}
                    p={data.planner}
                    edit={() => {}}
                    task={again}
                    close={() => repeat(undefined)}
                    start={(value) => {
                      send({ type: 'focus', demo: false, value })
                      repeat(undefined)
                    }}
                  />
                )}
              </>
            )}
            {dex ? (
              <Pokedex
                data={data}
                now={now}
                garden={() => {
                  browse(false)
                  visit(true)
                }}
              />
            ) : inGarden ? (
              <GardenView
                data={data}
                now={now}
                back={() => visit(false)}
                customise={() => setCustom(true)}
              />
            ) : (
              <>
                {review && !returning && (
                  <div className="nextPlan">Next session · {s.routine?.name ?? 'Single timer'}</div>
                )}
                <Garden
                  session={s}
                  garden={data.garden}
                  effect={data.trainer?.look.effect}
                  settings={settings}
                  visit={test ? undefined : () => visit(true)}
                />
                {data.context && (
                  <div className="jContext" style={{ borderColor: data.context.colour || '#ad8a4c' }}>
                    {[data.context.name, data.context.title].filter(Boolean).join(' · ')}
                  </div>
                )}
                {s.routine && (!complete || returning || test) && (
                  <PhaseLine routine={s.routine} time={time} />
                )}
                {(!routines || s.routine) && (
                  <>
                    <div className="timer">
                      <Icon name="star" />
                      <time>
                        {clock(
                          complete && !test && !returning
                            ? (s.routine?.phases[0].minutes ?? s.minutes) * 60
                            : remaining,
                        )}
                      </time>
                      <Icon name="star" />
                    </div>
                    <div
                      className="track"
                      role="progressbar"
                      aria-label="Phase progress"
                      aria-valuenow={Math.round(progress * 100)}
                    >
                      <div style={{ width: progress * 100 + '%' }} />
                      <span style={{ left: progress * 100 + '%' }}>
                        <Ball />
                      </span>
                    </div>
                    <div
                      className="controls"
                      onClickCapture={(e) => {
                        // Start shrinks when the other controls appear under the pointer.
                        const last = lastPrimary.current
                        if (
                          e.detail &&
                          last &&
                          performance.now() - last.time < 450 &&
                          Math.hypot(e.clientX - last.x, e.clientY - last.y) <= 6
                        ) {
                          e.stopPropagation()
                        }
                      }}
                    >
                      <button
                        className="primary"
                        disabled={returning}
                        onClick={(e) => {
                          if (e.detail >= 2) return
                          if (e.detail)
                            lastPrimary.current = { x: e.clientX, y: e.clientY, time: performance.now() }
                          send({
                            type: running ? 'pause' : 'start',
                            run: data.runId,
                            phase: time.phaseIndex,
                          })
                        }}
                      >
                        <Icon name={running ? 'pause' : 'play'} />
                        {label}
                      </button>
                      {(test || (data.active && !complete)) && (
                        <>
                          <button
                            className="restart"
                            disabled={!test && !time.elapsed}
                            onClick={() => decide(false)}
                          >
                            {test ? 'Reset' : s.routine ? 'Restart phase' : 'Restart timer'}
                          </button>
                          <button className="end" onClick={() => decide(true)}>
                            End
                          </button>
                        </>
                      )}
                    </div>
                    <div className="divider" />
                  </>
                )}
                {test ? (
                  <div className="lab">
                    <div className="group labModes" aria-label="Test lap">
                      {[10, 30, 60, 40].map((n) => (
                        <button
                          key={n}
                          aria-pressed={s.mode === n}
                          disabled={running}
                          onClick={() => mode(n)}
                        >
                          {n === 40 ? 'Routine test' : n + 's'}
                        </button>
                      ))}
                    </div>
                    <div className="row">
                      <label htmlFor="seek">Position</label>
                      <input
                        id="seek"
                        type="range"
                        min="0"
                        max="1000"
                        value={Math.min(1000, Math.round((time.totalElapsed / time.totalDuration) * 1000))}
                        onChange={(e) => send({ type: 'seek', value: +e.target.value / 1000 })}
                      />
                    </div>
                    <div className="row">
                      <label htmlFor="pose">Animation</label>
                      <select
                        id="pose"
                        value={s.preview || ''}
                        onChange={(e) => send({ type: 'preview', value: (e.target.value as Pose) || null })}
                      >
                        <option value="">Follow route</option>
                        {companion(data.garden.partner).poses.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="viewers">
                      <button
                        className="openViewer plannerDemo"
                        disabled={running}
                        onClick={() => send({ type: 'journal', demo: true, open: true })}
                      >
                        Study planner demo
                      </button>
                      <button
                        className="openViewer plannerDemo"
                        disabled={running}
                        onClick={() => send({ type: 'journal', demo: true, open: true, statistics: true })}
                      >
                        Statistics demo
                      </button>
                      <button
                        className="openViewer plannerDemo"
                        disabled={running}
                        onClick={() => send({ type: 'trainer', demo: true, edit: { op: 'open' } })}
                      >
                        Progression demo
                      </button>
                      <button className="openViewer" onClick={() => show(true)}>
                        Animation viewer
                      </button>
                      <button
                        className="openViewer"
                        disabled={running}
                        onClick={() => send({ type: 'demo', action: 'open' })}
                      >
                        Garden demo
                      </button>
                      <button
                        className="openViewer"
                        disabled={running}
                        onClick={() => send({ type: 'practice', action: 'open' })}
                      >
                        Collection demo
                      </button>
                      <button
                        className="openViewer"
                        disabled={running}
                        onClick={() => {
                          send({ type: 'end' })
                          setDemo({ ...defaults, enabled: decorations.map((d) => d.id) })
                        }}
                      >
                        Environment demo
                      </button>
                    </div>
                    <div className="debug">
                      <label>
                        <input type="checkbox" checked={debug} onChange={() => toggle(!debug)} /> Show state
                      </label>
                      <button
                        className="tryTouch"
                        disabled={running}
                        onClick={() =>
                          send({
                            type: 'lab',
                            value: {
                              id: data.garden.partner ?? data.collection.equipped,
                              edge: 0,
                              freeze: true,
                              scene: 'Focus',
                            },
                          })
                        }
                      >
                        Interaction demo
                      </button>
                      {debug && (
                        <output>
                          {locate(s, monitorOf(data), now).pose} · {(progress * 100).toFixed(1)}%
                        </output>
                      )}
                    </div>
                  </div>
                ) : routines ? (
                  <RoutinePicker data={data} phaseIndex={time.phaseIndex} open={edit} />
                ) : (
                  <div className="row">
                    <label>
                      <Icon name="clock" />
                      Duration
                    </label>
                    <Duration value={s.minutes} disabled={locked || paused || returning} />
                  </div>
                )}
                {data.windows &&
                !locked &&
                !review &&
                !data.trainer?.notice &&
                !reflection &&
                !again &&
                !confirm &&
                !data.error &&
                !busy(data.garden, now) &&
                shouldNotify(data.windows.updates, now) ? (
                  <UpdateCard u={data.windows.updates} />
                ) : (
                  !test &&
                  !data.active &&
                  !review && (
                    <div className="planHint">
                      Start shows your pet
                      {settings.touch.mode !== 'Ghost' ? ' · Right-click it for controls' : ''}. Link tasks
                      in Study. Earn 1 berry per 5 study minutes in completed sessions. Quests can add
                      extras. Feed Snorlax in Garden.
                    </div>
                  )
                )}
                {test && movementControl}
                <div className="row">
                  <label>
                    <Icon name="size" />
                    Pet size
                  </label>
                  <div className="group">
                    {[1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        aria-pressed={s.size === n}
                        onClick={() => send({ type: 'size', value: n })}
                      >
                        {n}×
                      </button>
                    ))}
                  </div>
                </div>
                <div className="row">
                  <label htmlFor="monitor">
                    <Icon name="monitor" />
                    Monitor
                  </label>
                  <select
                    id="monitor"
                    value={s.monitor}
                    onChange={(e) => send({ type: 'monitor', value: +e.target.value })}
                  >
                    {monitors.map((m) => (
                      <option value={m.id} key={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </section>
          {!dex && !inGarden && (
            <footer>
              <button
                className="switch"
                role="switch"
                aria-checked={s.visible && (!time.returned || tripAge(data.garden.trip, now) < desktopMs)}
                title="Start shows the pet automatically. Toggle its current visibility."
                onClick={() => send({ type: 'visibility' })}
              >
                <i />
                {data.active || returning || test ? 'Desktop pet' : 'Show pet while idle'}
              </button>
              {!portable && !data.windows && (test || settings.developer) && (
                <button
                  className="labToggle"
                  disabled={locked}
                  title={locked ? 'End the session to switch modes' : ''}
                  onClick={() => mode(test ? 0 : 10)}
                >
                  <Icon name={test ? 'clock' : 'test'} />
                  {test
                    ? data.library.tab === 'routines'
                      ? 'Back to routines'
                      : 'Normal timer'
                    : 'Test mode'}
                </button>
              )}
            </footer>
          )}
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  desktop ? (
    <DesktopPet />
  ) : location.hash === '#contact' ? (
    <ContactPad />
  ) : location.hash === '#quick' ? (
    <QuickMenu />
  ) : (
    <Panel />
  ),
)
