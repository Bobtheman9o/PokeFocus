import { contextBridge, ipcRenderer } from 'electron'
import type { Command, Snapshot } from '../src/session'

const bridge = {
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
    if (location.hash !== '#overlay') ipcRenderer.send('command', command)
  },
}
contextBridge.exposeInMainWorld('companion', bridge)
declare global {
  interface Window {
    companion: typeof bridge
  }
}
