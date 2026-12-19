import { app, BrowserWindow, screen } from 'electron'
import { launch, snapshot, dispatch } from '../desktop/main'
import { Saves } from '../desktop/storage'
import { initial, read } from '../src/session'
import { locate } from '../src/route'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
const folder = mkdtempSync(join(local, 'reliability-'))
console.log(folder)
const journey = process.argv.includes('--journey')
if (!journey) {
  const saves = new Saves(join(folder, 'data'), 1)
  const now = Date.now()
  saves.save(undefined, {
    run: { id: 'fixture', startedAt: now - 58000 },
    session: { ...initial(1), since: now - 58000, minutes: 1 },
    now,
  })
  saves.close()
}
let cursor = { x: -5000, y: -5000 }
launch(folder, () => cursor)
async function run() {
  await app.whenReady()
  await wait(1400)
  const panel = BrowserWindow.getAllWindows().find((w) => w.isFocusable())!
  const wc = panel.webContents,
    js = (s: string) => wc.executeJavaScript(s)
  const shot = async (name: string) => {
    await wait(230)
    writeFileSync(join(folder, name + '.png'), (await panel.capturePage()).toPNG())
    const size = await js(
      "[devicePixelRatio,innerWidth,innerHeight,...['main','.journal','dialog','.trReward'].map(s=>document.querySelector(s)).filter(Boolean).map(e=>e.scrollWidth-e.clientWidth)]",
    )
    console.log(name, size)
    assert(
      size.slice(3).every((n: number) => n <= 2),
      name + ' horizontal overflow',
    )
  }
  const click = async (label: string, sel = 'button') => {
    const ok = await js(
      `(()=>{const b=[...(document.querySelector('dialog[open]')||document).querySelectorAll('${sel}')].find(b=>!b.disabled&&(!${JSON.stringify(label)}||[b.innerText.trim(),b.title,b.getAttribute('aria-label')].includes(${JSON.stringify(label)}))); if(!b)return false;b.scrollIntoView({block:'nearest'});b.click();return true})()`,
    )
    assert(ok, label + ' ' + sel + ' missing in ' + (await js('document.body.innerText.slice(0,800)')))
    await wait(200)
  }
  const fill = async (sel: string, v: string) => {
    await js(
      `(()=>{const b=document.querySelector('${sel}');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(b),'value').set.call(b,${JSON.stringify(v)});b.dispatchEvent(new Event(b.tagName==='SELECT'?'change':'input',{bubbles:true}))})()`,
    )
    await wait(150)
  }
  const key = async (keyCode: string) => {
    wc.sendInputEvent({ type: 'keyDown', keyCode })
    if (keyCode === 'Enter') wc.sendInputEvent({ type: 'char', keyCode: '\r' })
    wc.sendInputEvent({ type: 'keyUp', keyCode })
    await wait(110)
  }
  const check = async () => {
    assert(
      await js(
        `(()=>{let a=document.querySelector('.trReward').getBoundingClientRect();return a.top>=0&&a.bottom<=innerHeight&&[...document.querySelectorAll('button,input,select')].every(b=>{if(b.closest('.trReward'))return true;const r=b.getBoundingClientRect();return r.bottom<=a.top||r.top>=a.bottom||!r.height})})()`,
      ),
      'Reward obscures a control',
    )
  }
  if (!journey) {
    await click('Resume')
    await wait(4800)
    await shot('badge')
    await check()
    for (const type of ['mouseDown', 'mouseUp'] as const)
      wc.sendInputEvent({ type, x: 387, y: 423, button: 'left', clickCount: 1 })
    await wait(260)
    assert.equal(snapshot().session.minutes, 1)
    await shot('afterClick')
    await click('Dismiss')
    await click('Settings')
    dispatch({ type: 'environment', value: { ...snapshot().settings, reduced: true, developer: true } })
    await click('Done')
    await click('Test mode')
    await click('Progression demo')
    await click('Finish quests')
    for (const [w, h] of [
      [436, 548],
      [436, 758],
      [940, 690],
    ]) {
      panel.setSize(w, h)
      await wait(220)
      await check()
      await js("document.querySelector('.rewardActions button').focus()")
      await key('Enter')
      await shot('expanded' + w + 'x' + h)
      assert(await js("!!document.querySelector('.trReward.expanded')"))
      await check()
      await js("document.querySelector('.rewardList').scrollTop=9999")
      await key('Tab')
      assert.equal(await js('document.activeElement.innerText'), 'Dismiss')
      await click('Show less')
    }
    await click('Dismiss')
    await click('Exit demo')
    await click('Normal timer')
    await click('Timer')
    await js(
      "document.querySelector('.controls .primary').click();document.querySelector('.controls .primary').click()",
    )
    await wait(850)
    assert(read(snapshot().session, Date.now()).running)
    await click('Restart timer')
    await click('Restart')
    assert(snapshot().active && snapshot().session.bank === 0)
    await click('Resume')
    await click('Pause')
    await click('End')
    await shot('end')
    await key('Escape')
    assert(snapshot().active)
    await click('End')
    await click('End session')
    assert(!snapshot().active && snapshot().review!.ms > 0)
    await click('Study')
    panel.setSize(436, 548)
    const longTitle = 'Chemistry' + 'x'.repeat(171)
    await fill('[aria-label="Quick add"]', longTitle)
    await click('+ Add')
    await shot('long')
    await click('', '.jTitle')
    await shot('edit')
    assert.equal(await js("document.querySelector('dialog [data-first]').scrollLeft"), 0)
    await key('Escape')
    await click('Start Focus')
    await shot('longPlan')
    await key('Escape')
    console.log('PASS badge, keyboard, reduced motion, repeated Start, restart and interrupted history')
    return
  }
  const title = 'Chemistry · Graph practice'
  await shot('first')
  await click('Study')
  await fill('[aria-label="Quick add"]', title)
  await click('+ Add')
  await click('Pin to Top 3')
  await click('All tasks')
  await fill('[aria-label="Filter by priority"]', 'Urgent')
  await fill('[aria-label="Maximum minutes"]', '15')
  await shot('filtered')
  await click('Clear filters')
  assert(await js("!!document.querySelector('.startFocus')"))
  await click('← Timer')
  await click('Routines')
  await click('+ New')
  await fill('.nameLabel input', 'Study pair')
  await fill('[aria-label="Minutes for phase 1"]', '1')
  await click('+ Add phase')
  await fill('[aria-label="Type for phase 2"]', 'Focus')
  await fill('[aria-label="Minutes for phase 2"]', '1')
  await fill('[aria-label="Name for phase 2"]', 'Plot results')
  await click('Save')
  await shot('routine')
  await click('Study')
  await click('Start Focus')
  await fill('dialog label:last-of-type select', 'pikachu')
  await shot('plan')
  await click('Start now')
  await wait(1400)
  await click('Pause')
  await click('Restart phase')
  await click('Restart')
  await click('Resume')
  await wait(2300)
  await click('Pause')
  const v = snapshot(),
    m = v.monitors.find((x) => x.id === v.session.monitor)!
  const f = locate(v.session, m, Date.now())
  const area = screen.getPrimaryDisplay().workArea
  cursor = {
    x: area.x + Math.round((f.x + 24 * f.scale) / m.dpi),
    y: area.y + Math.round((f.y + 27 * f.scale) / m.dpi),
  }
  await wait(950)
  const overlay = BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().endsWith('#overlay'))!
  assert(
    (
      await overlay.webContents.executeJavaScript("document.querySelector('.speech.shown')?.innerText")
    )?.includes(title),
  )
  console.log(
    'hover',
    await overlay.webContents.executeJavaScript("document.querySelector('.speech')?.innerText"),
  )
  await click('End')
  await shot('keep')
  await click('Keep studying')
  await click('Resume')
  await wait(61000)
  assert.equal(read(snapshot().session, Date.now()).phaseIndex, 1)
  await shot('phase2')
  await wait(61000)
  await shot('finished')
  assert.equal(snapshot().review?.phases.length, 2)
  if (await js("!!document.querySelector('.rewardActions [aria-expanded]')"))
    await click('', '.rewardActions [aria-expanded]')
  await shot('rewards')
  await click('', '.jFinished')
  await shot('reflect')
  await click('Finished the task')
  await click('Save')
  await shot('saved')
  assert.equal(snapshot().planner!.tasks[0].status, 'Completed')
  await click('Study')
  assert(
    await js(
      "!!document.querySelector('.topLine .studyAgain')&&!document.querySelector('.topLine .startFocus')",
    ),
  )
  await shot('completed')
  await click('Statistics')
  await wait(600)
  await shot('stats')
  await click('History')
  await wait(600)
  await click('', '.sessionHead')
  await shot('history')
  assert((await js('document.querySelector(".sessionItem").innerText')).includes(title))
  await click('← Routines')
  await click('Pokédex')
  await click('Charmander, unhatched')
  await click('Incubate Charmander')
  await shot('dex')
  await click('Cancel')
  assert(!snapshot().collection.egg)
  await click('Garden')
  await shot('garden')
  // The daily rotation can offer no short quest. Complete the remaining three
  // study minutes on those dates to earn an ordinary berry before feeding.
  if (!snapshot().garden.pantry.berries) {
    await click('Timer')
    await fill('[aria-label="Duration in minutes"]', '3')
    await click('Start')
    await wait(187000)
    assert(snapshot().garden.pantry.berries > 0)
    await click('Garden')
  }
  await click('Feed one')
  await wait(4500)
  await fill('[aria-label="Choose your next egg"]', 'charmander')
  await click('Incubate')
  await shot('egg')
  await click('Confirm Charmander')
  await shot('incubating')
  const result = snapshot()
  assert.equal(result.collection.egg?.species, 'charmander')
  assert.equal(result.garden.pantry.eaten, 1)
  console.log('PASS journey', result.review, result.trainer?.xp, result.garden.pantry)
}
run()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
