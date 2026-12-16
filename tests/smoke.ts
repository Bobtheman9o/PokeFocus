// Standalone integration runner. It samples our own Chromium surfaces only.
// This entry point and its diagnostics are never included in the launcher.
import { dispatch, launch, snapshot } from '../desktop/main'
import { app, BrowserWindow, screen } from 'electron'
import { strict as assert } from 'node:assert'
import { setTimeout as wait } from 'node:timers/promises'
import { writeFileSync, mkdtempSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { read } from '../src/session'
import { geometry } from '../src/route'

const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
launch(mkdtempSync(join(local, 'smoke-')))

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
  await savePanel('panel')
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
}
smoke()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
