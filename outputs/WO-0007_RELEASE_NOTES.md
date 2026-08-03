# Chiron-ACODEmy 0.1.0 — Internal Release 1

> **Private internal prerelease. Unsigned and unnotarized.** This build is for authorized internal testing only. It is not an App Store or public distribution build.

## What this build includes

- A local-first student learning workspace for paths, sources, notes and summaries, certifications, and skill evidence.
- Deterministic assistant guidance grounded in local workspace records, with offline local mode available at all times.
- Optional provider-ready controls with explicit opt-in, context preview, encrypted local key storage, and deterministic fallback. No provider key is included.
- External-learning punch-out to the default browser plus structured return capture and session history.
- Guided first run, a clearly synthetic demo workspace, presentation-ready Today view, safe demo clearing/reset, and privacy-safe diagnostic copy.
- Local persistence with import/export boundaries that exclude provider secrets and absolute file paths.

## Artifact identity

- File: `Chiron-ACODEmy-0.1.0-arm64.dmg`
- Target: Apple-silicon Mac (`arm64`), macOS 12 or newer
- Tag: `v0.1.0-internal.1`
- Verified source commit: `72a71e745ce67d238ec2b226000770422ce62e07`
- SHA-256: `f74c1b6ea28d6303dee176b719c77a101106fa1bb4f0a652ec65778f986a8749`
- Build identifier in Settings: `0.1.0-internal-arm64`
- Tester guide: [Internal macOS Release Guide](https://github.com/87Supreme-cell/Chiron-ACODEmy/blob/v0.1.0-internal.1/docs/INTERNAL_RELEASE_GUIDE.md)
- Release manifest: [WO-0006 Internal Release Manifest](https://github.com/87Supreme-cell/Chiron-ACODEmy/blob/v0.1.0-internal.1/outputs/WO-0006_RELEASE_MANIFEST.md)

## Verify before opening

Download both the DMG and `SHA256SUMS.txt` from this release. In Terminal, run:

```bash
cd ~/Downloads
shasum -a 256 Chiron-ACODEmy-0.1.0-arm64.dmg
```

The result must exactly match:

```text
f74c1b6ea28d6303dee176b719c77a101106fa1bb4f0a652ec65778f986a8749
```

Stop and report the mismatch if it does not. Do not open the DMG and do not change Gatekeeper/quarantine state.

## Install and first launch

1. After the checksum matches, open the DMG.
2. Drag **Chiron-ACODEmy** to the **Applications** shortcut.
3. Eject the disk image.
4. Open Chiron-ACODEmy from Applications.

This build has no Apple Developer ID signature or notarization. macOS may block it because it cannot verify the app as publicly trusted. Prefer the narrow per-app flow after the checksum has matched: attempt one launch, then use **System Settings → Privacy & Security → Open Anyway** for Chiron-ACODEmy. Do not disable Gatekeeper globally.

If the authorized tester cannot use the per-app control and internal policy permits a Terminal fallback, the following command may be used **only after the SHA-256 above has matched exactly and only for this installed app**:

```bash
xattr -dr com.apple.quarantine /Applications/Chiron-ACODEmy.app
```

Then launch the app again. Never run quarantine-removal commands on a broader directory or on an artifact whose checksum was not verified.

## Five-minute demo

1. Choose **Load demo workspace** at first run.
2. Confirm **Demo Mode** and **Offline Local Mode** are visible.
3. Review the mission and recommended actions on Today.
4. Ask Assistant **What should I work on next?** or **Summarize my current progress**.
5. Review External Work and a captured session.
6. In Settings, confirm build `0.1.0-internal-arm64` and try **Copy diagnostic summary**.

Demo records are synthetic and local-only. Loading the demo does not enable live AI or use a stored provider key. Provider credentials are optional; leave **Local only** enabled for normal internal QA.

To remove sample data, use **Settings → Workspace lifecycle → Clear demo workspace** and type `CLEAR DEMO`. To remove all local workspace data and the separately encrypted provider key, choose **Reset local workspace** and type `RESET`.

## Reporting issues

Use the approved internal issue channel. Include reproduction steps, expected/actual behavior, macOS version, Mac model, and the output from **Settings → Copy diagnostic summary**. Chiron has no telemetry or automatic crash upload. Review screenshots before sharing them; do not include learning content, provider configuration, credentials, or private paths.

## Known limitations

- Apple silicon only; macOS 12 or newer.
- Unsigned and unnotarized; this is not suitable for public distribution.
- No App Store listing, automatic updates, Windows build, universal binary, cloud sync, telemetry, or hosted crash reporting.
- No Coursera API, credentialed crawling, embedded third-party login, or background browser monitoring.
- Live AI requires a user-supplied compatible provider key and explicit context consent; no key is bundled.
- The local profile is a convenience shell, not password authentication. Workspace protection depends on the signed-in macOS account.
- Removing the application alone does not guarantee deletion of local workspace data; use the confirmed in-app reset first.
