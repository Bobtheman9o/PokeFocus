# Art, audio and third-party credits

[Home](../README.md) · [Product vision](../PROJECT_VISION.md) · [Contribution guidelines](../CONTRIBUTING.md)

PokéFocus is an unofficial fan project with no affiliation with Nintendo, Game Freak or The Pokémon Company. Pokémon names, designs, trademarks and third-party artwork remain with their respective rights holders. Private repository access does not confer redistribution rights. The owner has not chosen an open-source licence for PokéFocus.

## Reference material

These images were supplied for visual guidance. The record below distinguishes reference files from the code that renders the app. The original source links and permission terms were not supplied for every image.

| Material | How it was used | Source record |
| --- | --- | --- |
| [Pikachu portrait](../art/pikachu-reference.webp) and [running pose](../art/running-reference.png) | Colour, silhouette, expression and side-view movement | Supplied character references. [Pikachu](../src/pikachu.ts), [gaits](../src/gaits.ts) and [basket grip](../src/pikaCarry.ts) draw frames locally. |
| [Snorlax garden](../art/garden-reference.webp) | Woodland composition, palette and sleeping pose | Supplied signed reference. The visible mark appears to read **NANDO.PX**. The original file retains the mark. Artist identity and permission terms need confirmation. |
| [Berry chart](../art/berry-reference.png) and [pixel reference](../art/berry-pixels.png) | Fruit shapes, highlights and colours | Supplied images. [Drawing code](../src/drawing.ts) renders seven berry designs sharing one balance. |
| Squirtle, Charmander, Bulbasaur, Snivy, Popplio and Mew | The six additional companion designs | Supplied character references. Adaptations are in [friend art](../src/friendArt.ts), [faces](../src/friendFaces.ts) and [movement](../src/friendPixels.ts). The original six input images are outside this repository. |

The [clearing](../src/clearing.ts), [Snorlax](../src/snorlax.ts), [eggs](../src/eggArt.ts), [environment](../src/landscape.ts) and [decorations](../src/decorations.ts) use pixel drawing routines. The [earlier companion icon](../art/icon.png) remains historical artwork. The current [original sprouting clock](../packaging/mark.png) combines an open book, clock and leaves. The [pixel generator](../tools/icon.mjs) draws a separate small glyph and writes the [Windows ICO](../packaging/PokeFocus.ico) in seven sizes. [Portable screenshots](milestone-6c1-report.md) use a fictional study task.

## Companion review

The [5B.5 gallery](../art/review/README.md) uses the supplied references above and the project's existing character drawings. [Wall poses](../src/wallArt.ts), [limbs](../src/friendLimbs.ts) and [grips](../src/grips.ts) draw the revised silhouettes in code. The [frame atlas](../art/review/baseline.png) preserves the seven matching entries from `d838082`. The [inspector screenshot](../art/review/inspector.png) shows a disposable Test mode profile.

## Trainers and cards

The owner supplied two PNGs. The [team leaders](../art/references/trainer-team-leaders.png) carry a visible Metarupx credit. The [Red reference](../art/references/trainer-red.png) has no verified artist credit. Lossless WebP copies of the [leaders](../art/references/trainer-team-leaders.webp) and [Red](../art/references/trainer-red.webp) decode to the same RGBA pixels as the PNGs. Retain the original files and visible attribution. Distribution rights remain unverified.

[Four full-body sprites](../src/trainers.ts) adapt the poses, colours and costumes in hand-authored pixel layers. [Card artwork](../src/trainerArt.ts) draws the scenery, frames, pins and badge stamps. The [review gallery](../art/trainers/README.md) includes the earlier artwork for comparison only. The collectible card and level-up preview reuse the existing companion registry. [Card](../art/trainer-card.png), [style](../art/trainer-style.png), [objectives](../art/trainer-quests.png), [trophies](../art/trainer-trophies.png) and the [level-up loop](../art/trainer-level.gif) use the fictional Rowan profile. The [first badge](../art/trainer-badge.gif) uses a fresh demo profile.

## Study journal

The ten subject glyphs in [JournalArt](../src/JournalArt.tsx) use original pixel patterns and the subject colour. The illustrated banner reuses the project meadow and companion renderer. No new fonts or downloaded icon sets are needed.

[Today](../art/planner-today.png), [editor](../art/planner-editor.png), [subjects](../art/planner-subjects.png), [calendar](../art/planner-calendar.png) and [reflection](../art/planner-reflection.png) come from the fictional planner demo. The [hover bubble](../art/planner-hover.png) is a transparent overlay capture during a one-minute test with a fictional Physics task. See the [interactive checks](DEVELOPMENT.md#interactive-windows-checks) for the capture workflow.

The [overview](../art/stats-overview.png), [activity maps](../art/stats-activity.png), [subjects](../art/stats-subjects.png), [breakdown](../art/stats-breakdown.png), [history](../art/stats-history.png), [podium](../art/stats-companions.png) and [weekly report](../art/stats-weekly.png) are captures of the fictional Statistics demo. The [weekly illustration](../src/StatDetails.tsx) reuses the meadow, Snorlax and existing companion art. The charts use HTML, CSS and the same journal glyphs.

## Previews

The [6B.1 screenshots](milestone-6b1-report.md) show the existing local artwork in Windows Electron panels and quick menus. Tasks, statistics and trainer data come from disposable profiles.

| Generator | Tracked output |
| --- | --- |
| [sheet.ts](../tools/sheet.ts) | [Pose sheet](../art/animation-review.png) and [icon](../art/icon.png) |
| [anatomy.ts](../tools/anatomy.ts) | [Before and after](../art/review/comparison.png), [basket grips](../art/review/basket.png), [full speed](../art/review/full.gif) and [half speed](../art/review/half.gif) |
| [garden-sheet.ts](../tools/garden-sheet.ts) | [Growth and feeding sheet](../art/garden-review.png) and [delivery animation](../art/garden-preview.gif) |
| [collection-sheet.ts](../tools/collection-sheet.ts) | [Egg designs](../art/collection-review.png) and [hatch animation](../art/hatching.gif) |
| [trainer-sheet.ts](../tools/trainer-sheet.ts) | [Trainer poses](../art/trainers/README.md), [idle](../art/trainers/idle.gif) and [celebrations](../art/trainers/celebration.gif) |
| [roster-sheet.ts](../tools/roster-sheet.ts) | [Companion sheet](../art/companions.png) and [roster animation](../art/companions.gif) |
| [environment-sheet.ts](../tools/environment-sheet.ts) | [Seasonal sheet](../art/environment-review.png) and [weather animation](../art/environment.gif) |
| [interaction-preview.ts](../tests/interaction-preview.ts) | [Interaction loop](../art/interactions.gif) from disposable app frames with a drawn pointer and a sample background |

The greetings, holds, expressions and petting poses extend the seven companion sprites. The [pixel effects and speech pointer](../src/TouchArt.tsx) are drawn in code. The preview includes no user desktop, study history or saved names.

The [running loop](../art/running-preview.gif) and panel screenshots are earlier milestone previews. Their layouts can differ from the latest build. Keep only reviewed app images with sample data. The blue strip in the garden animation represents the desktop. [Rendering commands](DEVELOPMENT.md#preview-art) use pngjs and optional local FFmpeg for the GIFs.

## Fonts and sound

The renderer imports Latin font files from Fontsource. Each package includes its own **SIL Open Font License 1.1** text. Retain the package notices if distributing the fonts.

| Typeface | Credit from the package notice | Local notice after installation |
| --- | --- | --- |
| Jersey 10 | The Soft Type Project Authors, 2023 | `node_modules/@fontsource/jersey-10/LICENSE` |
| Press Start 2P | The Press Start 2P Project Authors, 2012. Reserved Font Name “Press Start 2P” | `node_modules/@fontsource/press-start-2p/LICENSE` |
| Nunito | The Nunito Project Authors, 2014 | `node_modules/@fontsource/nunito/LICENSE` |

The [Web Audio implementation](../src/sound.ts) synthesises ambience, taps and the completion chime locally using noise, filters and scheduled tones. It contains no game music or sampled Pokémon sounds.

## Release materials

The [widescreen preview](../release-video/PokeFocus-Widescreen.mp4) is a 36-second promotional video in the repository. It includes character art, interface scenes, a fictional study example, audio and captions. The packaged app generates its own sound separately. Confirm production credits and permission for music, narration, effects and images before sharing the video. The short berry caption assumes productive study in completed sessions.

The [6C.3 captures](milestone-6c3-report.md) use isolated Windows profiles with fictional data, including accelerated progress for the garden and Trainer Card. The timer may show a monitor model. The video, reference files and QA captures are outside the portable ZIP.

## Software and future distribution

[package.json](../package.json) lists direct dependencies. [package-lock.json](../package-lock.json) records resolved versions and package licence metadata. Electron, React, React DOM, Vite, esbuild, tsx, Prettier and pngjs use MIT terms. TypeScript uses Apache-2.0. Electron also ships separate Chromium and third-party notices.

The [portable build](../tools/package-win.mjs) uses electron-builder, resedit, the Electron archive and fuse tools, and yazl. These tools are build dependencies. The release checker bundles semver in the main process. The ZIP includes its ISC licence and the other dependency notices alongside [private beta credits](../packaging/Credits.txt).

Before any public release, confirm permissions and attribution for each reference and character, review dependency notices, and obtain the owner’s decision on project licensing. Record the creator, source, permission terms, modifications and intended use of any new third-party file in this guide.
