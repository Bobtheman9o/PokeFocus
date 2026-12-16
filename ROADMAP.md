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
- [ ] Refine the fast corner handoffs with additional arm and foot contact frames after user feedback.

## 2 · Routines and local saves

- [ ] Add reusable preparation, focus, review and break phases with custom names, durations and ordering. One phase equals one lap.
- [ ] Introduce SQLite, migrations and local backups for preferences, routines, sessions and progression.

## 3 · Garden and rewards

- [ ] Build Snorlax’s woodland garden with sleep and feeding animations.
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
