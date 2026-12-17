import { atmosphere } from './atmosphere'
import { clearing } from './clearing'
import { egg, nest, nestX, nestY } from './eggArt'
import { percent, type Egg } from './collection'
import { palette, subjectSurface } from './palettes'
import { paintLand } from './landscape'
import type { Environment } from './environment'
import type { Session } from './session'
import type { Scene } from './rewards'
import type { Surface } from './drawing'

// Keep the illustrated terrain in its own layer. At steady light levels
// the only work per frame is moving scenery and foreground subjects.
export function gardenFrame(bg: Surface, g: Surface, wide: boolean) {
  let last = '',
    p: ReturnType<typeof palette>,
    subjects: Surface
  return (e: Environment, s: Session, scene: Scene, now: number, incubating?: Egg | null) => {
    if (last !== e.key) {
      p = palette(e)
      paintLand(bg, wide, e, p)
      subjects = subjectSurface(g, e, p)
      last = e.key
    }
    atmosphere(g, e, p, now, wide)
    if (wide && incubating) {
      nest(subjects)
      egg(subjects, nestX, nestY, incubating.rarity, percent(incubating), e.reduced ? 0 : now)
      nest(subjects, true)
    }
    clearing(subjects, s, scene, now, wide, e)
  }
}
