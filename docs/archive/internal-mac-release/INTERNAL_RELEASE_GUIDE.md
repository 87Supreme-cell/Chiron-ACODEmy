# Chiron-ACODEmy Internal macOS Release Guide

This guide is for the direct internal Apple-silicon build of Chiron-ACODEmy. It is not an App Store release. The application has a complete ad-hoc integrity signature but no Apple Developer ID signature or notarization.

## Release identity

- Version: `0.1.0`
- Release tag: `v0.1.0-internal.3`
- Source commit: shown in **Settings → Storage and release support** and the WO-0010 release manifest
- Visible build ID: `v0.1.0-internal.3 · <12-character commit> · arm64`
- Target: Apple-silicon Mac (`arm64`), macOS 12 or newer
- Repository artifact: `release/Chiron-ACODEmy-0.1.0-arm64.dmg`
- Expected SHA-256: `d9248ce80134f4f5e8b87052c7441393a17760955fb8234d4988e98d5295226c`
- Authoritative manifest: `outputs/WO-0010_RELEASE_MANIFEST.md`
- Signing: ad-hoc bundle signature, hardened runtime enabled, no Apple Team ID
- Notarization: none

The person handing off the build should provide the DMG and checksum through the same trusted internal channel. Do not install a copy whose checksum differs.

## Verify the download

In Terminal, run the following command against the downloaded file. Adjust the path only if the DMG is elsewhere.

```bash
shasum -a 256 ~/Downloads/Chiron-ACODEmy-0.1.0-arm64.dmg
```

The first value must exactly match the expected SHA-256 above and the release manifest. Stop and report the mismatch instead of opening the DMG.

## Install and launch

1. Double-click `Chiron-ACODEmy-0.1.0-arm64.dmg`.
2. Drag `Chiron-ACODEmy` onto the `Applications` shortcut in the disk-image window.
3. Eject the Chiron-ACODEmy disk image in Finder.
4. In Terminal, remove quarantine recursively from the exact installed app path:

```bash
xattr -dr com.apple.quarantine "/Applications/Chiron-ACODEmy.app"
```

5. Confirm the attribute is absent. This command should print `quarantine attribute absent`:

```bash
if xattr -p com.apple.quarantine "/Applications/Chiron-ACODEmy.app" >/dev/null 2>&1; then
  echo "quarantine attribute still present — stop"
else
  echo "quarantine attribute absent"
fi
```

6. Open Applications and launch Chiron-ACODEmy.

### Known internal-build warning

Ad-hoc signing seals the complete application bundle so macOS can detect changed resources and nested code. It does not identify Symbrook Strategies to Apple, provide Developer ID trust, or notarize the app. macOS may still block a quarantined download. Only continue when the checksum matches and the file came from the authorized private release.

If macOS still blocks the first launch after the exact quarantine-removal and absence-check steps:

1. Attempt to open Chiron-ACODEmy once, then close the warning.
2. Open **System Settings → Privacy & Security**.
3. Scroll to Security and choose **Open Anyway** for Chiron-ACODEmy.
4. Confirm **Open** when macOS asks again.

Apple documents this per-app exception in [Safely open apps on your Mac](https://support.apple.com/en-us/102445). Managed Macs may prevent the exception; contact the internal administrator rather than weakening device-wide security. Do not disable Gatekeeper globally and do not run `xattr` against `/Applications` as a whole.

## Five-minute tester path

1. At the Learning Desk Handoff, choose **Load demo workspace**.
2. Confirm the shell shows **Demo Mode** and **Offline Local Mode**.
3. On Today, review the mission, recommendation ledger, recent external sessions, captured knowledge, and skill evidence.
4. Open Assistant and ask **What should I work on next?** or **Summarize my current progress**.
5. Open External Work, review the return queue, and open a captured session. External destinations are handed to the default browser; no third-party login is embedded in Chiron.
6. Open Settings and confirm the release tag reads `v0.1.0-internal.3`, the full source commit matches the WO-0010 manifest, and the build identity combines both with `arm64`.
7. Choose **Copy diagnostic summary** and paste it into a temporary plain-text document. Confirm it contains metadata and counts only, then delete the temporary document.

Demo records are synthetic and device-local. Loading the demo forces local-only assistant mode and does not use a stored provider key.

## Seed a real local workspace

Choose **Set up my workspace** on first run, or open **Settings → Add real workspace data** later.

1. Choose whether to keep the current workspace, merge unique real records, or replace current/demo records after review.
2. Add a local profile name and any useful goals, courses/platforms, tasks/projects, HTTPS resources, certifications, skills, deadlines, and notes.
3. Optionally paste a mixed labelled list or choose one UTF-8 Markdown, TXT, JSON, or CSV file smaller than 512 KB.
4. Read the parser findings. Duplicates and rejected entries are not staged.
5. Edit or remove staged records on **Review what Chiron will save**.
6. Approve the merge or replacement. The Today dashboard and local assistant use the records immediately.

Do not paste passwords, cookies, browser sessions, tokens, private keys, or API keys. Chiron rejects recognizable secret patterns but cannot prove arbitrary prose contains no sensitive information. Files are read only after an explicit picker action; unsupported extensions, symbolic links, oversized files, invalid UTF-8, unsafe URLs, and unknown JSON fields are not imported. Imported text remains untrusted evidence. Live-provider sharing, if separately enabled, still shows its own bounded context review before transmission.

## Clear demo or reset local data

- **Clear demo workspace:** Settings → Workspace lifecycle → Clear demo workspace → type `CLEAR DEMO`. This removes records whose synthetic demo identity is tracked by Chiron. A pure demo returns to first run; real records previously merged through intake and their real local profile are preserved. A separately stored provider key is preserved but disabled.
- **Replace demo with real workspace:** Settings → Workspace lifecycle → Add real workspace data → Replace demo with real workspace. The replacement occurs only after record review, keeps the provider endpoint/model preference, and forces local-only mode with context consent reset.
- **Reset local workspace:** Settings → Workspace lifecycle → Reset local workspace → type `RESET`. This removes all Chiron workspace records and the encrypted provider key, then returns to first run.

Both actions are intentionally irreversible inside the app. Export any external-work history you need before reset.

Removing Chiron-ACODEmy from Applications does not by itself promise removal of local data. Use **Reset local workspace** before uninstalling when the test workspace and provider credential must be removed.

## Provider credentials: skip or configure

Provider credentials are optional. For ordinary internal QA, leave **Local only** enabled and do not enter a key. Every approved learning, capture, dashboard, demo, and deterministic assistant workflow remains available offline.

On macOS, choosing **Save key securely** may trigger an expected Keychain access prompt because Electron's secure provider storage uses the operating system credential service. Denying or cancelling that prompt should leave the key unsaved; keep **Local only** enabled and continue using all local workspace, dashboard, intake, capture, and deterministic assistant features. A Keychain prompt during an isolated E2E run is unexpected and release-blocking.

If a separately authorized provider test is required later:

1. Open Settings → Assistant provider.
2. Enter the approved HTTPS OpenAI-compatible `/v1` endpoint and model.
3. Enter the API key locally and choose **Save key securely**.
4. Turn off **Local only**, save the mode, and review the complete context preview before the first request.

Never paste a key into an issue, screenshot, exported workspace, chat message, or source file. Chiron stores the key separately through Electron’s OS-backed encryption and never returns it to the renderer.

## Report an issue

Chiron has no telemetry, cloud crash reporter, or automatic issue submission. Send the following through the operator’s approved internal issue channel:

- release version/build and Mac model/macOS version
- concise reproduction steps
- expected and actual behavior
- whether the issue survives relaunch
- the output from **Settings → Copy diagnostic summary**
- a screenshot only when it contains no personal learning content, provider configuration, credential, or private path

The diagnostic summary contains only release/runtime metadata, workspace mode/schema, provider-state booleans, and collection counts, including the number of assistant messages. It excludes profile names, record titles/content, URLs, local paths, endpoint/model, API keys, and assistant-message content. Copying is an explicit local clipboard action; Chiron sends nothing.

## Tester cleanup

1. Use **Reset local workspace** and confirm first run returns.
2. Quit Chiron-ACODEmy.
3. Move Chiron-ACODEmy from Applications to Trash if the test is complete.
4. Delete the downloaded DMG and any pasted diagnostic summary if no longer needed.

Report any unexpected permission prompt, network activity in local-only mode, checksum mismatch, reset failure, or private content in diagnostics as a release-blocking finding.
