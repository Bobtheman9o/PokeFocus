import { app, BrowserWindow, screen } from 'electron'
import { launch, snapshot, dispatch } from '../desktop/main'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { companions } from '../src/companions'

const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
launch(mkdtempSync(join(local, 'inspector-')), () => ({ x: -5000, y: -5000 }))
async function run() {
  await app.whenReady()
  await wait(1500)
  const panel = BrowserWindow.getAllWindows().find((w) => w.isFocusable())!
  const overlay = BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().endsWith('#overlay'))!
  const js = (s: string) => panel.webContents.executeJavaScript(s)
  const click = async (label: string, sel = 'button') => {
    assert(
      await js(
        `(()=>{const b=[...document.querySelectorAll('${sel}')].find(b=>b.innerText.trim()===${JSON.stringify(label)}&&!b.disabled);if(!b)return false;b.click();return true})()`,
      ),
      label,
    )
    await wait(150)
  }
  const choose = async (index: number, value: string) => {
    await js(
      `(()=>{const b=document.querySelectorAll('.inspector select')[${index}];b.value='${value}';b.dispatchEvent(new Event('change',{bubbles:true}))})()`,
    )
    await wait(110)
  }
  const save = async (name: string) => {
    await wait(150)
    const img = await panel.capturePage()
    writeFileSync(join(local, 'inspect-' + name + '.png'), img.toPNG())
    assert(
      await js("document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1"),
    )
  }
  const before = snapshot()
  dispatch({ type: 'mode', value: 10 })
  await wait(500)
  await click('Animation viewer')
  await click('Inspect')
  await click('Pause', '.inspector button')
  await choose(0, 'squirtle')
  await click('Next ›', '.inspector button')
  assert(await js("document.querySelector('.inspector figcaption').innerText.endsWith('2/10')"))
  await click('Compare', '.inspector label')
  await wait(600)
  assert(
    await js(
      "Array.from(document.querySelectorAll('.inspector canvas')).every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean))",
    ),
  )
  await save('pair')
  await choose(0, 'bulbasaur')
  await choose(2, 'Climbing')
  for (const label of ['Grid', 'Dark', 'Contacts', 'Hit mask', 'Silhouette'])
    await click(label, '.inspector label')
  await save('mask')
  await click('Compare', '.inspector label')
  await click('Hit mask', '.inspector label')
  await click('Silhouette', '.inspector label')
  for (const zoom of [1, 2, 3, 4, 8]) {
    await click(zoom + '×', '.scales button')
    assert.equal(await js("document.querySelector('.inspector canvas').clientWidth"), 48 * zoom)
  }
  await save('zoom')
  await choose(1, 'Carrying')
  for (const c of companions) await choose(0, c.id)
  assert.equal(await js("document.querySelector('.inspector canvas').width"), 64)
  await click('0.5×', '.inspector .speeds button')
  await click('Play', '.inspector button')
  await wait(470)
  assert(!(await js("document.querySelector('.inspector figcaption').innerText.endsWith('1/8')")))
  await click('Exit demo')
  dispatch({ type: 'size', value: 3 })
  const area = screen.getPrimaryDisplay().workArea
  for (const c of companions) {
    dispatch({ type: 'lab', value: { id: c.id, edge: 2, freeze: true, scene: 'Focus' } })
    await wait(350)
    const img = await overlay.capturePage({
      x: Math.floor(area.width / 2) - 72,
      y: 0,
      width: 144,
      height: 144,
    })
    assert(img.toBitmap().some(Boolean))
    writeFileSync(join(local, 'roof-' + c.id + '.png'), img.toPNG())
  }
  dispatch({ type: 'lab', value: null })
  dispatch({ type: 'mode', value: 0 })
  assert.deepEqual(snapshot().garden.pantry, before.garden.pantry)
  assert.deepEqual(snapshot().collection, before.collection)
  assert.deepEqual(snapshot().settings, before.settings)
  console.log(
    'PASS • inspector, frame stepping, zoom levels, baseline, comparison, playback, desktop gallery and isolation',
  )
}
run()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
