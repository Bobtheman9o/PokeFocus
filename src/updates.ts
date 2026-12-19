export type UpdateState = {
  automatic: boolean
  beta: boolean
  explicitChannel?: boolean
  checked?: number
  attempted?: number
  latest?: string
  notes: string[]
  skipped?: string
  later?: number
  viewed?: string
  status:
    | 'idle'
    | 'checking'
    | 'current'
    | 'available'
    | 'empty'
    | 'offline'
    | 'unavailable'
    | 'limited'
    | 'timeout'
    | 'invalid'
    | 'missing'
  warning?: string
}
export type UpdateCommand = { type: 'updates' } & (
  | { action: 'check' }
  | { action: 'automatic' | 'beta'; enabled: boolean }
  | { action: 'view' | 'later' | 'skip'; version: string }
)

export function shouldNotify(u: UpdateState, now: number) {
  return (
    u.status === 'available' &&
    !!u.latest &&
    u.skipped !== u.latest &&
    u.viewed !== u.latest &&
    (!u.later || u.later <= now)
  )
}
