import { app, BrowserWindow, screen } from 'electron'
import { launch, snapshot, dispatch } from '../desktop/main'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { day } from '../src/planner'
import { locate } from '../src/route'
import { renderSprite } from '../src/companions'

const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
const manual = process.argv.includes('--manual')
let cursor = { x: 0, y: 0 }
launch(mkdtempSync(join(local, 'journal-')), manual ? undefined : () => cursor)
async function run() {
  await app.whenReady()
  await wait(1400)
  const panel = BrowserWindow.getAllWindows().find((w) => w.isFocusable())!
  const overlay = BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().endsWith('#overlay'))!
  const js = (code: string) => panel.webContents.executeJavaScript(code)
  const picture = async (name: string) => {
    await wait(240)
    const image = await panel.capturePage()
    writeFileSync(join(local, 'planner-' + name + '.png'), image.toPNG())
    const size = await js(
      "(()=>{const el=document.querySelector('dialog')||document.querySelector('.journal')||document.querySelector('main');return [innerWidth,innerHeight,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]})()",
    )
    console.log(name, size)
    assert(size[2] <= 2, 'horizontal overflow in ' + name)
  }
  const click = async (label: string) => {
    const ok = await js(
      "(()=>{const b=[...document.querySelectorAll('dialog[open] button,button')].find(x=>x.innerText.trim()===" +
        JSON.stringify(label) +
        '&&!x.disabled);if(b){b.click();return true}return false})()',
    )
    assert(ok, 'Missing ' + label)
    await wait(250)
  }
  const find = async (selector: string) => {
    await js('document.querySelector(' + JSON.stringify(selector) + ').click()')
    await wait(240)
  }
  await picture('compact')
  const original = snapshot()
  dispatch({ type: 'visibility' })
  await click('Settings')
  await find('#developerMode')
  await click('Done')
  await click('Test mode')
  await picture('test')
  await click('Study planner demo')
  if (manual) {
    panel.setTitle('Study planner check')
    await wait(240000)
    return
  }
  assert(panel.isResizable() && snapshot().planningDemo)
  await picture('today')
  await find('.topLine .jTitle')
  await picture('editor')
  await click('Cancel')
  await click('Subjects')
  await picture('subjects')
  await click('Edit')
  await picture('subject-form')
  await click('Cancel')
  await click('Upcoming')
  await picture('agenda')
  await click('Calendar')
  await picture('calendar')
  const bounds = panel.getBounds()
  panel.setSize(436, 548)
  await picture('small-calendar')
  await click('Today')
  await picture('small-today')
  panel.setBounds(bounds)
  await wait(200)
  await find('.topLine .startFocus')
  await picture('start')
  await click('Start now')
  assert(snapshot().context?.title.includes('momentum'))
  await wait(1280)
  dispatch({ type: 'pause' })
  await wait(250)
  const v = snapshot(),
    m = v.monitors.find((m) => m.id === v.session.monitor)!
  const f = locate(v.session, m, Date.now()),
    pixels = renderSprite(v.garden.partner, f.pose, f.tick, f.leftWall, f.accent)
  const i = pixels.findIndex((value, i) => !!value && i % 48 >= 20 && i % 48 <= 30 && i > 48 * 25)
  assert(i > 0)
  const area = screen.getPrimaryDisplay().workArea
  cursor = {
    x: area.x + Math.round((f.x + ((i % 48) + 0.5) * f.scale) / m.dpi),
    y: area.y + Math.round((f.y + (Math.floor(i / 48) + 0.5) * f.scale) / m.dpi),
  }
  await wait(750)
  const bubble = await overlay.webContents.executeJavaScript("document.querySelector('.speech').innerText")
  assert(bubble.includes('momentum'), bubble)
  const cap = await overlay.capturePage({
    x: Math.min(area.width - 366, Math.max(0, cursor.x - area.x - 183)),
    y: area.height - 326,
    width: 366,
    height: 326,
  })
  writeFileSync(join(local, 'planner-hover.png'), cap.toPNG())
  dispatch({ type: 'plan', demo: true, edit: { op: 'privacy', hide: true } })
  await wait(300)
  assert(
    !(await overlay.webContents.executeJavaScript("document.querySelector('.speech').innerText")).includes(
      'momentum',
    ),
  )
  dispatch({ type: 'start' })
  await wait(11900)
  assert(!snapshot().active)
  await find('.jFinished')
  await picture('reflection')
  await click('Finished the task')
  await click('Save')
  assert(snapshot().planner!.tasks[0].status === 'Completed')
  await click('Exit demo')
  assert(!panel.isResizable() && panel.getBounds().width === 436)
  await click('Normal timer')
  assert(snapshot().session.visible)
  assert.deepEqual(snapshot().planner, original.planner)
  assert.deepEqual(snapshot().garden.pantry, original.garden.pantry)
  await click('Study')
  await picture('empty')
  await click('← Timer')
  await picture('restored')
  if (process.argv.includes('--full')) {
    // Exercise the non-demo path, including a real minute of wall time, on the disposable profile only.
    await click('Study')
    dispatch({ type: 'plan', demo: false, edit: { op: 'template' } })
    const sub = snapshot().planner!.subjects[1]
    dispatch({
      type: 'plan',
      demo: false,
      edit: { op: 'quick', scheduled: day(), title: 'Momentum questions', subject: sub.id },
    })
    await wait(300)
    await find('.startFocus')
    await js(
      `(()=>{const el=document.querySelector('dialog input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,1);el.dispatchEvent(new Event('input',{bubbles:true}))})()`,
    )
    await wait(250)
    await click('Start now')
    assert.equal(snapshot().session.minutes, 1)
    assert.equal(snapshot().session.mode, 0)
    assert(!panel.isResizable())
    await picture('linked')
    const active = snapshot()
    const monitor = active.monitors.find((m) => m.id === active.session.monitor)!
    const pointer = setInterval(() => {
      const frame = locate(active.session, monitor, Date.now())
      cursor = {
        x: area.x + Math.round((frame.x + 24 * frame.scale) / monitor.dpi),
        y: area.y + Math.round((frame.y + 27 * frame.scale) / monitor.dpi),
      }
    }, 15)
    await wait(3500)
    const text = await overlay.webContents.executeJavaScript(
      "document.querySelector('.speech.shown')?.innerText",
    )
    assert(text?.includes('Momentum questions'), text)
    const image = await overlay.capturePage({
      x: Math.min(area.width - 366, Math.max(0, cursor.x - area.x - 183)),
      y: area.height - 326,
      width: 366,
      height: 326,
    })
    writeFileSync(join(local, 'planner-focus.png'), image.toPNG())
    clearInterval(pointer)
    panel.minimize()
    await wait(59500)
    assert(panel.isMinimized(), 'A reflection must never steal focus')
    assert.equal(snapshot().planner!.reflections[0]?.ms, 60000)
    assert.equal(snapshot().planner!.actual[sub.id], 60000)
    assert.equal(snapshot().session.minutes, original.library.minutes)
    panel.restore()
    await wait(600)
    await picture('after')
    await find('.jFinished')
    await picture('compact-reflection')
    await click('Made progress')
    await click('Save')
    assert.equal(snapshot().planner!.tasks[0].status, 'In progress')
    console.log(
      'PASS one wall-clock minute, live hover, background finish, reflection and timer restoration',
    )
  }
  console.log(
    'PASS linked timer, private bubble, reflection, compact restore, initial pet and clean real planner',
  )
}
run()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
