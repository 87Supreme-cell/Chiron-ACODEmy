# Internal macOS release (archived)

Between August and September 2026, Chiron was distributed privately as an ad-hoc-signed, Apple-silicon-only
`.dmg` (tags `v0.1.0-internal.1` to `.3`). This folder keeps the tester guide and release checklist from that
period, unchanged. They describe a private handoff process that no longer applies; the public release process
is being rebuilt.

## Internal Tester Quickstart

The current direct internal build is Chiron-ACODEmy `0.1.0-internal-arm64` for Apple-silicon Macs running macOS 12 or newer.

1. Obtain `Chiron-ACODEmy-0.1.0-arm64.dmg` and its SHA-256 through the authorized internal handoff.
2. Verify the checksum against [`outputs/WO-0008_RELEASE_MANIFEST.md`](../ai-build-process/outputs/WO-0008_RELEASE_MANIFEST.md).
3. Open the DMG, drag Chiron-ACODEmy to Applications, and launch it.
4. Follow the exact installed-app quarantine and launch steps in [`docs/INTERNAL_RELEASE_GUIDE.md`](INTERNAL_RELEASE_GUIDE.md); do not disable Gatekeeper globally.
5. Choose **Load demo workspace** for the five-minute product path, or choose **Set up my workspace** to turn real goals, courses, resources, tasks, credentials, skills, deadlines, and notes into reviewed local records.
6. Leave **Local only** enabled to skip provider credentials. Settings can clear the demo, reset all local data, and copy a privacy-safe diagnostic summary.

See the [internal release guide](INTERNAL_RELEASE_GUIDE.md) for installation, demo/reset, provider, diagnostics, issue-reporting, and cleanup instructions. Release owners should use the [internal release checklist](RELEASE_CHECKLIST.md).
