<p align="center">
  <img src="art/icon.png" width="96" height="96" alt="PokéFocus pixel-art Pikachu logo">
</p>

<h1 align="center">PokéFocus</h1>

<p align="center">
  <strong>One lap per study phase. A basket of berries to bring home.</strong><br>
  A Windows focus timer with a pixel-art desktop companion and a garden that grows with your study time.
</p>

<p align="center">
  <img src="docs/stack.svg" width="568" alt="Windows 11 · Electron 45 · React 19 · TypeScript 5.9 · SQLite">
</p>

<p align="center">
  <a href="#windows-setup">Get started</a> ·
  <a href="docs/USER_GUIDE.md">User guide</a> ·
  <a href="docs/DEVELOPMENT.md">Development</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="ROADMAP.md">Roadmap</a>
</p>

![Rain at sunset, fireflies and a lantern at night, and blossoms in a spring shower](art/environment.gif)

**Milestone 6C.3 · Private Windows beta candidate.** [Final QA report](docs/milestone-6c3-report.md) · [Update checks](docs/updating.md) · [Release workflow](docs/milestone-6c2-report.md) · [Portable build and screenshots](docs/milestone-6c1-report.md) · [Reliability changes](docs/milestone-6b1-report.md) · [Original design audit](docs/design-audit.md)

[Releases](https://github.com/Bobtheman9o/PokeFocus/releases) lists downloads when available. This repository is private. There is no public download yet.

**Windows 10 or 11 on an Intel or AMD x64 PC** is the target. Tested on Windows 11. When a release is available, expand **Assets** and choose **PokeFocus-v0.9.0-beta.1-Windows-x64.zip** for this beta. The two **Source code** downloads are for developers.

Right-click the Windows ZIP, choose **Extract All**, open the extracted **PokeFocus** folder and double-click **PokeFocus.exe**. Keep the folder together. No installer or programming tools are needed. This private beta is unsigned. If Windows warns you and you cannot verify the source, stop. The [included readme](packaging/README.txt) covers moving, updating and removing it.

Start a timer and watch your companion leave Snorlax’s garden. As you work, it travels around the edge of your screen. Minimise the panel and hover over your friend to check the time.

## Your Trainer Card

![A fictional Trainer Card and the level-up celebration](art/trainer-level.gif)

![Four trainers in their idle poses](art/trainers/idle.gif)

[View the trainer gallery](art/trainers/README.md) · [See the exported card](art/trainers/card-red.png)

Every productive minute earns **1 XP**, even if you stop a session early. Choose Classic Red, Valor, Mystic or Instinct, frame your favourite scenery and pin three of the **64 badges** to your card. Export a PNG with your name and study figures hidden. XP stays with you when you take time away.

Three daily quests and three weekly challenges offer XP, extra berries and new styles. A rest day protects your streak. [Meet your trainer](docs/USER_GUIDE.md#trainer-card) · [See the level curve](docs/PROGRESSION.md) · [Explore the trophy cabinet](art/trainer-trophies.png)

| Daily and weekly goals | Trainers and scenery |
| --- | --- |
| ![Quest board](art/trainer-quests.png) | ![Customising a card](art/trainer-style.png) |

## Pick your next task

Open **Study**, type a task and press **Enter**. Pin your Top 3, then choose **Start Focus → Start now**. Your companion takes the first lap. If you stop 15 minutes into a 25-minute timer, your task keeps those 15 minutes. Finish sessions for study berries. Quest bonuses go directly into the basket.

![Study journal with Today’s Top 3, daily progress and workload in the fictional planner demo](art/planner-today.png)

| Subjects | Upcoming |
| :---: | :---: |
| ![Subject icons, totals and tasks](art/planner-subjects.png) | ![Monthly study dates and deadlines](art/planner-calendar.png) |
| Use your own list or start with ten editable IB subjects. | Pick a study day and keep the original deadline. |

[Task editor](art/planner-editor.png) · [Desktop timer](art/planner-hover.png) · [Optional reflection](art/planner-reflection.png) · [Planner guide](docs/USER_GUIDE.md#study-journal)

Adjust **Pet size** and **Monitor** directly on the timer. Open **Settings** for Music (garden ambience), SFX, timer chime, movement, privacy and interactions. The development launcher also offers **Developer mode**. Tick it and choose **Done** to reveal Test mode. All demo instructions below apply to that build.

**Try it first** in **Test mode → Study planner demo**. The example schoolwork and ten-second laps run in memory. Exit to discard the practice journal.

## A year in pixels

Open **Study → Statistics** to see how study sessions add up. Pick a bar to revisit the sessions behind it, check where you spent time by subject, or open a day in your activity map. A stop after 15 minutes still leaves 15 minutes of work in your journal.

| [Study time and goals](art/stats-overview.png) | [Activity and habits](art/stats-activity.png) |
| :---: | :---: |
| ![Stacked study times, goal markers and Pikachu](art/stats-overview.png) | ![Annual green activity squares and hours of study](art/stats-activity.png) |
| [Weekly report](art/stats-weekly.png) | [Companion podium](art/stats-companions.png) |
| ![Snorlax and Pikachu beside a weekly recap](art/stats-weekly.png) | ![Three study companions on the podium](art/stats-companions.png) |

These previews use fictional data. Explore it under **Test mode → Statistics demo**. Your journal works offline, including [session history](art/stats-history.png), [subject timelines](art/stats-breakdown.png) and local CSV or PNG export. [Read the statistics guide](docs/USER_GUIDE.md#study-statistics).

## Say hello on your desktop

<p align="center"><img src="art/interactions.gif" width="540" alt="Hover countdown, a wave, electric sparks, petting, drag and release, and Squirtle’s greeting"></p>

Click for a wave, double-click for a special greeting or stroke your companion’s head. Right-click for **Pause**, **Resume** and other quick controls. Only the visible sprite responds. You can still click through the speech bubble. Choose **Settings → Interactions → Study** for a quieter lap or **Settings → Interactions → Ghost** to click through everything. [Try the interaction demo](docs/USER_GUIDE.md#say-hello).

## A study session in motion

<img align="right" src="art/running-preview.gif" width="136" alt="Pikachu running in side view">

Set a **1–180 minute timer** or build a routine with named phases. Change the order, repeat a phase or duplicate a routine for a different subject. Each phase gets one lap. Choose a monitor, one of four sizes and a Natural, Continuous or Energetic pace.

The built-in **Study Session** lasts 30 minutes.

| Preparation | Focus | Review | Break | At the finish |
| :---: | :---: | :---: | :---: | :--- |
| 3 min | 17 min | 5 min | 5 min | **25 productive minutes · 5 berries** |

Only completed timers and routines earn a regular harvest. Breaks are excluded. Spare productive minutes carry over, so completing a three-minute timer and a two-minute timer earns one berry. If you quit mid-session, the next launch offers **Resume** or **Discard**.

## Meet the companions

Watch Squirtle crawl upside down and Popplio glide on bubbles. [Compare all seven companions](art/review/comparison.png) · [Watch at full speed](art/review/full.gif) · [Watch at half speed](art/review/half.gif)

Open **Test mode → Animation viewer → Inspect** to compare the original and revised poses one frame at a time. The [review gallery](art/review/README.md) includes runs, wall climbs, reactions and basket grips.

![Pikachu, Squirtle, Charmander, Bulbasaur, Snivy, Popplio and Mew running, celebrating and carrying baskets](art/companions.gif)

Start with **Pikachu**. In the [Garden](art/choose-egg.png), choose **Squirtle**, **Charmander** or **Bulbasaur**. Your first egg needs 30 productive minutes in completed sessions. The other two take an hour each. Snivy, Popplio and Mew take 3, 6 and 12 hours.

The **Pokédex** keeps nicknames, favourites and friendship progress. The companion you start a session with earns the credit for finishing it. Five friendship levels unlock cosmetic badges. [See the incubation times and friendship levels](docs/USER_GUIDE.md#meet-your-first-new-companion).

## Back in the garden

| Bring home the harvest | Welcome a new friend |
| :---: | :---: |
| <img src="art/garden-preview.gif" width="297" alt="Basket pickup, garden delivery and Snorlax eating berries"> | <img src="art/hatching.gif" width="330" alt="A spotted egg cracks open and Squirtle appears"> |
| Feed Snorlax one berry or up to five at once. Growth is permanent across five sizes. | Hatch a ready egg when you choose. Give the new companion a nickname or equip it for your next lap. |

**Garden → Customise** follows the local clock through sunrise, daytime, golden hour, sunset and night. Four seasons and seven offline weather patterns change the sky, foliage, ground and light. Choose your own combination, reduce motion or turn on the optional synthesised soundscapes. Audio starts off.

Nine decorations unlock from lifetime productive study in completed sessions, from a flower patch at one hour to a golden statue at 100 hours. Time away never costs progress.

**Try it in a minute.** With the timer stopped, open **Test mode → Environment demo**. Preview all the decorations, run a day in 72 seconds or use **Photo** to save a clean garden PNG. Garden and Collection demos let you try feeding and hatching with temporary progress.

[All 20 seasonal palettes](art/environment-review.png) · [Growth and feeding](art/garden-review.png) · [Companion pose sheet](art/companions.png) · [Routine controls](art/routines.png)

## Windows setup

For the portable ZIP, follow the download steps at the top of this page. The steps below are for development. Only the development build offers Test mode and the demos shown in this guide.

For a fresh copy, use Windows 11, Git for Windows and a recent **Node.js 22.x** with npm. The tested version is **22.23.1**. You need access to the private repository and an internet connection for the first install.

1. Open PowerShell in a folder where you want to keep the project.
2. Run the following commands. Complete GitHub’s browser sign-in if Git prompts you.

```powershell
git clone https://github.com/Bobtheman9o/PokeFocus.git
cd PokeFocus
npm ci
npm run build
```

3. Double-click **[Start PokeFocus.cmd](Start%20PokeFocus.cmd)** in File Explorer. Keep it in the project folder. On first launch, Electron may download its Windows runtime.

**Already set up?** Double-click the launcher. Ordinary study works offline. After pulling code changes, rebuild before using the launcher again.

## Saves and backups

The portable app keeps its own saves under `%LOCALAPPDATA%\PokeFocus`. Open **Settings → About PokéFocus → App data** to find them. Updating or removing the extracted folder leaves this progress in place. No development data is imported automatically.

The development launcher continues the 5C.5 profile. The earlier development profile remains in its original folder. Progress lives in `.local/seven/data/study.sqlite` on this computer. Git excludes the entire `.local/` folder, including backups, photos and test profiles. **Pushing the repository does not back up your study progress.**

PokéFocus keeps three rolling verified saves and separate pre-upgrade copies under `.local/seven/data/backups/`. For a recovery, close the app first and preserve the original folder. [Follow the backup and restore guide](docs/USER_GUIDE.md#find-your-saves-or-restore-a-backup).

## Development

Electron runs the Windows panel and transparent overlay. React and TypeScript drive the controls, Canvas draws the pixel art, Web Audio synthesises the sound and Node’s built-in SQLite stores progress. Vite and esbuild package the renderer and desktop code.

After the Windows setup, use `npm start` to rebuild and launch. Close an idle instance first. Run `npm test` before committing. The [Windows workflow](.github/workflows/windows.yml) runs a clean install, build and automated tests on pushes and pull requests to `main`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the exact dependencies in the lockfile. |
| `npm run build` | Check strict TypeScript and build the panel, overlay, main process and preload. |
| `npm start` | Build and run the desktop app. |
| `npm test` | Run automated timing, pixel, environment, collection and storage tests. |
| `npm run dev` | Rebuild and launch the development profile. |
| `npm run dist:win` | Build the Windows x64 folder in `release/win-unpacked`. |
| `npm run dist:zip` | Build and verify the versioned ZIP and SHA256SUMS.txt in `release`. See [Release process](docs/release-process.md). |
| `npm run smoke` | Check desktop movement, routines and rewards on an interactive Windows desktop. |
| `npm run environment-smoke` | Check layouts, photo export, visibility and muted audio on an interactive desktop. |
| `npm run interaction-smoke` | Check the hover timer, capture cancellation, pause, resume, restart, End, Ghost and demo isolation on Windows. |
| `npm run reliability-smoke` | Replay the compact reward click, keyboard navigation, restart, early end and long task checks. Add `-- --journey` for a two-minute task session on Windows. |
| `npm run planner-smoke` | Check the journal, task laps, privacy, reflection, screenshots and compact layout on Windows. |
| `npm run statistics-smoke` | Exercise chart navigation, keyboard controls, demo isolation, exports and responsive layouts on Windows. |
| `npm run progression-smoke` | Check the Trainer Card, private export, rewards, narrow layouts and demo isolation. |
| `npm run inspector-smoke` | Check frame stepping, zoom levels, overlays and comparisons in a disposable Windows profile. |
| `npm run anatomy` | Render the character review sheets. Add `-- --gif` for full and half speed loops. |
| `npm run sheet` | Regenerate the Pikachu pose sheet and app icon. |
| `npm run garden-sheet` · `npm run collection-sheet` | Render garden and hatching review sheets. |
| `npm run trainer-sheet -- --gif` | Draw the trainers, individual frame sheets and both animation loops with FFmpeg. |
| `npm run roster-sheet` · `npm run environment-sheet` | Render the companion and seasonal review sheets. |

The last four sheet commands accept `-- --gif` with FFmpeg on PATH. [Development and testing](docs/DEVELOPMENT.md) explains the disposable profiles, extra checks and Git workflow.

### Project structure

| Location | Contents |
| --- | --- |
| [desktop/](desktop/) | Electron windows, typed bridge, session management and SQLite |
| [src/](src/) | React views, study journal, timer logic, companion animation, garden and audio |
| [art/](art/) · [tools/](tools/) | App icon, reference art, previews and their renderers |
| [tests/](tests/) | Automated suites and separate interactive checks |
| [docs/](docs/) | [User guide](docs/USER_GUIDE.md), [architecture](docs/ARCHITECTURE.md), [development](docs/DEVELOPMENT.md) and [assets](docs/ASSETS.md) |
| [.github/](.github/) | Windows CI and issue forms |

## Roadmap and known limits

- **5C.5** brings seven Pokémon, three starter eggs to choose from and four animated trainers. **5C** adds permanent levels, daily and weekly objectives, trophies, decorative unlocks and a printable Trainer Card. **5B.5** added species-specific movement, revised grips and an [animation inspector](docs/USER_GUIDE.md#inspect-an-animation-without-recording-your-desktop).
- **Implemented through 5B** — offline statistics, history, daily and weekly goals, illustrated reports, study journal, linked sessions, desktop laps, interactive companions, custom routines, recovery, garden rewards, companion collection, weather, decorations and optional sound.
- **Quick controls** show the next phase. Skipping remains deferred until the reward engine can exclude skipped work.
- **Historical coverage** — detailed time begins with recorded study intervals. Goal history and dated growth milestones start with the statistics update.
- **Private beta** — Windows x64 ZIP with separate user data and optional tray controls. See the [roadmap](ROADMAP.md) and [project vision](PROJECT_VISION.md).
- **Current limits** — unsigned beta, local saves, northern-calendar seasons and a simulated forecast. Clock changes can affect timing. Mixed-DPI monitors, auto-hidden taskbars, long sleep/wake cycles and exclusive fullscreen apps need further physical testing.

See [Contributing](CONTRIBUTING.md) for change review, testing and privacy expectations.

## Credits and rights

PokéFocus is an **unofficial fan project** with no affiliation with Nintendo, Game Freak or The Pokémon Company. Pokémon names, characters and associated artwork belong to their respective rights holders. Reference artwork was supplied for this project. The pixel animations are rendered by the code in this repository.

The interface uses Jersey 10, Press Start 2P and Nunito through Fontsource. [Asset credits and provenance](docs/ASSETS.md) lists the references, font authors, third-party notices and outstanding permissions. No open-source licence has been selected for this project.
