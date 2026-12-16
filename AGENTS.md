# PokéFocus engineering guide

The owner is a beginner. Implement and test changes directly. Explain launch steps and visible changes in plain language. Preserve the double-click launcher and keep project files inside this directory. Read PROJECT_VISION.md and ROADMAP.md before extending scope.

## Local workflow

- The local tag `milestone-1` points to the original working prototype at `9542c8e`. Inspect with `git show milestone-1:src/route.ts`. Preserve the owner's current work when comparing versions.

- Use Windows with Node 22.12+ on the Node 22 line and npm. The existing installation is ready. A fresh checkout needs `npm ci` and an initial Electron runtime download.
- `npm run build` type-checks strict TypeScript, bundles React with Vite into dist, and emits CommonJS main and preload bundles into build using esbuild. The Windows launcher uses these existing files. Always rebuild after changes.
- `npm start` builds and launches. Close the running panel first. The single-instance lock will otherwise focus the old instance.
- `npm test` runs deterministic session, geometry and pixel tests. `npm run sheet` regenerates art/animation-review.png and art/icon.png from the sprite code.
- `npm run smoke` requires an unlocked interactive Windows desktop with PokéFocus closed. This separate integration entry builds the app, samples only its own windows, writes panel previews to .local, and checks a real minimized ten-second lap, alpha, bounds, focusability, stacking, visibility and reset. The optional command `node_modules\\.bin\\electron.cmd build/smoke.cjs --click-test` places the pet over the panel switch for 60 seconds. Click through Pikachu onto the switch to pass.
- Recheck normal and test layouts, keyboard use, position scrubbing, animation transitions and quit. Report physical display scenarios separately from simulated tests. Keep generated build, dist, node_modules and .local out of version control.
- Use small typed functions and pure helpers. Format with Prettier, single quotes, no semicolons and a print width of 108.

## Responsibilities

- desktop/main.ts owns session state, window lifecycle, display enumeration and the single-instance lock. Keep the overlay transparent, unframed, shadowless, click-through, non-focusable and absent from the taskbar. Use showInactive and verify always-on-top after showing. Use Windows workArea, including its origin. Keep the panel independent. Closing it quits the app.
- desktop/preload.ts exposes only snapshot subscription and typed commands. Keep the sandbox, context isolation, disabled Node integration, denied remote navigation, restrictive CSP, sender checks and runtime validation. Never expose raw Electron or filesystem APIs to the renderer. Ship fonts and assets locally.
- src/session.ts contains the command reducer and time projection. Bank elapsed milliseconds on pause. The two renderers derive time from shared timestamps. No progress depends on render frequency, panel visibility or an interval counter. A manual change to the Windows clock can affect this prototype.
- src/route.ts maps elapsed time to physical pixels. The overlay uses its own viewport and device pixel ratio. Keep the 48-pixel box inside the work area at whole physical pixel scales. Deterministic movement blocks balance their time and distance exactly. Use distance for stride phase and elapsed time for blinks, shifts of weight and corner actions. Tests in tests/pacing.test.ts sample the actual scheduler at five durations and three styles. Keep offsets bounded and preserve exact lap endpoints.
- src/clips.ts holds frame counts and playback intervals. src/pixels.ts provides integer raster operations. src/gaits.ts contains authored contact and spine positions. src/pikachu.ts draws the remaining poses and caches frames. Use the supplied portrait as the source. Include all visible variants in the cache key. Keep sprite art independent of timer logic.
- src/index.tsx hosts the panel and transparent canvas loop. src/meadow.ts draws the seeded background. src/Garden.tsx draws the separate Snorlax scene and Pikachu's handoff. The first 640 ms belong to the timer. The last 2.1 seconds of landing and celebration happen after zero. The main process schedules visibility updates even with the panel minimized. A manually enabled idle pet skips the run-out. Keep Snorlax off the desktop.
- src/Viewer.tsx has a private playhead. Reuse the production clips and route for previews without sending changes to the live timer. src/panel.css defines the handheld palette, buttons and typography. Preserve crisp pixels and readable controls.
- No database or saved gameplay exists yet. Defer SQLite, routines, feeding, rewards, growth, analytics and distribution to their roadmap milestones.
