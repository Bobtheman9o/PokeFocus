export const switches = ['startup', 'minimise', 'close'] as const
export type Preference = (typeof switches)[number]
export type WindowsInfo = Record<Preference, boolean> & {
  version: string
  runtime: string
  warning?: string
}
export type WindowsCommand =
  | { type: 'windowPreference'; key: Preference; enabled: boolean }
  | { type: 'folder'; target: 'data' | 'backups' | 'licences' }
  | { type: 'tray' | 'closePanel' }
