# PokéFocus engineering guide

The owner is a beginner. Implement and test changes directly. Explain launch steps and visible changes in plain language. Preserve the double-click launcher and keep project files inside this directory. Read PROJECT_VISION.md and ROADMAP.md before extending scope.

## Local workflow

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
- src/route.ts converts time and measured dimensions into a pose, animation time and physical-pixel coordinates. Keep the 48-pixel box inside the work area. The overlay uses its own viewport and device pixel ratio. Scale to whole physical pixels. The slow-lap scheduler stays within one stride of the linear position, at most 50 device-independent pixels along an edge. A jump also has a small inward arc. Preserve exact lap endpoints.
- src/pikachu.ts draws independent pixel parts and caches distinct frames. Use the supplied portrait as the source. Keep animation separate from the clock. For another companion add a pose renderer, retaining the existing timing and route interfaces. Update the cache key when introducing new animated variables.
- src/index.tsx hosts the panel and canvas loop. src/meadow.ts draws the seeded preview background once. src/panel.css defines the handheld palette, buttons and type. Preserve crisp nearest-neighbor pixels, expressive silhouettes, readable controls and a clear hierarchy. The overlay must only draw the companion.
- No database or saved gameplay exists yet. Defer SQLite, routines, garden simulation, rewards, analytics and distribution to their roadmap milestones.
