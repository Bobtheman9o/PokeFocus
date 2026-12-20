import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, copyFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { loadOptions, saveOptions, trayState } from '../desktop/windowsState'
import { Study } from '../desktop/study'
import { Saves } from '../desktop/storage'

const screen = [{ id: 1, width: 1920, height: 1080, dpi: 1, name: 'Desk' }]
function folder() {
  const base = join('.local', 'tests')
  mkdirSync(base, { recursive: true })
  return mkdtempSync(join(base, 'portable β '))
}
test('Windows preferences default off, survive a move, and reject malformed files', () => {
  const dir = folder(),
    defaults = { startup: false, close: false, minimise: false }
  assert.deepEqual(loadOptions(dir), defaults)
  const chosen = {
    ...defaults,
    close: true,
    minimise: true,
    x: -300,
    y: 88,
    exe: 'C:\\Study 雪\\PokeFocus.exe',
  }
  saveOptions(dir, chosen)
  assert.deepEqual(loadOptions(dir), chosen)
  saveOptions(dir, { ...chosen, x: 1e10 })
  assert.equal(loadOptions(dir).x, undefined)
  assert.deepEqual(readdirSync(dir), ['windows.json'])
  for (const json of ['{"startup":true}', 'null', '{"startup":1,"minimise":false,"close":true}', '{']) {
    writeFileSync(join(dir, 'windows.json'), json)
    assert.deepEqual(loadOptions(dir), defaults)
  }
})
test('tray follows the live phase, pause, recovery and display changes without a second clock', () => {
  const dir = folder()
  let saves = new Saves(dir, 1),
    study = new Study(saves)
  const now = Date.now(),
    state = (ms: number) => trayState(study.snapshot(screen), now + ms)
  assert.equal(state(0).label, 'Start studying')
  assert(!state(0).pause)
  study.dispatch({ type: 'tab', value: 'routines' }, now, screen)
  study.dispatch({ type: 'start' }, now, screen)
  assert(state(5000).pause && !state(5000).start)
  assert.match(state(5000).status, /Preparation.*02:55/)
  assert.equal(state(181000).phase, 1)
  study.dispatch({ type: 'pause' }, now + 181000, screen)
  assert(state(200000).start && !state(200000).pause)
  assert.equal(state(200000).status, state(230000).status)
  saves.close()
  saves = new Saves(dir, 1)
  study = new Study(saves)
  assert.equal(state(240000).label, 'Resume saved session')
  assert(!state(240000).navigate && !state(240000).toggle)
  study.display([{ ...screen[0], id: 99 }], 99)
  assert.equal(study.session.monitor, 99)
  study.dispatch({ type: 'recover' }, now + 250000, screen)
  assert.equal(state(250000).phase, 1)
  assert(state(250000).pause)
  saves.close()
})
test('corrupt, truncated and newer saves are preserved and a separate verified backup recovers', () => {
  const dir = folder(),
    file = join(dir, 'study.sqlite')
  const saves = new Saves(dir, 1)
  const study = new Study(saves)
  study.dispatch({ type: 'minutes', value: 7 }, Date.now(), screen)
  const backup = saves.backup()
  saves.close()
  for (const contents of [Buffer.from('damaged database'), Buffer.alloc(0)]) {
    writeFileSync(file, contents)
    assert.throws(() => new Saves(dir, 1))
    assert.deepEqual(readFileSync(file), contents)
  }
  const restored = folder()
  copyFileSync(backup, join(restored, 'study.sqlite'))
  const good = new Saves(restored, 1)
  assert.equal(good.load().library.minutes, 7)
  good.close()
  const newer = new DatabaseSync(join(restored, 'study.sqlite'))
  newer.exec('PRAGMA user_version=999')
  newer.close()
  assert.throws(() => new Saves(restored, 1), /Newer/)
})
test('an unversioned SQLite file is never adopted as a new profile', () => {
  const dir = folder(),
    file = join(dir, 'study.sqlite')
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE unrelated(a INTEGER)')
  db.close()
  const original = readFileSync(file)
  assert.throws(() => new Saves(dir, 1), /Unrecognized/)
  assert.deepEqual(readFileSync(file), original)
})
test('the executable icon has all seven native sizes and complete PNG frames', () => {
  const data = readFileSync('packaging/PokeFocus.ico')
  assert.equal(data.readUInt16LE(2), 1)
  const sizes = [16, 24, 32, 48, 64, 128, 256]
  assert.equal(data.readUInt16LE(4), sizes.length)
  sizes.forEach((size, i) => {
    const entry = 6 + i * 16,
      offset = data.readUInt32LE(entry + 12)
    assert.equal(data[entry] || 256, size)
    assert.equal(data[entry + 1] || 256, size)
    assert.equal(data.readUInt32BE(offset + 16), size)
    assert.equal(data.readUInt32BE(offset + 20), size)
    assert(offset + data.readUInt32LE(entry + 8) <= data.length)
  })
})
