// The playhead belongs to the clock. Redraw immediately on restore without
// replaying any missed frames. Returning no delay leaves a still image.
export function whileVisible(frame: () => number | undefined) {
  let timer: number | undefined
  function refresh() {
    window.clearTimeout(timer)
    if (document.hidden) return
    const ms = frame()
    if (ms !== undefined) timer = window.setTimeout(refresh, ms)
  }
  refresh()
  document.addEventListener('visibilitychange', refresh)
  return () => {
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', refresh)
  }
}
