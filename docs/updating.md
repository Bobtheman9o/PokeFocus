# Updating PokéFocus on Windows

**Your study progress lives in your Windows account.** Replacing the extracted program folder leaves it in place. To keep your progress, use the same Windows account on the same PC. The development launcher has separate saves.

## Find an update

1. Open **Settings → Updates**. Your installed version appears on the left.
2. Select **Check for Updates**. This sends an anonymous request to GitHub. It sends no study information or account credentials. Like other websites, GitHub can see your network address.
3. Choose **View Update** to open the official release in your browser. The app never downloads or runs an update for you. If the project is private, the app cannot see its releases, even when your browser is signed in. Contact the person who gave you the private test copy for a newer ZIP.

You can turn on **Automatically check for updates**. This starts a check when enabled if due, then checks shortly after launch at most once per 24 hours. Manual checks are always available. **Include beta releases** starts on for a beta and off for a stable build. An explicit choice carries over to newer builds. After switching channels, check again.

Notices wait until the timer is idle and any session review is finished. **Remind Me Later** hides the notice for a day. **Skip This Version** hides just that version. Settings still offers the release when available. Opening it also dismisses the notice. If a check fails, the date and saved version refer to the last successful check. You can keep studying offline.

## Replace the app

1. From the [official releases page](https://github.com/Bobtheman9o/PokeFocus/releases), select the Windows x64 ZIP under **Assets**. Avoid the source code archives. If Windows warns you and you are unsure of the file, stop and check its source.
2. Before quitting, choose **Settings → About PokéFocus → App data** to open your personal folder. Then select **Quit PokéFocus** in Settings or the tray menu. X may only hide the panel.
3. With the app closed, copy the personal folder to a safe place. Its location is `%LOCALAPPDATA%\PokeFocus`. Keep that backup private.
4. Right-click the new ZIP, choose **Extract All** and pick a fresh folder. Open **PokeFocus** and double-click **PokeFocus.exe**. Keep the files together.
5. Check your tasks, study history, routine, garden and companions. Launching the new copy refreshes the startup path if you previously enabled it. Recreate any desktop shortcut.
6. Once satisfied, remove only the old extracted app folder. Keep your personal data and backup. Avoid launching an older app against a newer save.

If progress looks wrong, quit and keep all folders intact. Use the [backup instructions](../packaging/README.txt) with a copy. Do not send anyone your database, task history or backup.

[User guide](USER_GUIDE.md) · [Owner release guide](release-process.md)
