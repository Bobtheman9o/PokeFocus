# PokéFocus v0.9.0-beta.1

Choose a task, start the clock and let a little companion take a lap around your desktop. Finish your study session to bring berries home to Snorlax.

- Start a single timer or build a routine with preparation, focus, review and breaks.
- Pick from seven companions as you hatch eggs. Hover to check the time or right-click for quick controls.
- Plan your day, review your history and see how much time you studied. Earn XP, complete quests and collect badges.
- Study offline. Your progress stays on this PC. Automatic update checks start off.

## Download and start

This portable beta targets **Windows 10 and 11 on 64-bit Intel or AMD PCs**. Testing so far covers Windows 11 on one physical display.

1. Expand **Assets** below. Download **PokeFocus-v0.9.0-beta.1-Windows-x64.zip**. Skip **Source code (zip)** and **Source code (tar.gz)**.
2. Right-click the downloaded ZIP and choose **Extract All**. Open the extracted **PokeFocus** folder.
3. Double-click **PokeFocus.exe**. Keep the whole folder together. There is nothing to install.
4. Choose **Start** for 25 minutes or pick **Routines** for a four-part session. Each five productive minutes in completed sessions earns one study berry. Quests can add extras.

**This build is unsigned.** [Microsoft Defender SmartScreen](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation) may warn about the file. Check the source and compare the ZIP's SHA-256 with **SHA256SUMS.txt** from this release. A matching checksum confirms the bytes match the listed file. It cannot verify the publisher. If the file looks unexpected or Windows blocks it, stop and ask for help. Keep your security protections on.

## Known limitations

- Windows 10, mixed display scaling, changing monitors mid-session, sleep, auto-hidden taskbars and exclusive fullscreen games still need broader hardware testing. Avoid changing the system clock during a session.
- The pet and journal share a local save. There is no cloud sync. Recovery after a crash can lose the last few seconds since the previous checkpoint.
- Very small windows require scrolling. This ZIP excludes development demos. The app can check GitHub for public releases, but downloads and updates are manual.

## Updating an existing copy

Choose **Quit PokéFocus** in the tray, then back up **%LOCALAPPDATA%\PokeFocus** privately. Extract the new ZIP into a fresh folder. Launch the new executable on the same PC and Windows account. Check your journal, garden and companions before removing the old program folder. Recreate shortcuts. Keep the backup. See [Updating PokéFocus](https://github.com/Bobtheman9o/PokeFocus/blob/main/docs/updating.md).

## Found a bug?

[Open a bug report](https://github.com/Bobtheman9o/PokeFocus/issues/new?template=bug_report.yml) with the app version, Windows version, display scaling, steps and expected and actual results. Use fictional examples. Leave out personal study details, saves, file paths and full desktop screenshots. Report security issues [privately](https://github.com/Bobtheman9o/PokeFocus/blob/main/SECURITY.md).

## Credits

PokéFocus is an unofficial fan project, unaffiliated with Nintendo, Game Freak or The Pokémon Company. Pokémon names, designs and third-party artwork belong to their respective rights holders. Character and trainer art draws on supplied references. Jersey 10, Nunito and Press Start 2P are bundled via Fontsource. See the included credits and licence notices for attribution, including Electron, Chromium, React and semver.
