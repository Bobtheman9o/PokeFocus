import { avatars } from '../src/progression'
import { app, BrowserWindow, dialog, nativeImage } from 'electron'
import { dispatch, launch, snapshot } from '../desktop/main'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const local = join(__dirname, '..', '.local')
mkdirSync(local, { recursive: true })
const folder = mkdtempSync(join(local, 'progression-'))
launch(folder, () => ({ x: -5000, y: -5000 }))
async function run() {
  await app.whenReady()
  await wait(1500)
  const panel = BrowserWindow.getAllWindows().find((w) => w.isFocusable())!
  const js = (s: string) => panel.webContents.executeJavaScript(s)
  const click = async (label: string, sel = 'button', delay = 190) => {
    assert(
      await js(
        `(()=>{const b=[...document.querySelectorAll('${sel}')].find(b=>!b.disabled&& (b.innerText.trim()===${JSON.stringify(label)}||b.getAttribute('aria-label')===${JSON.stringify(label)}));if(!b)return false;b.click();return true})()`,
      ),
      label,
    )
    await wait(delay)
  }
  const photo = async (name: string) => {
    await wait(220)
    const img = await panel.capturePage()
    writeFileSync(join(local, 'tr-' + name + '.png'), img.toPNG())
    const overflow = await js(
      "(()=>{const el=document.querySelector('.trainer')||document.querySelector('main');return [el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]})()",
    )
    console.log(name, overflow)
    assert(overflow[0] <= 2)
  }
  await photo('timer')
  await click('Trainer')
  await photo('new')
  const original = snapshot().settings
  dispatch({ type: 'environment', value: { ...original, reduced: true } })
  await wait(300)
  assert(snapshot().settings.reduced)
  const sample = () => js("document.querySelector('.trCard').toDataURL()")
  const still = await sample()
  await wait(2100)
  assert(still === (await sample()), 'Reduced motion should freeze the trainer and companion')
  dispatch({ type: 'environment', value: original })
  await wait(300)
  await click('Style')
  await click('Journal quest summary', 'label')
  assert(!snapshot().trainer!.profile.widget)
  await click('Journal quest summary', 'label')
  await click('← Timer')
  await click('Study')
  await js("document.querySelector('.questMini summary').click()")
  await photo('journal')
  await click('← Timer')
  await click('Settings')
  await js("document.querySelector('#developerMode').click()")
  await wait(180)
  await click('Done')
  const real = snapshot()
  await click('Test mode')
  await photo('test')
  await click('Progression demo')
  await photo('card')
  await click('Hide name and study stats', 'label')
  let filePath = join(folder, 'export.png')
  dialog.showSaveDialog = async () => ({ canceled: false, filePath })
  await click('Export PNG', 'button', 600)
  assert.deepEqual(nativeImage.createFromPath(filePath).getSize(), { width: 960, height: 600 })
  await photo('private')
  await click('Hide name and study stats', 'label')
  await click('Quests')
  await photo('quests')
  await js("document.querySelector('.trQuest button').click()")
  await wait(200)
  assert(snapshot().trainer!.replaced)
  await click('Finish quests')
  await photo('summary')
  await click('Dismiss')
  await click('Trophies')
  await photo('trophies')
  await click('All badges')
  await photo('all')
  await click('Long term')
  await click('Style')
  await photo('style')
  for (const [i, name] of avatars.entries()) {
    await click(name)
    assert.equal(snapshot().trainer!.look.avatar, name)
    const scene = i % 2 ? 'Orchard' : 'Moonrise'
    await js(
      `(()=>{const s=document.querySelector('.trStyle select');s.value='${scene}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`,
    )
    await wait(240)
    assert.equal(snapshot().trainer!.look.background, scene)
    filePath = join(local, 'export-' + i + '.png')
    await click('Export PNG', 'button', 510)
    assert.deepEqual(nativeImage.createFromPath(filePath).getSize(), { width: 960, height: 600 })
  }
  await photo('avatar')
  await click('Trainer Card')
  async function frames(prefix: string) {
    if (!process.argv.includes('--gif')) return
    for (let i = 0; i < 36; i++) {
      const img = await panel.capturePage()
      writeFileSync(join(local, prefix + i + '.png'), img.toPNG())
      await wait(62)
    }
  }
  await click('Level up', 'button', 5)
  await frames('rank')
  await photo('level')
  await click('Dismiss')
  await click('+4 levels')
  await photo('multiple')
  await click('Dismiss')
  await click('Unlock badge')
  await photo('badge')
  await click('Dismiss')
  await click('New')
  await click('Unlock badge', 'button', 5)
  await frames('badge')
  await photo('first')
  await click('Dismiss')
  panel.setSize(428, 650)
  await photo('small')
  await click('Quests')
  await photo('smallquests')
  await click('Exit demo')
  await click('Normal timer')
  const final = snapshot()
  assert.deepEqual(final.trainer, real.trainer)
  assert.deepEqual(final.garden.pantry, real.garden.pantry)
  assert.deepEqual(final.collection, real.collection)
  console.log('Progression demo, export and isolation passed.')
}
run()
  .then(() => app.quit())
  .catch((e) => {
    console.error(e)
    app.exit(1)
  })
