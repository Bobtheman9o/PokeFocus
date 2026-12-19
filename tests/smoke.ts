// Standalone integration runner. It samples our own Chromium surfaces only.
// This entry point and its diagnostics are never included in the launcher.
import { dispatch, launch, snapshot } from '../desktop/main'
import { app, BrowserWindow, screen } from 'electron'
import { strict as assert } from 'node:assert'
import { setTimeout as wait } from 'node:timers/promises'
import { writeFileSync, mkdtempSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { initial, read } from '../src/session'
import { Saves } from '../desktop/storage'
import { geometry, locate } from '../src/route'
import { species } from '../src/collection'
import { renderSprite } from '../src/companions'

const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
const profile = mkdtempSync(join(local, 'smoke-'))
const hidden = process.argv.includes('--hidden')
const restart = process.argv.includes('--restart')
if (hidden || restart) {
  // These optional smoke runs exercise real recovery and window timing
  // with just two seconds left on a disposable five-minute plan.
  const saves = new Saves(join(profile, 'data'), 1)
  saves.save(undefined, {
    run: { id: 'almost-done', startedAt: 0 },
    session: { ...initial(1), bank: 298000, minutes: 5 },
    now: 298000,
  })
  saves.close()
}
launch(profile)

async function smoke() {
  await app.whenReady()
  await wait(1200)
  const windows = BrowserWindow.getAllWindows()
  assert.equal(windows.length, 2)
  console.log(
    windows.map((w) => [w.getTitle(), w.isFocusable(), w.isAlwaysOnTop(), w.isVisible(), w.getBounds()]),
  )
  const overlay = windows.find((w) => w.webContents.getURL().endsWith('#overlay'))!
  const panel = windows.find((w) => w !== overlay)!
  const area = screen.getPrimaryDisplay().workArea
  console.log('Work area and overlay', area, overlay.getBounds())
  assert.deepEqual(overlay.getBounds(), area)
  assert(!overlay.isFocusable() && !overlay.isVisible() && !overlay.isFocused())
  assert(panel.isVisible())
  // Interactive check: place the Desktop pet switch under opaque sprite pixels.
  if (process.argv.includes('--click-test')) {
    dispatch({ type: 'touch', value: { ...snapshot().settings.touch, mode: 'Ghost' } })
    panel.setTitle('Click-through test')
    panel.setPosition(area.x, area.y + area.height - panel.getBounds().height)
    dispatch({ type: 'visibility' })
    await wait(400)
    assert(overlay.isVisible() && overlay.isAlwaysOnTop(), 'Pet must be visible before the click')
    console.log('Click the switch through Pikachu within 60 seconds.')
    for (let i = 0; i < 600 && overlay.isVisible(); i++) await wait(100)
    assert(!overlay.isVisible(), 'The switch must hide the pet.')
    console.log('Click passed through.')
    return
  }
  async function savePanel(file: string) {
    const pic = await panel.capturePage()
    writeFileSync(join(__dirname, '..', '.local', file + '.png'), pic.toPNG())
  }
  if (hidden || restart) {
    assert(snapshot().recovery)
    if (hidden) {
      // Count the four scheduled notes without playing through the speakers.
      panel.webContents.setAudioMuted(true)
      await panel.webContents.executeJavaScript(`(()=>{
        const set=AudioParam.prototype.setValueAtTime
        window.chimes=[]
        AudioParam.prototype.setValueAtTime=function(value,when){
          if(value>500)window.chimes.push(Math.round(value))
          return set.call(this,value,when)
        }
      })()`)
    }
    dispatch({ type: 'recover' })
    if (hidden) {
      dispatch({ type: 'environment', value: { ...snapshot().settings, audio: true, ambience: 0 } })
      dispatch({ type: 'visibility' })
      panel.minimize()
    }
    assert.equal(overlay.isVisible(), !hidden)
    await wait(2290)
    const bonus = snapshot().trainer!.quests.reduce(
      (n, q) => n + (q.complete ? (q.period === 'daily' ? 1 : 2) : 0),
      0,
    )
    assert.equal(snapshot().garden.pantry.berries, 1 + bonus)
    assert.equal(overlay.isVisible(), !hidden)
    if (restart) {
      dispatch({ type: 'start' })
      assert(snapshot().active && read(snapshot().session, Date.now()).running)
      assert.equal(snapshot().garden.trip, null)
      await wait(3400)
      assert(overlay.isVisible() && snapshot().active)
      dispatch({ type: 'end' })
    } else {
      await wait(1600)
      assert(!overlay.isVisible())
      await wait(2000)
      assert(!overlay.isVisible())
      assert.deepEqual(await panel.webContents.executeJavaScript('window.chimes'), [523, 659, 784, 1047])
      console.log('One completion chime while minimised passed')
      panel.restore()
      await wait(120)
      await savePanel('hidden-delivery')
    }
    assert.equal(snapshot().garden.pantry.pending, 1)
    assert.equal(snapshot().garden.pantry.berries, 1 + bonus)
    console.log(hidden ? 'Hidden reward delivery passed' : 'Immediate restart passed')
    return
  }
  await savePanel('panel')
  const js = (script: string) => panel.webContents.executeJavaScript(script)
  async function tab(name: string) {
    await js(
      `[...document.querySelectorAll('.modeTabs button')].find(b=>b.textContent.trim()==='${name}').click()`,
    )
    await wait(340)
  }
  await tab('Pokédex')
  assert.equal(await js("document.querySelectorAll('.entries button').length"), species.length)
  await js("document.querySelector('.entries [title=Squirtle]').click()")
  await wait(320)
  await savePanel('pokedex')
  await tab('Garden')
  assert.deepEqual(
    await js("Array.from(document.querySelector('.eggPicker select').options,o=>o.value).slice(1)"),
    ['squirtle', 'charmander', 'bulbasaur'],
  )
  await js(
    "const pick=document.querySelector('.eggPicker select');pick.value='bulbasaur';pick.dispatchEvent(new Event('change',{bubbles:true}))",
  )
  await wait(180)
  await savePanel('choose-egg')
  await js("document.querySelector('.eggPicker button').click()")
  await wait(300)
  assert(!snapshot().collection.egg)
  await js("document.querySelector('dialog[open] .jGo').click()")
  await wait(250)
  assert.equal(snapshot().collection.egg?.target, 30)
  assert.equal(snapshot().collection.egg?.species, 'bulbasaur')
  await savePanel('incubator')
  const size = panel.getSize()
  const min = panel.getMinimumSize()
  panel.setMinimumSize(420, 540)
  panel.setSize(436, 610)
  await wait(350)
  await savePanel('incubator-compact')
  await tab('Pokédex')
  await savePanel('dex-compact')
  assert(await js("matchMedia('(max-height: 625px)').matches"))
  assert(
    await js(
      "document.querySelector('.entries').scrollWidth <= document.querySelector('.entries').clientWidth",
    ),
  )
  panel.setMinimumSize(min[0], min[1])
  panel.setSize(size[0], size[1])
  await tab('Timer')
  if (process.argv.includes('--starter')) return
  dispatch({ type: 'tab', value: 'routines' })
  await wait(230)
  await savePanel('routines')
  dispatch({ type: 'tab', value: 'timer' })
  dispatch({ type: 'mode', value: 10 })
  await wait(400)
  await savePanel('test-mode')
  dispatch({ type: 'start' })
  const start = Date.now()
  await wait(240)
  await savePanel('leaving')
  assert(!overlay.isVisible())
  // Windows may return the panel's last painted frame while minimized.
  // Only collect the in-session garden screenshot with the panel open.
  const afterExit = process.argv.includes('--after-exit')
  if (afterExit) {
    await wait(680)
    assert(overlay.isVisible())
    await savePanel('sleeping')
  }
  dispatch({ type: 'minimize' })
  const visited = new Set<string>()
  for (const ms of [afterExit ? 1450 : 900, 2100, 3000, 4200, 5500, 7000, 7900, 9100, 10400]) {
    await wait(Math.max(0, start + ms - Date.now()))
    assert.deepEqual(
      {
        minimized: panel.isMinimized(),
        top: overlay.isAlwaysOnTop(),
        visible: overlay.isVisible(),
        focused: overlay.isFocused(),
      },
      { minimized: true, top: true, visible: true, focused: false },
    )
    const image = await overlay.capturePage()
    const { width: w, height: h } = image.getSize()
    const data = image.toBitmap()
    assert.equal(data.length, w * h * 4)
    let count = 0,
      x0 = w,
      x1 = 0,
      y0 = h,
      y1 = 0
    for (let i = 3; i < data.length; i += 4)
      if (data[i]) {
        const x = (i >> 2) % w,
          y = Math.floor((i >> 2) / w)
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
        count++
      }
    const size = 48 * Math.round(2 * screen.getPrimaryDisplay().scaleFactor)
    assert(count > 100 && count < size * size, 'expected a transparent surface with only a pet')
    assert(x1 - x0 < size && y1 - y0 < size)
    const margin = size * 0.18
    if (y1 >= h - margin) visited.add('bottom')
    if (x1 >= w - margin) visited.add('right')
    if (y0 <= margin) visited.add('top')
    if (x0 <= margin) visited.add('left')
    console.log(ms, { x0, y0, x1, y1, count })
    if (ms > 10000) assert(x0 < margin && y1 > h - margin, 'back at bottom left')
  }
  assert.equal(visited.size, 4)
  await wait(2200)
  assert(!overlay.isVisible())
  panel.restore()
  await wait(550)
  await savePanel('returned')
  dispatch({ type: 'visibility' })
  assert(overlay.isVisible())
  dispatch({ type: 'end' })
  assert(!overlay.isVisible())
  dispatch({ type: 'reset' })
  assert(!overlay.isVisible())
  console.log('Minimized lap, alpha, four edges, end and reset passed.')
  dispatch({ type: 'mode', value: 40 })
  await wait(300)
  await savePanel('routine-test')
  dispatch({ type: 'start' })
  const began = snapshot().session.since!
  const until = async (ms: number) => wait(Math.max(0, began + ms - Date.now()))
  await until(230)
  assert(!overlay.isVisible())
  dispatch({ type: 'minimize' })
  let hides = 0
  overlay.on('hide', () => hides++)
  const view = snapshot()
  const monitor = view.monitors.find((m) => m.id === view.session.monitor)!
  const { w, h, perimeter, scale } = geometry(monitor, view.session.size)
  const midpoints = [w / 2, w + h / 2, w + h + w / 2, perimeter - h / 2]
  for (let lap = 0; lap < 4; lap++) {
    for (const [edge, distance] of midpoints.entries()) {
      await until(lap * 10000 + Math.max(900, (10000 * distance) / perimeter))
      const t = read(snapshot().session, Date.now())
      assert.equal(t.phaseIndex, lap)
      assert(t.running && !t.leaving && panel.isMinimized() && overlay.isVisible() && !overlay.isFocused())
      const image = await overlay.capturePage()
      const width = image.getSize().width
      const rgba = image.toBitmap()
      let n = 0,
        x = 0,
        y = 0
      for (let j = 3; j < rgba.length; j += 4)
        if (rgba[j]) {
          n++
          x += (j >> 2) % width
          y += Math.floor((j >> 2) / width)
        }
      assert(n > 100)
      const inset = [Math.abs(y / n - h), Math.abs(x / n - w), y / n, x / n][edge]
      assert(inset <= 48 * scale, 'Expected the pet on edge ' + edge)
    }
    console.log('Routine lap', lap + 1, 'all four edges passed')
  }
  await until(40400)
  assert(overlay.isVisible() && read(snapshot().session, Date.now()).complete)
  assert.equal(hides, 0)
  await until(42800)
  assert(!overlay.isVisible())
  assert.equal(hides, 1)
  panel.restore()
  await wait(450)
  await savePanel('routine-complete')
  console.log('One final garden return passed')
  dispatch({ type: 'demo', action: 'open' })
  await wait(250)
  await savePanel('garden-demo')
  dispatch({ type: 'demo', action: 'deliver' })
  const trip = snapshot().garden.trip!
  const during = async (ms: number) => wait(Math.max(0, trip.start + ms - Date.now()))
  await during(1580)
  assert(overlay.isVisible() && !overlay.isFocusable() && overlay.isAlwaysOnTop())
  const pickup = await overlay.capturePage({
    x: 0,
    y: area.height - 48 * scale,
    width: 64 * scale,
    height: 48 * scale,
  })
  const pixels = pickup.toBitmap()
  assert(pixels.some((v, i) => i % 4 === 3 && v > 0))
  assert(pixels.some((v, i) => i % 4 === 3 && v === 0))
  writeFileSync(join(local, 'basket-pickup.png'), pickup.toPNG())
  await during(2410)
  assert(overlay.isVisible())
  await during(3920)
  assert(!overlay.isVisible())
  await savePanel('garden-arrival')
  const feed = { type: 'feed', count: 5, demo: true, revision: snapshot().garden.pantry.revision } as const
  dispatch(feed)
  assert.equal(snapshot().garden.pantry.eaten, 0)
  await during(5740)
  dispatch(feed)
  dispatch(feed)
  assert.equal(snapshot().garden.pantry.eaten, 5)
  await wait(1260)
  await savePanel('garden-feed')
  await wait(2810)
  await savePanel('garden-growth')
  dispatch({ type: 'demo', action: 'back' })
  const saved = snapshot().collection
  dispatch({ type: 'practice', action: 'open' })
  dispatch({ type: 'equip', id: 'squirtle', practice: true })
  dispatch({ type: 'practice', action: 'level', value: 4 })
  dispatch({ type: 'practice', action: 'egg', value: 3 })
  dispatch({ type: 'practice', action: 'percent', value: 95 })
  await wait(340)
  await savePanel('collection-demo')
  dispatch({ type: 'practice', action: 'lap' })
  const run = snapshot().session
  assert.equal(snapshot().garden.partner, 'squirtle')
  for (const ms of [1590, 4250, 6780, 9200]) {
    await wait(Math.max(0, run.since! + ms - Date.now()))
    assert(overlay.isVisible() && !overlay.isFocusable() && overlay.isAlwaysOnTop())
    const f = locate(run, monitor, Date.now())
    const pad = 52
    const x = Math.max(0, Math.floor(f.x / monitor.dpi) - pad)
    const y = Math.max(0, Math.floor(f.y / monitor.dpi) - pad)
    const width = Math.min(area.width - x, Math.ceil((48 * f.scale) / monitor.dpi) + pad * 2)
    const height = Math.min(area.height - y, Math.ceil((48 * f.scale) / monitor.dpi) + pad * 2)
    const capture = await overlay.capturePage({ x, y, width, height })
    writeFileSync(join(local, 'squirtle-' + ms + '.png'), capture.toPNG())
    const pixels = capture.toBitmap()
    // Electron returns BGRA. Count the blue shell rim on all four edges.
    let blue = 0
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] > 150 && pixels[i] - pixels[i + 2] > 65 && pixels[i + 3]) blue++
    assert(blue > 20, 'Squirtle visible on desktop at ' + ms)
  }
  await wait(3300)
  assert(!overlay.isVisible())
  dispatch({ type: 'practice', action: 'percent', value: 100 })
  const egg = snapshot().collection.egg!.id
  dispatch({ type: 'hatch', egg, practice: true })
  await wait(1550)
  await savePanel('hatching')
  await wait(3700)
  await savePanel('hatched')
  dispatch({ type: 'welcome', egg, value: 'Pip', equip: true, practice: true })
  // Change only the disposable practice companion during one more lap.
  // Check a signature colour from each live renderer on the transparent overlay.
  const additions = species.filter((d) => d.unlock === 'egg')
  dispatch({ type: 'practice', action: 'lap' })
  const startLap = snapshot().session.since!
  for (const [index, d] of additions.entries()) {
    await wait(Math.max(0, startLap + 820 + index * 1400 - Date.now()))
    dispatch({ type: 'equip', id: d.id, practice: true })
    assert.equal(snapshot().garden.partner, d.id)
    await wait(380)
    assert(overlay.isVisible() && !overlay.isFocusable() && overlay.isAlwaysOnTop())
    const tile = renderSprite(d.id, 'Idle', 0)
    const colors = new Set(tile)
    for (const other of additions)
      if (other !== d) for (const c of renderSprite(other.id, 'Idle', 0)) colors.delete(c)
    const image = await overlay.capturePage()
    const data = image.toBitmap()
    let matches = 0
    for (let i = 0; i < data.length; i += 4) {
      if (
        data[i + 3] &&
        colors.has(((data[i + 3] << 24) | (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) >>> 0)
      )
        matches++
    }
    assert(matches > 20, d.name + ' was missing from the practice lap')
  }
  dispatch({ type: 'practice', action: 'lap' })
  console.log('All hatchable companions visible during the practice lap')
  dispatch({ type: 'practice', action: 'back' })
  assert.deepEqual(snapshot().collection, saved)
  console.log('Collection demo, four Squirtle edges, hatch and practice isolation passed')
  dispatch({ type: 'mode', value: 0 })
  assert.equal(snapshot().garden.pantry.berries, 0)
  assert.equal(snapshot().garden.pantry.eaten, 0)
  console.log('Desktop pickup, garden arrival, feeding, growth and demo isolation passed')
}
smoke()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
