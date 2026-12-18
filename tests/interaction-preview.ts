import type { BrowserWindow } from 'electron'
import { spawnSync } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import { dispatch } from '../desktop/main'
import { preferences, type Lab } from '../src/touch'

// Capture only the app's own renderer. The caption and illustrated cursor
// are review aids and never appear on a user's desktop during normal use.
export async function preview(
  overlay: BrowserWindow,
  pad: BrowserWindow,
  lab: Lab,
  mid: number,
  floor: number,
  move: (x: number, y: number) => void,
) {
  const frames: Buffer[] = []
  const w = 540,
    h = 356
  const rect = { x: mid - w / 2, y: floor - h, width: w, height: h }
  await overlay.webContents.insertCSS(`
 #stage{position:fixed;left:${rect.x}px;top:${rect.y}px;width:${w}px;height:${h}px;overflow:hidden;background:linear-gradient(#98caff,#bfe6fb 62%,#ffe8b7);font:32px/1 'Jersey 10';color:#47322b}
 #stage:before{content:'';position:absolute;inset:0;background:#98cf93;clip-path:polygon(0 76%,8% 76%,8% 79%,17% 79%,17% 83%,24% 83%,24% 87%,34% 87%,34% 91%,70% 91%,70% 83%,79% 83%,79% 80%,85% 80%,85% 77%,94% 77%,94% 74%,100% 74%,100% 100%,0 100%)}
 #stage:after{content:'';position:absolute;inset:auto 0 0;height:18px;background:#a2d752;border-top:5px solid #d5ef76;box-shadow:0 -4px #72ad73}
 #caption{position:absolute;background:#fff2cf;padding:6px 12px;left:15px;top:17px;font-size:26px;box-shadow:3px 0 #45302b,-3px 0 #45302b,0 3px #45302b,0 -3px #45302b,3px 5px #44303855}
 #stage b{position:absolute;bottom:40px;left:18px;font:24px 'Jersey 10';color:#385c4c}
 #stage i{position:absolute;background:#fffcf0;height:12px;width:78px;top:142px;left:34px;box-shadow:12px -10px #fffcf0,32px -20px #fffcf0,22px 4px #fffcf0,392px -62px #fffcf0,414px -72px #fffcf0,432px -82px #fffcf0,456px -62px #fffcf0}
 #stage em{position:absolute;bottom:27px;right:20px;font:25px 'Jersey 10';color:#356d45}
 #tip{position:fixed;width:22px;height:29px;z-index:3;clip-path:polygon(0 0,100% 64%,58% 64%,84% 91%,60% 100%,37% 71%,0 94%);background:#342338}
 #tip:after{content:'';position:absolute;inset:4px;clip-path:inherit;background:#fff8df}
 `)
  await overlay.webContents.executeJavaScript(
    `document.body.insertAdjacentHTML('afterbegin','<div id="stage"><div id="caption"></div><i></i><b>PokéFocus</b><em>✿　✿</em></div><div id="tip"></div>')`,
  )
  const mark = async (text: string) => {
    await overlay.webContents.executeJavaScript('caption.textContent=' + JSON.stringify(text))
  }
  const point = async (dx: number, dy: number) => {
    const x = mid + dx,
      y = floor + dy
    move(x, y)
    await overlay.webContents.executeJavaScript(
      'void Object.assign(tip.style,' + JSON.stringify({ left: x + 'px', top: y + 'px' }) + ')',
    )
  }
  const frame = async (n = 1) => {
    for (let i = 0; i < n; i++) {
      const start = Date.now()
      await wait(38)
      const im = await overlay.capturePage(rect)
      frames.push(im.resize({ width: w, height: h, quality: 'good' }).toBitmap())
      await wait(Math.max(0, 66 - (Date.now() - start)))
    }
  }
  const press = async (kind: string) => {
    const bounds = pad.getBounds(),
      area = overlay.getContentBounds()
    await pad.webContents.executeJavaScript(
      'window.companion.press(' +
        JSON.stringify(kind) +
        ',' +
        (area.x + mid + 10 - bounds.x) +
        ',' +
        (area.y + floor - 49 - bounds.y) +
        ')',
    )
  }
  const tap = async () => {
    await press('down')
    await wait(36)
    await press('up')
  }
  const near = () => point(10, -49),
    away = () => point(105, -98)
  await mark('Hover for time')
  await away()
  await frame(4)
  await near()
  await frame(25)
  await mark('Click to wave')
  await tap()
  await away()
  await frame(19)
  await mark('Double-click')
  await near()
  await frame(2)
  await tap()
  await wait(60)
  await tap()
  await away()
  await frame(19)
  await mark('Pet gently')
  for (const x of [3, 20, 37, 19, 3, 20, 36, 19, 3]) {
    await point(x, -51)
    await frame()
  }
  await away()
  await frame(19)
  await mark('Drag and release')
  await near()
  await frame(2)
  await press('down')
  for (let i = 1; i <= 19; i++) {
    await point(10 + Math.round(110 * Math.sin(i / 8)), -49 - 8 * i)
    await frame()
  }
  await press('up')
  await frame(15)
  await mark('Five quick taps')
  await near()
  await frame(2)
  for (let i = 0; i < 5; i++) {
    await tap()
    await frame(2)
  }
  await away()
  await frame(22)
  await mark('Meet Squirtle')
  dispatch({ type: 'lab', value: { ...lab, id: 'squirtle' } })
  await frame(7)
  await near()
  await frame(2)
  await tap()
  await wait(50)
  await tap()
  await away()
  await frame(16)
  dispatch({ type: 'touch', value: { ...preferences, mode: 'Ghost' } })
  const result = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pixel_format',
      'bgra',
      '-video_size',
      w + 'x' + h,
      '-framerate',
      '15',
      '-i',
      'pipe:0',
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      '-loop',
      '0',
      'art/interactions.gif',
    ],
    { input: Buffer.concat(frames) },
  )
  if (result.status !== 0) throw Error(result.error?.message || String(result.stderr))
  console.log('Interaction preview', frames.length, 'frames')
}
