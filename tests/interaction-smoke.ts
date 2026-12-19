// Standalone disposable Electron entry. No automation bridge ships in the app.
import { app, BrowserWindow, screen } from 'electron'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { launch, snapshot, dispatch } from '../desktop/main'
import { preferences, type Lab } from '../src/touch'
import { preview } from './interaction-preview'
const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
let cursor = { x: 0, y: 0 }
launch(mkdtempSync(join(local, 'touch-')), process.argv.includes('--manual') ? undefined : () => cursor)
const find = (hash: string) =>
  BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().endsWith('#' + hash))
async function run() {
  await app.whenReady()
  await wait(1400)
  const panel = BrowserWindow.getAllWindows().find((w) => w.isFocusable())!,
    overlay = find('overlay')!
  const area = screen.getPrimaryDisplay().workArea
  const mid = Math.round(area.width / 2),
    floor = area.height
  console.log('Test work area', area)
  const lab: Lab = { id: 'pikachu', edge: 0, freeze: true, scene: 'Focus' }
  const save = async (w: BrowserWindow, name: string, rect?: Electron.Rectangle) => {
    const picture = await w.capturePage(rect)
    writeFileSync(join(local, name + '.png'), picture.toPNG())
  }
  const before = snapshot()
  dispatch({ type: 'mode', value: 10 })
  dispatch({ type: 'size', value: 3 })
  dispatch({ type: 'lab', value: lab })
  await wait(950)
  await save(panel, 'interaction-panel')
  const pad = find('contact')!
  assert(pad && !pad.isFocusable() && !overlay.isFocusable())
  panel.minimize()
  const under = new BrowserWindow({
    title: 'Paw input check',
    frame: false,
    width: 540,
    height: 390,
    x: area.x + mid - 270,
    y: area.y + floor - 390,
    resizable: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  })
  const html = `<title>Paw input check</title><style>*{box-sizing:border-box}body{background:#e2f4ff;color:#203662;font:16px Segoe UI;margin:15px}textarea{width:508px;height:304px;font:18px/30px Consolas;background:#f8feff;border:2px solid #347;display:block;padding:9px}b{display:block;font-size:20px}div{height:31px}</style>
 <b>Desktop input check · disposable notes</b><div id="output"></div>
 <textarea autofocus>${'Select a line of text across the companion here.\n'.repeat(26)}</textarea>
 <script>const notes=document.querySelector('textarea');let presses=0;notes.onmousedown=()=>presses++
 setInterval(()=>{output.textContent='Clicks '+presses+'    •    Selected '+(notes.selectionEnd-notes.selectionStart)+'    •    Scroll '+notes.scrollTop+'    •    '+(document.hasFocus()?'Focused':'Inactive')},100)</script>`
  await under.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
  under.focus()
  await wait(400)
  const capture = async () =>
    save(overlay, 'interaction-hover', { x: mid - 200, y: floor - 360, width: 400, height: 360 })
  if (process.argv.includes('--manual')) {
    let state = ''
    for (let i = 0; i < 1800 && !under.isDestroyed(); i++) {
      await wait(150)
      if (under.isDestroyed()) break
      const detail = await under.webContents.executeJavaScript('output.textContent')
      const show = await overlay.webContents.executeJavaScript(
        "document.querySelector('.speech').classList.contains('shown')",
      )
      const current = [
        detail,
        show,
        pad.isVisible(),
        find('quick')?.isVisible(),
        snapshot().session.since === null,
      ].join(' ')
      if (state !== current) {
        console.log(current)
        state = current
      }
      if (show && i % 5 === 0) await capture()
    }
    return
  }
  const move = (x: number, y: number) => {
    cursor = { x: area.x + x, y: area.y + y }
  }
  if (process.argv.includes('--gif')) return preview(overlay, pad, lab, mid, floor, move)
  move(mid, floor - 72)
  await wait(600)
  await capture()
  console.log('Pad', pad.isVisible(), pad.getBounds(), under.isFocused())
  assert(pad.isVisible() && pad.getBounds().width <= 160)
  assert(under.isFocused())
  assert(
    await overlay.webContents.executeJavaScript(
      "document.querySelector('.speech').innerText.includes('Review')",
    ),
  )
  for (const edge of [1, 2, 3, 0]) {
    dispatch({ type: 'lab', value: { ...lab, edge } })
    await wait(150)
    const x = [mid, area.width - 72, mid, 72][edge],
      y = [floor - 72, floor / 2, 72, floor / 2][edge]
    move(x, y)
    await wait(550)
    const box = await overlay.webContents.executeJavaScript(
      "(()=>{const b=document.querySelector('.speech');return [b.classList.contains('shown'),b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight]})()",
    )
    assert(
      box[0] &&
        box[1] >= 0 &&
        box[2] >= 0 &&
        box[1] + box[3] <= area.width &&
        box[2] + box[4] <= area.height,
      'edge ' + edge + ' ' + box,
    )
  }
  const press = async (kind: string) => {
    const b = pad.getBounds()
    await pad.webContents.executeJavaScript(
      'window.companion.press(' +
        JSON.stringify(kind) +
        ',' +
        (cursor.x - b.x) +
        ',' +
        (cursor.y - b.y) +
        ')',
    )
  }
  move(mid + 10, floor - 49)
  await wait(150)
  await press('down')
  move(mid - 150, floor - 160)
  await wait(170)
  assert(pad.getBounds().x < area.x + mid - 150)
  await press('cancel')
  await wait(820)
  assert(pad.getBounds().x >= area.x + mid - 105)
  move(mid + 10, floor - 49)
  await wait(150)
  async function choose(action: string, confirmed = false) {
    await press('menu')
    await wait(600)
    const menu = find('quick')!
    assert(menu?.isVisible() && !pad.isVisible())
    const r = menu.getBounds()
    assert(
      r.x >= area.x &&
        r.y >= area.y &&
        r.x + r.width <= area.x + area.width &&
        r.y + r.height <= area.y + area.height,
    )
    await menu.webContents.executeJavaScript(
      'window.companion.quick(' + JSON.stringify(action) + ',' + confirmed + ')',
    )
    await wait(300)
    assert(!find('quick'))
  }
  await choose('pause')
  const paused = snapshot().session.bank
  assert.equal(snapshot().session.since, null)
  await choose('end')
  assert.equal(snapshot().session.bank, paused)
  await choose('start')
  assert(snapshot().session.since !== null)
  await choose('reset', true)
  assert.equal(snapshot().session.bank, 180000)
  await choose('start')
  under.focus()
  await press('down')
  dispatch({ type: 'touch', value: { ...preferences, mode: 'Ghost' } })
  await wait(200)
  assert(!pad.isVisible() && !find('quick') && under.isFocused())
  dispatch({ type: 'lab', value: null })
  dispatch({ type: 'mode', value: 0 })
  assert.deepEqual(snapshot().garden.pantry, before.garden.pantry)
  assert.deepEqual(snapshot().collection, before.collection)
  assert.deepEqual(snapshot().settings, before.settings)
  assert(!overlay.isVisible() && !pad.isVisible())
  // Exercise actual quick-menu buttons on ordinary sessions, including a zero-bank restart.
  for (const tab of ['timer', 'routines'] as const) {
    dispatch({ type: 'tab', value: tab })
    dispatch({ type: 'start' })
    const run = snapshot().runId
    const action = async (label: string, confirm = false) => {
      await wait(1200)
      const pad = find('contact')!
      assert(pad?.isVisible())
      const b = pad.getBounds()
      const x = Math.floor(b.width / 2),
        y = Math.floor(b.height * 0.56)
      cursor = { x: b.x + x, y: b.y + y }
      await pad.webContents.executeJavaScript("window.companion.press('menu'," + x + ',' + y + ')')
      await wait(520)
      const menu = find('quick')!
      assert(menu?.isVisible(), tab + ' ' + label)
      const click = async (text: string) => {
        assert(
          await menu.webContents.executeJavaScript(
            `(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===${JSON.stringify(text)});if(!b)return false;b.click();return true})()`,
          ),
          text,
        )
        await wait(210)
      }
      await click(label)
      if (confirm) {
        await save(menu, '6b-' + tab + '-' + label.split(' ')[0])
        assert(
          await menu.webContents.executeJavaScript("document.activeElement.innerText==='Keep studying'"),
        )
        await click(label === 'End session' ? 'Yes, end session' : 'Yes, restart')
      }
    }
    await action('Pause')
    assert.equal(snapshot().session.since, null)
    await action(tab === 'timer' ? 'Restart timer' : 'Restart phase', true)
    assert.equal(snapshot().runId, run)
    assert.equal(snapshot().session.bank, 0)
    dispatch({ type: 'start' })
    await action('End session', true)
    assert(!snapshot().active && snapshot().review!.ms > 0)
  }
  console.log('PASS • four bubble edges, interrupted drag, menu, focus, Ghost, demo saves and teardown')
}
run()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
