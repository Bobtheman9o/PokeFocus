export const panelHidden = () => document.hidden || document.documentElement.hasAttribute('data-minimized')

export function onVisibility(refresh: () => void) {
  document.addEventListener('panelvisibility', refresh)
  document.addEventListener('visibilitychange', refresh)
  return () => {
    document.removeEventListener('panelvisibility', refresh)
    document.removeEventListener('visibilitychange', refresh)
  }
}

// The playhead belongs to the clock. Redraw immediately on restore without
// replaying any missed frames. Returning no delay leaves a still image.
export function whileVisible(frame: () => number | undefined) {
  let timer: number | undefined
  function refresh() {
    window.clearTimeout(timer)
    if (panelHidden()) return
    const ms = frame()
    if (ms !== undefined) timer = window.setTimeout(refresh, ms)
  }
  refresh()
  const unsubscribe = onVisibility(refresh)
  return () => {
    window.clearTimeout(timer)
    unsubscribe()
  }
}
