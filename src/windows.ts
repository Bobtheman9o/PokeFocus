export const switches = ['startup', 'minimise', 'close'] as const
export type Preference = (typeof switches)[number]
export type WindowsInfo = Record<Preference, boolean> & {
  updates: import('./updates').UpdateState
  version: string
  runtime: string
  warning?: string
}
export type WindowsCommand =
  | import('./updates').UpdateCommand
  | { type: 'windowPreference'; key: Preference; enabled: boolean }
  | { type: 'folder'; target: 'data' | 'backups' | 'licences' }
  | { type: 'tray' | 'closePanel' }
