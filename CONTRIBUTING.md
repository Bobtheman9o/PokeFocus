# Contributing to PokéFocus

This private project welcomes changes from authorised collaborators. Start with the [vision](PROJECT_VISION.md), [roadmap](ROADMAP.md) and [engineering guide](AGENTS.md). Use the [development guide](docs/DEVELOPMENT.md) for Windows setup, the full test matrix and release steps.

## Report a problem or suggest a feature

Open an issue using the **Bug report** or **Feature request** form. Include a short reproduction with fictional data, the milestone or commit, Windows version and relevant display settings. Describe the expected behaviour separately from what happened. A cropped image of the app in Test mode is often enough.

For a save problem, preserve the original files first. Keep databases, backups, logs, personal study details, credentials and full desktop recordings out of issues and commits. Report suspected vulnerabilities or leaked credentials using [SECURITY.md](SECURITY.md).

## Make a change

1. Inspect `git status -sb` and the current branch. Preserve any existing work. Start a larger change from an up-to-date `main` on a focused branch such as `codex/compact-garden`.
2. Keep the change scoped. Preserve the double-click launcher, click-through desktop pet, local-only saves and temporary practice modes. Put new rules in typed, testable functions and keep rendering separate from reward accounting.
3. Use strict TypeScript and the existing Prettier style with single quotes, no semicolons and a 108-column print width. Include tests for changes to timing, rewards, storage or artwork.
4. Run `npm run build` and `npm test`. For visual changes, inspect the normal and compact layouts and run the relevant [interactive checks](docs/DEVELOPMENT.md#interactive-windows-checks). Use disposable profiles.
5. Update the relevant guide, [changelog](CHANGELOG.md) and [roadmap](ROADMAP.md) for a milestone. Record any new artwork, sound or font sources in [ASSETS.md](docs/ASSETS.md).
6. Stage only the intended files. Review `git diff --cached` and `git diff --cached --check`. Commit with a subject that names the user-visible result, then push the branch to the verified private origin.

## Review and merge

Open a pull request against `main` for a feature branch. Include a short summary, test results, a safe visual preview if useful and any migration or rollback notes. Distinguish real hardware checks from simulated timing and geometry. Wait for the Windows workflow and resolve failures before merging.

Use the [release checklist](docs/release-process.md) for packaging changes. Leave version tags and release approval to the owner. Keep `main` stable. Never force-push, move an existing milestone tag or overwrite another person’s work. If the branch diverges, fetch and inspect both histories first.

No open-source licence has been selected. Do not introduce a licence, externally sourced media, public releases or a visibility change without the owner’s decision. Preserve third-party notices and identify any permissions still needed.
