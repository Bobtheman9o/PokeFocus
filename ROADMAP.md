# PokéFocus roadmap

## 1 · Desktop companion — working prototype

- [x] Local Windows launcher and two Electron windows.
- [x] Cream pixel-art panel with animated meadow preview, timer, pause, resume, reset, end, show/hide, minimize and quit.
- [x] Custom 1–180 minute laps, four pet sizes and a display selector.
- [x] Transparent click-through, non-focusable overlay aligned with the selected work area. Display fallback and recalculation on display changes.
- [x] Counterclockwise time-based route, bounded rests, jumps, wall grabs, ascent, overhead travel, descent, landing and celebration.
- [x] Thirteen animated poses adapted from the supplied Pikachu reference. See the [pose sheet](art/animation-review.png).
- [x] 10, 30 and 60 second tests, position slider, pose preview and live status.
- [x] Automated timing, geometry, animation and Windows overlay checks. Live 10-second test, manual pause/resume, reset, click-through and exit checks.
- [ ] Verify on separate physical monitors with different scaling, negative origins, monitor disconnection and taskbars on different edges. Check an auto-hidden taskbar while it slides out.
- [ ] Soak-test actual long sessions, Windows sleep/wake, unusual scaling and exclusive fullscreen apps. Review speed and power use on lower-end hardware.

## 1.5 · Character and movement — implemented

- [x] Continuous pear-shaped standing silhouette, small tucked paws, expressive blinks, ear and tail movements, washing, yawns and cheek sparks.
- [x] Separate eight-frame walk and ten-frame quadrupedal run with distance-driven footfalls. Added a hop, transitions to standing, alternating grips, a one-paw look down and corner actions.
- [x] Continuous, Natural and Energetic movement styles with bounded changes in speed. Natural is the default.
- [x] Sleeping Snorlax in the original meadow, moving belly, shadow and drifting Zs. Pikachu runs out at Start and returns after landing and celebrating. The idle desktop switch still works.
- [x] Independent viewer with 24 clips, frame stepping, speed controls, pixel grid, walk/run comparison and a camera following the real scheduling algorithm.
- [x] [Updated sprite review](art/animation-review.png), [control panel](art/control-panel.png) and [test mode](art/test-mode.png). Live 10-second Windows laps and direct click-through checks.
- [x] Sampled full schedules at 50 ms intervals for all three styles. These are simulated time measurements at a 1920 × 1080 work area and 2× size. Ground walk time excludes the initial garden exit. Longest stop counts repeated rounded desktop coordinates on any edge.

| Minutes | Natural ground time walking | Longest Natural stop | Longest stop across styles |
| ---: | ---: | ---: | ---: |
| 3 | 79.5% | 1.10 s | 1.10 s |
| 5 | 72.7% | 1.85 s | 1.85 s |
| 17 | 72.7% | 2.30 s | 2.30 s |
| 25 | 70.4% | 2.40 s | 2.60 s |
| 50 | 74.0% | 2.75 s | 3.25 s |

- [ ] Collect owner feedback on the walk cadence, grip transitions and how often the quiet gestures occur. Fast test laps cap the animation rate for readability, so foot contact can slide at high speeds.

## 2 · Routines and local saves

- [ ] Add reusable preparation, focus, review and break phases with custom names, durations and ordering. One phase equals one lap.
- [ ] Introduce SQLite, migrations and local backups for preferences, routines, sessions and progression.

## 3 · Garden and rewards

- [ ] Expand the sleeping meadow into an interactive woodland garden with feeding animations.
- [ ] Connect session completion to a berry basket pickup, desktop exit and garden arrival. Award each basket once.
- [ ] Add feeding and permanent Snorlax growth.

## 4 · Collection and personalization

- [ ] Add more companions with individual movement styles, a collection and egg incubation.
- [ ] Add decorations, day and night lighting, optional sound effects and ambient music.

## 5 · Study planning and reflection

- [ ] Add tasks, subjects, daily and weekly goals, study history and analytics.

## 6 · Windows release

- [ ] Review asset permissions for distribution, test offline installation and upgrades, and package with Electron Builder.
- [ ] Verify scaling, accessibility, clean shutdown and recovery across supported Windows configurations.
