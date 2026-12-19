import { app, BrowserWindow, ipcMain, dialog, nativeImage } from 'electron'
import { join } from 'node:path'
import { writeFile } from 'node:fs/promises'
import { Worker } from 'node:worker_threads'
import { validRequest, type StatRequest, type Report } from '../src/statistics'
import type { Study } from './study'
import type { Saves } from './storage'

type Reply = Report | string
export function statistics(panel: BrowserWindow, root: string, study: Study, saves: Saves) {
  let worker: Worker | undefined,
    id = 0,
    saving = false
  const pending = new Map<number, (reply: Reply) => void>()
  const stop = () => {
    const old = worker
    worker = undefined
    if (old) void old.terminate()
    for (const done of pending.values()) done('Statistics closed.')
    pending.clear()
  }
  function query(command: StatRequest) {
    if (pending.size >= 8) return Promise.resolve('Please try again.')
    if (!worker) {
      const w = (worker = new Worker(
        app.isPackaged
          ? join(process.resourcesPath, 'app.asar.unpacked', 'build', 'statWorker.cjs')
          : join(__dirname, 'statWorker.cjs'),
        {
          workerData: join(root, 'data', 'study.sqlite'),
        },
      ))
      w.on('message', ({ id, reply }) => {
        pending.get(id)?.(reply)
        pending.delete(id)
      })
      w.on('error', () => {
        if (worker === w) stop()
      })
      w.on('exit', () => {
        if (worker === w) stop()
      })
    }
    return new Promise<Reply>((resolve) => {
      pending.set(++id, resolve)
      worker!.postMessage({ id, command })
    })
  }
  ipcMain.handle('statistics', async (event, c: StatRequest): Promise<Reply> => {
    if (
      event.sender !== panel.webContents ||
      event.senderFrame !== panel.webContents.mainFrame ||
      !study.journal ||
      !!study.session.mode !== study.statisticsDemo ||
      !validRequest(c, study.statisticsDemo)
    )
      return 'Unavailable'
    try {
      if (c.op === 'note' && !study.statisticsDemo)
        return saves.editNote(c.id, c.note) ? 'Saved' : 'This reflection is unavailable.'
      if (c.op !== 'export') return await query(c)
      if (saving) return 'A save dialog is already open.'
      saving = true
      try {
        const png = c.kind === 'Weekly report',
          ext = png ? 'png' : 'csv'
        const file = await dialog.showSaveDialog(panel, {
          title: 'Export ' + c.kind,
          defaultPath:
            'PokeFocus-' +
            c.kind.replaceAll(' ', '-') +
            '-' +
            (png ? c.query.from : c.query.period.replaceAll(' ', '-')) +
            '.' +
            ext,
          filters: [{ name: c.kind, extensions: [ext] }],
        })
        if (file.canceled || !file.filePath) return 'Cancelled'
        if (!file.filePath.toLowerCase().endsWith('.' + ext) || file.filePath.startsWith('\\\\'))
          return 'Choose a local .' + ext + ' file.'
        let bytes: Buffer
        if (png) {
          const pixels = Buffer.from(c.pixels!)
          for (let i = 0; i < pixels.length; i += 4) {
            const red = pixels[i]
            pixels[i] = pixels[i + 2]
            pixels[i + 2] = red
            pixels[i + 3] = 255
          }
          bytes = nativeImage.createFromBitmap(pixels, { width: 960, height: 680 }).toPNG()
        } else {
          const result = await query(c)
          if (typeof result !== 'string' || !result.startsWith('\uFEFF')) return 'Could not create CSV.'
          bytes = Buffer.from(result, 'utf8')
        }
        await writeFile(file.filePath, bytes)
        return 'Saved'
      } finally {
        saving = false
      }
    } catch {
      return 'Could not complete the request. Check the save location and try again.'
    }
  })
  panel.once('closed', stop)
  return stop
}
