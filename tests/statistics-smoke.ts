import { app, BrowserWindow, dialog } from 'electron'
import { launch, snapshot, dispatch } from '../desktop/main'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { day } from '../src/planner'
const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
const root = mkdtempSync(join(local, 'stats-'))
const manual = process.argv.includes('--manual')
launch(root)
async function run() {
  await app.whenReady()
  await wait(1500)
  const panel = BrowserWindow.getAllWindows().find((w) => w.isFocusable())!
  const js = (s: string) => panel.webContents.executeJavaScript(s)
  const until = async (s: string) => {
    for (let i = 0; i < 100; i++) {
      if (await js(s)) return
      await wait(100)
    }
    throw Error('Timed out ' + s + ' ' + (await js("document.querySelector('[role=alert]')?.innerText")))
  }
  async function ready() {
    await wait(150)
    await until(
      "document.querySelector('.studyStats[aria-busy=false]') && !document.querySelector('.studyStats [role=alert]')",
    )
    await wait(170)
  }
  async function click(label: string, sel = 'button') {
    const result = await js(
      '(()=>{const b=[...document.querySelectorAll(' +
        JSON.stringify(sel) +
        ')].find(x=>x.innerText.trim()===' +
        JSON.stringify(label) +
        '&&!x.disabled);if(!b)return false;b.click();return true})()',
    )
    assert(result, 'Missing ' + label)
    await wait(140)
  }
  async function find(sel: string) {
    await js('document.querySelector(' + JSON.stringify(sel) + ').click()')
    await wait(170)
  }
  async function choose(sel: string, value: string) {
    await js(
      '(()=>{const b=document.querySelector(' +
        JSON.stringify(sel) +
        ');b.value=' +
        JSON.stringify(value) +
        ";b.dispatchEvent(new Event('change',{bubbles:true}))})()",
    )
    await ready()
  }
  const picture = async (name: string) => {
    await ready()
    const size = await js(
      "(()=>{const b=document.querySelector('dialog')||document.querySelector('.journal');return [innerWidth,innerHeight,b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight]})()",
    )
    console.log(name, size)
    const img = await panel.capturePage()
    writeFileSync(join(local, 'stats-' + name + '.png'), img.toPNG())
    assert(size[2] < 3, 'Overflow ' + name)
  }
  const original = snapshot()
  await click('Settings')
  await find('#developerMode')
  await click('Done')
  await click('Test mode')
  await click('Statistics demo')
  await ready()
  if (manual) {
    panel.setTitle('Statistics journal check')
    await wait(300000)
    return
  }
  // Exercise the production save handler with an explicit disposable path
  // instead of an unattended native dialog. Never install this in desktop/start.
  let file = '',
    cancel = false
  dialog.showSaveDialog = (async (_panel: BrowserWindow, settings: Electron.SaveDialogOptions) => {
    file = join(root, settings.defaultPath as string)
    return { canceled: cancel, filePath: file }
  }) as typeof dialog.showSaveDialog
  const tab = async (x: string) => {
    await click(x, '.statTabs button')
    await ready()
  }
  panel.setSize(1020, Math.max(panel.getSize()[1], 956))
  await wait(300)
  await picture('overview')
  await click('Weekly report ›')
  await picture('weekly')
  await click('Export PNG / CSV')
  await click('Save PNG…')
  await wait(420)
  assert(existsSync(file) && readFileSync(file).readUInt32BE(16) === 960)
  await click('Close')
  await click('‹ Earlier')
  await ready()
  await tab('Activity')
  await picture('activity')
  assert([365, 366].includes(await js("document.querySelectorAll('.dayGrid button').length")))
  await click('52 weeks')
  await ready()
  assert.equal(await js("document.querySelectorAll('.dayGrid button').length"), 364)
  await js("document.querySelector('.dayGrid button').focus()")
  panel.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Right' })
  panel.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Right' })
  await wait(160)
  assert(await js("document.querySelectorAll('.dayGrid button')[7]===document.activeElement"))
  await find('.dayGrid button.l3')
  await click('Session history')
  await picture('day')
  await choose('[aria-label="Date range"]', 'Last 30 days')
  await tab('Subjects')
  await picture('subjects')
  await find('.subGroup')
  await picture('breakdown')
  await tab('History')
  await picture('history')
  await find('.sessionHead')
  await picture('detail')
  await click('Export CSV')
  await click('Save CSV…')
  await wait(400)
  assert(existsSync(file))
  const csv = readFileSync(file, 'utf8')
  assert(csv.startsWith('\ufeff') && !csv.includes('Private note') && !csv.includes('"Task"'))
  cancel = true
  await choose('[aria-label="Export format"]', 'Daily totals')
  await click('Save CSV…')
  await wait(240)
  assert(!existsSync(file))
  await click('Close')
  await tab('Companions')
  await picture('companions')
  await tab('Overview')
  await choose('[aria-label="Date range"]', 'Last 7 days')
  await find('.bars button')
  await ready()
  assert.equal(await js("document.querySelector('.statTabs [aria-pressed=true]').innerText"), 'History')
  const bounds = panel.getBounds()
  panel.setSize(436, 548)
  for (const x of ['Overview', 'Subjects', 'Activity', 'History', 'Companions']) {
    await tab(x)
    await picture('small-' + x)
  }
  panel.setBounds(bounds)
  await tab('Overview')
  await click('Filters')
  await choose('[aria-label="Filter Subject"]', 's0')
  await tab('History')
  assert.equal(await js('document.querySelector(\'[aria-label="Filter Subject"]\').value'), 's0')
  for (const size of ['Empty', 'First week', 'One month', 'Large']) {
    const start = Date.now()
    await choose('[aria-label="Demo size"]', size)
    console.log(size, 'ready', Date.now() - start)
    if (size === 'Empty') assert.equal(await js("document.querySelectorAll('.bars button').length"), 0)
  }
  await choose('[aria-label="Date range"]', 'All time')
  await tab('History')
  await picture('large')
  assert.equal(await js("document.querySelectorAll('.sessionHead').length"), 20)
  await click('Exit demo')
  await click('Normal timer')
  assert.deepEqual(snapshot().planner, original.planner)
  assert.deepEqual(snapshot().garden.pantry, original.garden.pantry)
  assert.deepEqual(snapshot().collection, original.collection)
  await click('Study')
  await click('Statistics')
  await picture('empty')
  assert.equal(await js("document.querySelectorAll('.bars button').length"), 0)
  dispatch({ type: 'plan', demo: false, edit: { op: 'quick', scheduled: day(), title: 'Practice' } })
  await click('Edit goals')
  await click('Save goals')
  await tab('Activity')
  await picture('real-layout')
  await tab('Overview')
  dispatch({ type: 'start' })
  await wait(1400)
  dispatch({ type: 'end' })
  await wait(300)
  await tab('History')
  assert.equal(await js("document.querySelectorAll('.sessionHead').length"), 1)
  assert(await js("document.querySelector('.sessionHead').innerText.includes('Interrupted')"))
  assert(
    await js(
      "window.companion.statistics({op:'read',query:{source:'One year'}}).then(s=>s==='Unavailable')",
    ),
  )
  await click('← Timer')
  assert(!panel.isResizable())
  console.log('PASS isolated statistics, drill-downs, PNG, CSV privacy and cancellation, compact return')
}
run()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
