# How to prepare a PokéFocus release

**For a test build, do only step 2.** That produces a Windows ZIP without creating a tag, a release or a public download. The repository is private. The app cannot authenticate to see private releases. Keep the repository private until the owner decides otherwise.

## 1. Choose and approve a version

| Change | Example |
| --- | --- |
| Another test of the same beta | 0.9.0-beta.1 → 0.9.0-beta.2 |
| First stable release | 1.0.0 |
| Fixes only | 1.0.0 → 1.0.1 |
| New backwards-compatible features | 1.0.1 → 1.1.0 |
| Breaking changes | 1.1.0 → 2.0.0 |

The number in [package.json](../package.json) controls the app, file details, ZIP name and release notes. The lockfile must match. Use three numbers with an optional prerelease suffix. Omit the leading v and build metadata. Never reuse a published version.

You can ask your developer or Codex to prepare the approved number, update the changelog and open a review. For example, “Prepare 0.9.0-beta.2 on a branch. Run the tests and open a PR. Do not create a tag or publish.” A developer can run `npm version 0.9.0-beta.2 --no-git-tag-version` for that example. Review the changes, check the Windows jobs and merge the approved pull requests before packaging.

## 2. Build the Windows ZIP

1. Open [Actions → Build portable Windows release](https://github.com/Bobtheman9o/PokeFocus/actions/workflows/release.yml).
2. Choose **Run workflow**. Select **main** and leave **Prepare an unpublished draft** unchecked. Click the green **Run workflow** button. You need repository write access. See [GitHub’s instructions for manual runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
3. Open the new run. Wait for **package** to turn green. The draft job should be skipped.
4. Under **Artifacts**, download **windows-x64-1** or the matching attempt number. GitHub wraps the files in an outer archive. Extract it to find the versioned **PokeFocus** ZIP and **SHA256SUMS.txt**. The build artifact expires after seven days.
5. Extract the inner ZIP into a new folder. Double-click **PokeFocus.exe**. Check **Settings → About PokéFocus**, the timer, a session, recovery, your garden and an update from a previous test copy. Use a disposable Windows account. Follow [Updating PokéFocus](updating.md).

The build checks dependency versions, types, tests, ZIP contents, executable details and checksums. A failure prevents draft preparation. You can also build locally on Windows with `npm ci` followed by `npm run dist:zip`. See [Development](DEVELOPMENT.md).

## 3. Prepare an editable draft only when ready

1. Confirm the tested commit is still at the top of **main**. Check the [existing releases](https://github.com/Bobtheman9o/PokeFocus/releases) and tags. If a draft exists for that number, edit it there. Never move an existing tag.
2. Only after approving a real release tag, ask your developer to create and push the matching tag at that exact commit. For example, version **0.9.0-beta.2** requires **v0.9.0-beta.2**. A tag is a permanent marker for the code used. A **milestone-** checkpoint cannot substitute for a version tag. A version-tag push runs the package job only.
3. After that build succeeds, run step 2 again from **main**, this time selecting **Prepare an unpublished draft**. The workflow verifies an existing tag points to this exact main commit. A missing tag, changed main, failed build or existing release stops it.
4. Find the new **Draft** under Releases. It should contain the ZIP and **SHA256SUMS.txt**. A beta should also be marked **pre-release**. Only this explicitly requested job has permission to create a draft. It cannot run from a pull request.

## 4. Review before publishing

GitHub [generates release notes](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes) from pull request titles and [labels](../.github/release.yml). Use clear titles and labels such as **feature**, **study**, **companion**, **animation**, **bug**, **performance** or **known-issue**. Use **skip-changelog** for internal changes. The [template](../.github/release-template.md) adds download, update and security guidance.

Open the draft for editing. Replace review prompts, combine duplicate headings, put the most useful changes in the first two short bullet points, remove internal details and list verified limitations. Confirm system requirements, asset rights, signing information, the checksum and the exact ZIP you tested. A checksum helps detect a changed file but cannot identify its publisher.

**Only after final distribution approval**, choose **Publish release** in the draft editor. No workflow presses this button. While the repository is private, publishing there still restricts access. Do not change visibility as part of this procedure.

## If something fails

- Open the failed run and expand its first red step. A version error usually means the tag, package or lockfile differ. Fix the source through review. Never move a published tag.
- For a failed test or archive check, keep the previous working build and send your developer the failed step name and run link. Avoid uploading study data or credentials. If the network failed, choose **Re-run all jobs** so the artifact matches the new attempt.
- If the draft job stopped, check the existing tag, current main commit, releases and repository permissions. For a partially uploaded draft, inspect its files and checksum before any manual repair. Never overwrite published assets.
- If GitHub cannot see a private release from inside the app, use the private test channel to share the approved build. Keep credentials out of the app.

[Milestone evidence](milestone-6c2-report.md) · [Workflow source](../.github/workflows/release.yml)
