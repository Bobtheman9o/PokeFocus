# Milestone 6C.2 · Release automation and update notifications

**Private Windows beta, 0.9.0-beta.1.** [PR 10](https://github.com/Bobtheman9o/PokeFocus/pull/10) brought the portable build into main before this work. The app version and SQLite schema v8 remain unchanged. No version tag, fake release or public download was needed.

[Owner release instructions](release-process.md) · [Updating the app](updating.md) · [Earlier packaging checks](milestone-6c1-report.md)

## What users see

| Idle timer after an update check | Settings in the production ZIP |
| --- | --- |
| ![Simulated update in the idle timer](6c2/notification.jpg) | ![Production Settings](6c2/production.jpg) |

**Settings → Updates** shows the installed version, latest eligible release, last successful check and channel options. Automatic checks start off. Beta builds default to previews and stable releases. Stable builds default to stable releases alone. An explicit channel choice survives an upgrade.

The [checker](../desktop/updates.ts) starts five seconds after the packaged panel is ready when enabled and due. Enabling the preference can trigger an immediate check. A saved attempt limits automatic requests to one in 24 hours, including failed attempts. Manual requests bypass that interval. Concurrent checks share a single pending operation. A failed request retains the previous successful version and time without announcing an unverified update.

The app reads up to 100 entries from the [GitHub Releases API](https://docs.github.com/en/rest/releases/releases#list-releases). No credentials, account, analytics or study data are sent. It checks semantic versions, draft status, channel, exact official page URL and a nonempty uploaded Windows ZIP with the expected name. A fixed endpoint, no redirects, an eight-second timeout and a bounded response protect the study experience. Only two short text bullets are shown. The main process constructs the browser URL from the approved version. The updater never downloads, executes or replaces software.

The [notice](../src/UpdateViews.tsx) takes the place of the timer hint in normal page flow. There is no separate window, automatic focus change or animation. Remind Me Later suppresses it for a day, Skip This Version suppresses the matching release and View Update opens the browser on request. Settings still offers a valid skipped release. The app caches preferences and the latest result in a separate `updates.json` in the packaged profile.

## Windows evidence

- **Production EXE.** Extracted outside the checkout under a fresh path with spaces and Unicode. Launched directly with the earlier disposable Windows app-data profile. The [saved Garden sprint routine](6c2/updated.jpg) and minimise preference returned. A live manual check produced the [private or unavailable message](6c2/private.jpg). Quitting left no app process. SQLite quick_check passed and row-content hashes for all 35 tables were identical before and after. No live profile was used.
- **Simulated API.** A separate, disposable packaged copy supplied test responses in place of fetch. The UI, IPC, selection logic and notification controls used the packaged code. Screens show [initial Settings](6c2/settings.jpg), [checking](6c2/checking.jpg), [up to date](6c2/current.jpg), [offline](6c2/offline.jpg), [rate limit](6c2/limited.jpg), [empty list](6c2/empty.jpg), [malformed response](6c2/invalid.jpg) and [available release](6c2/available.jpg). Versions beta.2 and beta.3 and their notes are examples. No mock endpoint or test response ships in the real build.
- **Deferral and keyboard.** Remind Me Later [cleared the card](6c2/dismissed.jpg). A delayed check returned a different simulated release during a [running timer](6c2/studying.jpg). It stayed hidden through the [session review](6c2/review.jpg), then [appeared on the idle screen](6c2/deferred.jpg). Shift+Tab reached [Skip This Version](6c2/keyboard.jpg) and Enter removed the notice. Enter also initiated manual checks. Escape returned to the timer. The footer may require scrolling when a notice is present.
- **Local checks.** Strict build, 177 automated tests, actionlint 1.7.12 and the production packaging command passed. The [update tests](../tests/updates.test.ts) exercise request failures, untrusted input, version ordering, channel transitions and saved choices. The [release tests](../tests/release.test.ts) validate lockfile and tag mismatches, prerelease flags and generated notes with temporary fixtures. Tests exposed an incorrect relative path in the test harness. Using an absolute temporary output path fixed it. An early PowerShell verifier hit a signing restriction. The final [archive check](../tools/verify-zip.mjs) uses Node and Windows tar.exe with relative paths. No Windows security settings changed.

## Release automation

The [workflow](../.github/workflows/release.yml) packages on a manual run, a v-prefixed tag or a pull request changing the release setup. Its read-only Windows job uses pinned actions, a locked install, optional lint, strict build, tests and a version-matched ZIP. It checks archive membership, extracts all 29 files, compares each with the unpacked build, verifies EXE and ASAR metadata and checks SHA-256 before uploading the ZIP and SHA256SUMS.txt as a temporary Actions artifact. There is no separate project lint script today.

Only an explicit manual request on main enables a separate write job. It checks the existing tag against the workflow commit, rejects duplicate release or draft names, generates notes from [PR categories](../.github/release.yml), fills the [editable template](../.github/release-template.md) and requests a draft with the two files. No job publishes. Release preparation is serialised per version. For hosted results, inspect [GitHub Actions](https://github.com/Bobtheman9o/PokeFocus/actions). Local test results above do not establish that the draft job ran.

## Remaining checks before distribution

- A private repository cannot serve anonymous release information. Live public release discovery, a browser handoff to a real published update, real version tags, draft creation and asset publication are untested. The request reads one page, so an eligible version outside the latest 100 entries may be missed.
- Test the actual downloaded ZIP, Windows startup registration after a move, shortcuts, sleep and multiple displays on clean Windows 10 and 11 x64 machines. This walkthrough used the Windows 11 development PC.
- Review licensing, character and artwork permissions, a private security contact, signing and dependency findings. The build remains unsigned and Windows may warn users. Final public distribution review belongs to 6C.3.
