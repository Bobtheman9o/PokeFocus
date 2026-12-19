import { launch, snapshot } from '../desktop/main'
import { app, BrowserWindow } from 'electron'
import { join } from 'node:path'
import { mkdirSync, mkdtempSync, writeFileSync, readdirSync } from 'node:fs'
import { Saves } from '../desktop/storage'
import { initial } from '../src/session'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'

const root = join(__dirname, '..', '.local')
mkdirSync(root, { recursive: true })
const path = mkdtempSync(join(root, 'environment-'))
const dir = join(path, 'data')
const saves = new Saves(dir, 1)
saves.save(undefined, {
  run: { id: 'fixture', startedAt: 0 },
  session: { ...initial(1), minutes: 80, since: 0 },
  now: 80 * 60000,
})
saves.acknowledge(saves.pantry().revision)
saves.close()
launch(path)
async function check() {
  await app.whenReady()
  await wait(970)
  const panel = BrowserWindow.getAllWindows().find((w) => !w.webContents.getURL().endsWith('#overlay'))!
  panel.setTitle('Environment preview test')
  panel.setResizable(true)
  panel.webContents.setAudioMuted(true)
  const js = (s: string) => panel.webContents.executeJavaScript(s)
  const click = async (q: string) => {
    await js('document.querySelector(' + JSON.stringify(q) + ').click()')
    await wait(125)
  }
  const choose = async (q: string, id: string) => {
    await js(
      '(()=>{const s=document.querySelector(' +
        JSON.stringify(q) +
        ");s.value='" +
        id +
        "';s.dispatchEvent(new Event('change',{bubbles:true}))})()",
    )
    await wait(150)
  }
  const capture = async (tag: string) => {
    await wait(150)
    console.log(
      tag,
      await js(
        "(()=>{const m=document.querySelector('main');return [m.scrollHeight-m.clientHeight,m.scrollWidth-m.clientWidth,[...document.querySelectorAll('button,b')].filter(s=>s.scrollWidth>s.clientWidth+1).map(s=>s.innerText)]})()",
      ),
    )
    writeFileSync(join(root, 'ui-' + tag + '.png'), (await panel.capturePage()).toPNG())
  }
  await js(`(()=>{
 window.audio=[]
 window.AudioContext=class extends AudioContext {constructor(){
  super()
  this.meter=this.createAnalyser()
  this.meter.fftSize=4096
  window.audio.push(this)
 }}
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(node,...args){
  if(node===this.context.destination&&this.context.meter)connect.call(this,this.context.meter)
  return connect.call(this,node,...args)
 }
 window.times=[]
 const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect
 proto.clearRect=function(...args){
  if(this.canvas.closest('.scene')){
   const start=performance.now()
   queueMicrotask(()=>window.times.push(performance.now()-start))
  }
  return clear.apply(this,args)
 }
 })()`)
  assert(await js("document.querySelector('.labToggle')===null"))
  await capture('home')
  assert(await js("document.querySelector('#monitor').options.length>0"))
  const priorSize = snapshot().session.size
  await click('.focusHome .row .group button:nth-child(3)')
  assert.equal(snapshot().session.size, 3)
  await click('.focusHome .row .group button:nth-child(' + priorSize + ')')
  await click('.petButton')
  await capture('preferences')
  assert(await js("!!document.querySelector('#style')&&!document.querySelector('#monitor')"))
  await click('#developerMode')
  const volume = async (label: string, n: number) => {
    await js(`(()=>{
  const label='${label}',n=${n}
  const el=document.querySelector('[aria-label="'+label+'"]')
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,n)
  el.dispatchEvent(new Event('input',{bubbles:true}))
  })()`)
    await wait(180)
  }
  await volume('Music', 62)
  assert.equal(snapshot().settings.ambience, 62)
  assert.equal(snapshot().settings.effects, 25)
  await volume('SFX', 17)
  assert.equal(snapshot().settings.effects, 17)
  assert.equal(snapshot().settings.ambience, 62)
  await capture('developer')
  await click('.prefLinks button')
  await click('.touchHeading button')
  await click('.prefLinks button:last-child')
  await click('.envBar button')
  await click('.petButton')
  await click('.modeTabs button:nth-child(3)')
  await capture('garden')
  await click('.customise')
  await capture('settings')
  const tab = (n: number) => click('.envTabs button:nth-child(' + n + ')')
  const setting = (n: number, v: string) => choose('.envOptions>label:nth-child(' + n + ') select', v)
  const pos = await js(
    "(()=>{const b=document.querySelector('.level input').getBoundingClientRect();return {x:Math.round(b.left+9),y:Math.round(b.top+b.height/2)}})()",
  )
  panel.webContents.sendInputEvent({ type: 'mouseDown', button: 'left', clickCount: 1, ...pos })
  await wait(100)
  panel.webContents.sendInputEvent({
    type: 'mouseMove',
    modifiers: ['leftbuttondown'],
    x: pos.x + 20,
    y: pos.y,
  })
  await wait(75)
  panel.webContents.sendInputEvent({
    type: 'mouseUp',
    button: 'left',
    clickCount: 1,
    x: pos.x + 20,
    y: pos.y,
  })
  await wait(125)
  assert.ok(snapshot().settings.particles < 25, 'The slider drag must persist')
  await setting(1, 'Sunrise')
  await setting(2, 'Snow')
  await setting(3, 'Winter')
  assert(snapshot().settings.developer)
  await tab(2)
  await click('.ornaments button:first-child')
  await capture('decor')
  assert.deepEqual(snapshot().settings.enabled, ['flowers'])
  const real = snapshot()
  panel.setSize(436, 548)
  await capture('compact-decor')

  await click('.envBar button')
  await capture('compact-garden')
  await click('.modeTabs button:first-child')
  await click('.petButton')
  await capture('compact-sound')
  await click('.petButton')
  await click('.labToggle')
  panel.setSize(436, 870)
  await capture('test')
  await click('.viewers button:last-child')
  await setting(1, 'Night')
  await setting(2, 'Heavy rain')
  await setting(3, 'Autumn')
  await click('.sizes button:last-child')
  await capture('climate')
  await js('window.times=[]')
  await wait(1250)
  const samples: number[] = await js('window.times')
  console.log(
    'Busy render samples',
    samples.length,
    'mean ms',
    samples.reduce((a, b) => a + b, 0) / samples.length,
    'peak ms',
    Math.max(...samples),
  )
  assert.ok(samples.length >= 5)
  await click('.envBar button:last-child')
  await wait(200)
  console.log(await js("document.querySelector('.conditions').textContent"))
  assert.equal(readdirSync(join(path, 'photos')).length, 1)
  await click('.switches button:last-child')
  await wait(220)
  const still = () => js("document.querySelector('.scene canvas+canvas').toDataURL()")
  const frozen = await still()
  await wait(2120)
  assert.ok(frozen === (await still()))
  await click('.switches button:last-child')
  await click('.previewOptions button')
  await tab(2)
  await capture('demo-decor')
  await tab(3)
  await capture('sound')
  assert.equal(await js('window.audio.length'), 0)
  await click('.switches button')
  for (const v of [
    'Gentle rain',
    'Forest',
    'Morning birds',
    'Crickets',
    'Soft wind',
    'Campfire',
    'Follow garden',
  ])
    await choose('.envOptions select', v)
  await click('.listen')
  console.log('Audio contexts', await js('window.audio.map(c=>c.state)'))
  assert.deepEqual(await js('window.audio.map(c=>c.state)'), ['running'])
  const peak = await js(
    '(()=>{const a=new Float32Array(4096);window.audio[0].meter.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))})()',
  )
  console.log('Muted test audio sample peak', peak)
  assert.ok(peak > 0.001 && peak < 1)
  await click('header button[aria-label="Minimize"]')
  await wait(600)
  assert.ok(panel.isMinimized())
  assert.ok(await js("document.documentElement.hasAttribute('data-minimized')"))
  await js('window.times=[]')
  await wait(1400)
  assert.equal(await js('window.times.length'), 0)
  panel.restore()
  await wait(450)
  assert.ok(!(await js("document.documentElement.hasAttribute('data-minimized')")))
  assert.ok(await js('window.times.length>0'))
  await tab(1)
  panel.setSize(436, 548)
  await capture('compact-demo')
  await click('header .petButton')
  assert.equal(readdirSync(join(path, 'photos')).length, 1)
  await wait(390)
  assert.deepEqual(await js('window.audio.map(c=>c.state)'), ['closed'])
  await click('.labToggle')
  assert.deepEqual(snapshot().settings, real.settings)
  assert.deepEqual(snapshot().garden.pantry, real.garden.pantry)
  assert.deepEqual(snapshot().collection, real.collection)
  await click('.petButton')
  await click('#developerMode')
  await click('.petButton')
  assert(await js("document.querySelector('.labToggle')===null"))
  console.log('Environment preview, reduced motion, photos, visibility, audio and isolation passed', path)
}
check()
  .then(() => app.quit())
  .catch((err) => {
    console.error(err)
    app.exit(1)
  })
