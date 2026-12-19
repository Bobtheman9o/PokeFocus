import { contextBridge, ipcRenderer } from 'electron'
import type { Command, Snapshot } from '../src/session'
import type { StatRequest, Report } from '../src/statistics'
import type { Target, EventKind, Quick, Signal } from '../src/touch'

if (!location.hash)
  ipcRenderer.on('panel-minimized', (_, hidden: boolean) => {
    document.documentElement?.toggleAttribute('data-minimized', hidden)
    document.dispatchEvent(new Event('panelvisibility'))
  })

const bridge = {
  exportCard(pixels: Uint8ClampedArray): Promise<string> {
    if (location.hash) return Promise.resolve('Unavailable')
    return ipcRenderer.invoke('card-export', pixels)
  },
  statistics(command: StatRequest): Promise<Report | string> {
    if (location.hash) return Promise.resolve('Unavailable')
    return ipcRenderer.invoke('statistics', command)
  },
  visit(callback: (destination: 'garden' | 'settings') => void) {
    const listener = (_: unknown, destination: unknown) =>
      callback(destination === 'settings' ? 'settings' : 'garden')
    ipcRenderer.on('visit', listener)
    return () => {
      ipcRenderer.off('visit', listener)
    }
  },
  points(callback: (s: Signal) => void) {
    const listener = (_: unknown, s: Signal) => callback(s)
    ipcRenderer.on('point', listener)
    return () => {
      ipcRenderer.off('point', listener)
    }
  },
  arm(epoch: number, frame: Target | null) {
    if (location.hash === '#overlay') ipcRenderer.send('contact', epoch, frame)
  },
  press(kind: EventKind, x?: number, y?: number) {
    if (location.hash === '#contact') ipcRenderer.send('press', kind, x, y)
  },
  quick(action: Quick, confirmed = false) {
    if (location.hash === '#quick') ipcRenderer.send('quick', action, confirmed)
  },
  photoResult(callback: (file: string | null) => void) {
    const listener = (_: unknown, file: string | null) => callback(file)
    ipcRenderer.on('photo', listener)
    return () => {
      ipcRenderer.off('photo', listener)
    }
  },
  watch(callback: (data: Snapshot) => void) {
    const listener = (_: unknown, data: Snapshot) => callback(data)
    ipcRenderer.on('snapshot', listener)
    ipcRenderer.send('ready')
    return () => {
      ipcRenderer.off('snapshot', listener)
    }
  },
  send(command: Command) {
    if (!location.hash) ipcRenderer.send('command', command)
  },
}
contextBridge.exposeInMainWorld('companion', bridge)
declare global {
  interface Window {
    companion: typeof bridge
  }
}
