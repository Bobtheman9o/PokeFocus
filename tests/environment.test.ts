import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { mkdirSync, mkdtempSync, readdirSync } from 'node:fs'
import { Study } from '../desktop/study'
import { Saves } from '../desktop/storage'
import {
  defaults,
  environment,
  weather,
  daylight,
  times,
  seasons,
  decorations,
  cycleMs,
  unlocked,
  validSettings,
  type Settings,
} from '../src/environment'
import { palette } from '../src/palettes'
import { initial } from '../src/session'
import { gardenFrame } from '../src/gardenFrame'
import { gardenGesture } from '../src/atmosphere'
import { soundLevels } from '../src/sound'
import { companions } from '../src/companions'
import { clearing } from '../src/clearing'
import { egg, nest, nestX, nestY } from '../src/eggArt'
import { ornament } from '../src/decorations'
import { scene, emptyPantry, growth } from '../src/rewards'
import { starter } from '../src/routines'
import { frame } from '../tools/raster'

const all = decorations.map((d) => d.id)
const summer: Settings = { ...defaults, weather: 'Clear', season: 'Summer', time: 'Daytime', enabled: all }
const folder = () => {
  const root = join('.local', 'tests')
  mkdirSync(root, { recursive: true })
  return mkdtempSync(join(root, 'environment-'))
}

test('local clock, seasonal boundaries and smooth midnight-safe ramps including demo day', () => {
  for (const [i, t] of [300, 480, 960, 1140, 1260].entries()) {
    assert.equal(daylight(t - 1).time, times[(i + 4) % 5])
    assert.equal(daylight(t).time, times[i])
    assert.equal(daylight(t).u, 0.5)
    assert.ok(daylight(t - 5).u < daylight(t + 5).u)
    const date = new Date(2026, 6, 6, 0, t)
    assert.equal(environment(defaults, date.getTime()).time, times[i])
    assert.equal(environment(defaults, date.getTime() + 1).time, times[i])
    const noon = new Date(2026, 6, 5, 12).getTime()
    assert.equal(environment(defaults, noon + (t * cycleMs) / 1440, noon).time, times[i])
  }
  assert.deepEqual(daylight(1439.999), daylight(0))
  assert.deepEqual(
    Array.from({ length: 12 }, (_, m) => environment(defaults, new Date(2026, m, 1).getTime()).season),
    [seasons[3], seasons[3], ...seasons.slice(0, 3).flatMap((s) => [s, s, s]), seasons[3]],
  )
})

test('offline weather repeats after restart and rolls in over 16 minutes', () => {
  const s: Settings = { ...summer, weather: 'Auto' }
  let changed = 0
  for (let bucket = 235000; bucket < 235110; bucket++) {
    const t = bucket * 7200000
    const prev = environment(s, t - 1),
      start = environment(s, t),
      half = environment(s, t + 480000),
      after = environment(s, t + 960000)
    assert.equal(prev.key, start.key)
    assert.deepEqual(after, environment(s, t + 960000))
    assert.equal(after.key, environment(s, t + 6000000).key)
    if (prev.weather !== after.weather) changed++
    for (const key of ['cloud', 'snow', 'rain', 'fog'] as const)
      assert.ok(Math.abs((prev[key] + after[key]) / 2 - half[key]) < 0.00001)
  }
  assert.ok(changed > 25)
  for (const w of weather) assert.equal(environment({ ...s, weather: w }, 0).weather, w)
})

test('ornaments unlock at the exact required minute and invalid commands stay out of storage', () => {
  const hours = [1, 3, 5, 10, 15, 25, 40, 60, 100]
  hours.forEach((n, i) => {
    assert.deepEqual(unlocked(n * 60 - 1), decorations.slice(0, i))
    assert.deepEqual(unlocked(n * 60), decorations.slice(0, i + 1))
  })
  assert.ok(validSettings(summer, 6000))
  for (const patch of [
    { enabled: ['pond', 'pond'] },
    { enabled: ['gift'] },
    { season: 'Cloudy' },
    { weather: 'Rain' },
    { time: null },
    { particles: -1 },
    { ambience: 101 },
    { alerts: NaN },
    { effects: 2.1 },
    { audio: 1 },
    { a: 1 },
  ]) {
    assert.ok(!validSettings({ ...summer, ...patch } as Settings, 6000))
  }
  const saves = new Saves(folder(), 1),
    study = new Study(saves)
  study.dispatch({ type: 'environment', value: summer }, 0, [])
  study.dispatch({ type: 'mode', value: 10 }, 0, [])
  study.dispatch({ type: 'environment', value: { ...defaults, weather: 'Snow' } }, 0, [])
  assert.deepEqual(saves.settings(0), defaults)
  saves.close()
})

test('verified v4 history survives v5 and settings persist separately from rewards and partial sessions', () => {
  const dir = folder()
  const old = new Saves(dir, 1)
  const routine = {
    ...starter,
    phases: [
      { kind: 'Preparation' as const, minutes: 5, name: 'prep' },
      { kind: 'Break' as const, minutes: 10, name: 'break' },
      { kind: 'Focus' as const, minutes: 50, name: 'focus' },
      { kind: 'Review' as const, minutes: 5, name: 'review' },
    ],
  }
  old.save(undefined, {
    run: { id: 'full', startedAt: 0 },
    session: { ...initial(1), since: 0, routine },
    now: 70 * 60000,
  })
  old.save(undefined, {
    run: { id: 'part', startedAt: 0 },
    session: { ...initial(1), since: 0, routine },
    now: 23 * 60000,
    end: true,
  })
  const pantry = old.pantry(),
    book = old.collection(),
    library = old.load()
  old.close()
  const legacy = new DatabaseSync(join(dir, 'study.sqlite'))
  legacy.exec('DROP TABLE environment; PRAGMA user_version=4')
  legacy.close()
  const saved = new Saves(dir, 1)
  const backupDir = join(dir, 'backups')
  const backup = new DatabaseSync(
    join(
      backupDir,
      readdirSync(backupDir).find((f) => f.startsWith('migration-'))!,
    ),
    { readOnly: true },
  )
  assert.equal(backup.prepare('pragma quick_check').get()!.quick_check, 'ok')
  assert.equal(backup.prepare('pragma user_version').get()!.user_version, 4)
  backup.close()
  assert.equal(saved.productiveMinutes(), 60)
  const prefs: Settings = { ...summer, enabled: ['flowers'], audio: true, alerts: 36, reduced: true }
  const study = new Study(saved)
  study.dispatch({ type: 'environment', value: prefs }, 100 * 60000, [])
  assert.equal(study.snapshot([]).productiveMinutes, 60)
  saved.close()
  const restarted = new Saves(dir, 1)
  assert.deepEqual(new Study(restarted).snapshot([]).settings, prefs)
  assert.deepEqual(restarted.pantry(), pantry)
  assert.deepEqual(restarted.load(), library)
  assert.deepEqual(restarted.collection(), book)
  restarted.close()
})

test('independent materials for 140 presets, with steady reduced motion at both garden sizes', () => {
  const keys = new Set<string>()
  for (const season of seasons)
    for (const time of times)
      for (const w of weather) {
        const e = environment({ ...summer, time, season, weather: w }, 0)
        const p = palette(e)
        keys.add(JSON.stringify([p.tree, p.sky, p.turf]))
        for (const colors of Object.values(p)) for (const c of colors) assert.match(c, /^[a-f0-9]{6}$/i)
      }
  assert.equal(keys.size, 140)
  for (const wide of [true, false]) {
    const draw = (now: number, reduced: boolean) => {
      const { g, image } = frame(198, wide ? 180 : 76)
      const e = environment({ ...summer, weather: 'Heavy rain', time: 'Night', reduced }, now)
      gardenFrame(g, g, wide)(e, initial(1), scene(), now)
      return image.data
    }
    assert.ok(draw(2900, true).equals(draw(27000, true)))
    assert.ok(!draw(2900, false).equals(draw(27000, false)))
  }
})
test('follow garden chooses sound by weather and night, with silent defaults and background opt out', () => {
  const e = environment({ ...summer, time: 'Night' }, 0)
  assert.equal(soundLevels(summer, e, false).master, 0)
  const on = { ...summer, audio: true }
  assert.ok(soundLevels(on, e, true).crickets > 0)
  assert.equal(soundLevels(on, e, true).birds, 0)
  assert.equal(soundLevels({ ...on, background: false }, e, true).master, 0)
  assert.ok(soundLevels(on, environment({ ...summer, weather: 'Light rain' }, 0), false).rain > 0)
  assert.equal(soundLevels({ ...on, sound: 'Morning birds' }, e, false).birds, 1)
  assert.equal(gardenGesture(e, 3800, true)?.sleep, true)
  assert.equal(gardenGesture({ ...e, life: false }, 3800, true), undefined)
})
test('solid decoration pixels stay clear of all five sizes, seven couriers, meals, the basket and egg', () => {
  const pixels = frame(198, 180)
  const e = environment({ ...summer, time: 'Night' }, 0)
  for (let t = 0; t < 5000; t += 120) {
    nest(pixels.g)
    egg(pixels.g, nestX, nestY, 'Rare', 100, t)
    nest(pixels.g, true)
    for (const eaten of growth) {
      const garden = scene({ ...emptyPantry(), eaten: eaten || 1, berries: 5 })
      clearing(
        pixels.g,
        initial(1),
        { ...garden, meal: { start: 0, before: Math.max(0, eaten - 1), count: 1, rate: 1 } },
        t,
        true,
        e,
      )
    }
    for (const partner of companions) {
      const garden = { ...scene({ ...emptyPantry(), eaten: 360, berries: 10 }), partner: partner.id }
      clearing(pixels.g, initial(1), garden, t, true, e)
      clearing(
        pixels.g,
        initial(1),
        { ...garden, trip: { start: 0, rate: 1, amount: 5, first: 1 } },
        3100 + t / 2,
        true,
        e,
      )
    }
  }
  for (const d of decorations) {
    const mask = frame(198, 180)
    for (let t = 0; t < 5000; t += 110) ornament(mask.g, d.id, d.x, d.y, t, e, palette(e))
    const overlap = []
    for (let i = 0; i < 198 * 180; i++)
      if (mask.image.data[i * 4 + 3] && pixels.image.data[i * 4 + 3])
        overlap.push([i % 198, Math.floor(i / 198)])
    assert.equal(overlap.length, 0, d.id + ' at ' + JSON.stringify(overlap.slice(0, 5)))
  }
})
test('older sound levels survive adding the developer switch and preferences persist after reopening', () => {
  const dir = folder()
  new Saves(dir, 1).close()
  const db = new DatabaseSync(join(dir, 'study.sqlite'))
  const old: Partial<Settings> = { ...defaults, ambience: 64, effects: 11, alerts: 38 }
  delete old.developer
  db.prepare('INSERT OR REPLACE INTO environment VALUES(1,?)').run(JSON.stringify(old))
  db.close()
  const saves = new Saves(dir, 1)
  assert.deepEqual(saves.settings(0), { ...old, developer: false })
  const next = { ...saves.settings(0), developer: true }
  assert(saves.saveSettings(next))
  assert(!saves.saveSettings({ ...next, developer: 1 } as unknown as Settings))
  saves.close()
  const reopened = new Saves(dir, 1)
  assert.deepEqual(reopened.settings(0), next)
  reopened.close()
})

test('Music uses garden ambience and SFX controls taps independently', () => {
  const e = environment(summer, 0)
  const settings = { ...summer, audio: true, ambience: 71, effects: 0 }
  const music = soundLevels(settings, e, false)
  assert.equal(music.master, 0.71)
  assert.equal(music.sfx, 0)
  const taps = soundLevels({ ...settings, ambience: 0, effects: 32 }, e, false)
  assert.equal(taps.master, 0)
  assert.equal(taps.sfx, 0.32)
  assert.equal(soundLevels({ ...settings, audio: false, effects: 100 }, e, false).sfx, 0)
})
