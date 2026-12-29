# PokéFocus changelog

[Home](README.md) · [Roadmap](ROADMAP.md) · [Development workflow](docs/DEVELOPMENT.md)

Each milestone tag identifies a working code checkpoint. Versions of the local save format are listed separately. Dates follow the original Git commits.

## 6C.3 · Private release candidate for 0.9.0-beta.1

- Protect the timer when a double-click on Start lands on a newly visible control. Keep the companion menu steady while text loads.
- Explain when an egg can be selected, where extra berries come from and why restarted sessions may show more study time than planned.
- Leave unknown, unversioned SQLite files untouched. Save schema v8 and existing progress rules are unchanged.
- See the [Windows QA report](docs/milestone-6c3-report.md) and [proposed release notes](docs/release-v0.9.0-beta.1.md). Public distribution is pending owner review.

## 6C.2 · Release automation and optional update checks

- Check GitHub manually in Settings or opt into background checks. Choose stable or beta releases. View, postpone or skip a notice from the idle timer. Downloads and installation remain manual.
- Verify the portable archive, metadata and checksums on Windows. The [release workflow](docs/release-process.md) can prepare an editable draft after explicit approval and a matching version tag.
- Continue testing 0.9.0-beta.1 privately. No public version or save schema change.

## 6C.1 · Portable Windows beta

- Extract the Windows x64 ZIP and run PokeFocus.exe. Keep progress under Local AppData, independent of the application folder. Schema v8 remains unchanged.
- Use the tray for playback, Garden and Quit. Windows sign-in, minimise to tray and close to tray are opt-in. Settings now includes About, credits and backup access.
- Add an original seven-size icon and a [repeatable private build](docs/milestone-6c1-report.md). Public distribution remains pending.

## 6B.1 · Reliability and usability

- Review a session, study time and rewards before moving on. Restart a phase or timer without losing study time. Confirm End from either control surface.
- Put rewards in the page, keep completed pins, explain empty filters and confirm every egg choice.
- Improve keyboard navigation, compact layouts and chart readouts. [Read the evidence and limitations](docs/milestone-6b1-report.md). The save format remains v8.

## 5C.5 · Trainers and starter eggs

- Choose a first egg from Squirtle, Charmander and Bulbasaur. Complete the [seven-species collection](art/companions.png) and earn the final collection, study partner and friendship badges.
- Choose one of [four full-body trainers](art/trainers/README.md). Each has idle and celebration frames. The redesigned card pairs your trainer with the equipped Pokémon and exports at 960 × 600.
- Start a separate development profile under `.local/seven/`. Older saves stay in place.

## 5C · Trainer progression · 18 December 2026

SQLite v8 · verified pre-upgrade backup

- Introduced the [Trainer Card](docs/USER_GUIDE.md#trainer-card), trainer portraits, decorative frames, scenery, pins, garden effects and a privacy option for PNG export.
- Added 100 permanent levels, 64 badges across nine categories, three daily quests, one daily replacement and three Monday-based weekly challenges.
- Recognised existing study intervals and historical achievements. Kept historical harvests, eggs and friendship intact. Statistics now separate bonus berries and regular harvests.
- Added a skippable reward summary, an optional journal widget and the isolated Progression demo.

## 5B.5 · Character anatomy and animation · 18 December 2026

`milestone-5b.5` · owner approved the artwork · SQLite v7 unchanged

- Redrew paws, claws, flippers, feet and grips for all seven companions. Pikachu keeps its side-on run. Squirtle and Charmander crawl, Bulbasaur and Snivy use vines, Popplio glides and Mew floats.
- Refined waves, petting, drag release, pickup and carrying. Kept the timer and lap geometry intact. The Windows input shape follows the body and leaves vines, bubbles and sparkles click-through.
- Added [Inspect](docs/USER_GUIDE.md#inspect-an-animation-without-recording-your-desktop) to the Test mode viewer. Preserved the original frames from `d838082` in the [review gallery](art/review/README.md) alongside matching comparisons and two playback speeds.
- Added checks for clipping, variation, contact, basket alignment, clickable pixels and route timing.

## Settings · 18 December 2026

- Kept Pet size and Monitor on the main screen. Moved sound, movement and title privacy into [Settings](docs/USER_GUIDE.md#settings). Music uses the existing garden ambience. SFX adjusts taps independently of the completion chime.
- Added a saved Developer mode checkbox. Test mode stays hidden by default. Existing v7 profiles keep their saved audio levels.

## 5B · Study statistics · 18 December 2026

`milestone-5b` · SQLite v7

- Opened [Statistics](docs/USER_GUIDE.md#study-statistics) inside Study. Added shared filters, period comparisons, bar charts, subject and task details, activity maps, paginated history, reflection note editing and a companion podium.
- Added effective-dated goals, a weekly target, two types of streak, recorded growth dates, local session offsets and illustrated weekly reports. The v6 intervals remain the source of study time. Existing rewards are unchanged.
- Added local UTF-8 CSV and PNG export with private text off by default. Added an isolated fictional demo with five sizes, a Windows walkthrough and an automated 10,000-session worker benchmark.
- Preserved the previous build at `milestone-5a` (`c51def3`). Opening an older save creates a verified migration backup first.

## 5A · Study journal · 17 December 2026

`milestone-5a` · SQLite v6

- Added Today, Subjects and Upcoming, with an editable IB list, ten illustrated icons, daily goals, recurring tasks, subtasks and separate study dates and deadlines.
- Added two-click task or subject starts, private hover titles and optional reflections with a Study again shortcut.
- Added a productive time record for ordinary and linked sessions. It retains partial work and genuine repeated attempts. Rewards still require a completed eligible session.
- Fixed Desktop pet visibility after Test mode and the Interaction demo. Added an in-memory planner demo and [Windows checks](docs/DEVELOPMENT.md#testing).
- Preserved the v5 data and prior runs. No precise historical times were inferred.

## 4D · Interactive desktop companions · 17 December 2026

`milestone-4d` · SQLite v5

- Added a [hover clock and companion reactions](art/interactions.gif). Each companion greets you on the ground, walls and ceiling. Double-clicks have individual effects. Petting, repeated taps and dragging are cosmetic.
- Added a right-click menu with phase information, pause, resume, confirmed restart and end, panel and garden shortcuts and hide. Phase skipping remains deferred.
- Added Full, Study and Ghost modes, bubble and gesture settings, reduced-motion handling and a disposable interaction demo. Existing settings gain defaults on read.
- Added Windows silhouette, focus, capture and menu checks. Expanded automated coverage for fractional scaling, gesture timing, phase boundaries and duplicate rewards.

## Repository setup · 17 December 2026

- Established `main` for the private repository and preserved the existing commit history. Added `milestone-4c` at the verified garden build.
- Added Windows build and test automation, bug and feature forms, and rules for keeping local saves and credentials out of Git.
- Moved detailed operating instructions into the [user guide](docs/USER_GUIDE.md). Added architecture, development, asset and contribution guides. The application and save format are unchanged.

## 4C · Living garden · 17 December 2026

`milestone-4c` · `3dadbd8` · SQLite v5

- Added local-time lighting, four seasons, seven offline weather patterns and environmental reactions across the seven companions.
- Added nine permanent study-time decorations, optional synthesised audio, reduced motion and a temporary Environment demo with clean PNG export.
- Stored preferences separately. Verified earlier productive study counts toward decorations without reissuing rewards. [Compare the seasonal palettes](art/environment-review.png).

## 4B · Expanded collection · 17 December 2026

`milestone-4b` · `f4dd1b5` · SQLite v4

- Added Squirtle, Charmander, Bulbasaur, Snivy, Popplio and Mew, with further egg choices.
- Added practice delivery choices and redrew Pikachu’s basket grip. [Watch the roster](art/companions.gif).

## 4A · First hatch · 17 December 2026

`milestone-4a` · `0ba91e9` · SQLite v4

- Added the Pokédex, one incubating egg, a saved hatch reveal, nicknames, favourites and friendship badges.
- Preserved the companion assigned to each active run. Added isolated collection practice.

## 3 · Snorlax’s garden · 16 December 2026

`milestone-3` · `f491710` · SQLite v3

- Added basket pickup, garden arrival, seven berry designs, feeding and five permanent growth stages.
- Added a harvest ledger and recovery of pending deliveries. Older runs do not generate retroactive berries.

## 2 · Routines and recovery · 16 December 2026

`milestone-2` · `8a26bef` · SQLite v1–v2

- Added reusable ordered routines, one lap per phase, a four-lap practice mode and a single final celebration in `a6eb9a0`.
- Added local preferences, run plans, phase outcomes, verified backups and paused recovery. The checkpoint includes the next garden brief.

## 1.5 · Movement and animation · 16 December 2026

`milestone-1.5` · `c155aa2`

- Added a side-view run, a separate walk, three movement styles, meadow handoff, sleeping Snorlax and an animation viewer in `2296e43`.
- The checkpoint includes the routines brief. [Inspect the animation sheet](art/animation-review.png).

## 1 · Desktop prototype · 16 December 2026

`milestone-1` · `9542c8e`

- Introduced the Windows launcher, timer panel, transparent click-through overlay, Pikachu’s perimeter lap, display and size choices and short practice timers.
