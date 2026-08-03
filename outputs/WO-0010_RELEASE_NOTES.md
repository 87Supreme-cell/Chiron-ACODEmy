# Chiron-ACODEmy v0.1.0-internal.3

Internal Release 3 brings WO-0009 real workspace intake to the installable Apple-silicon build. It preserves the complete ad-hoc application-bundle signature introduced in Internal Release 2.

## What changed

- Create, merge, or replace a local workspace with guided real-data intake.
- Paste mixed goals, courses, resources, tasks, certifications, skills, deadlines, and notes; review and edit structured records before saving.
- Import supported local Markdown, TXT, JSON, and CSV files with validation, duplicate handling, and sensitive-looking content rejection.
- Use seeded records immediately in Today recommendations and deterministic local assistant guidance.
- See the exact release tag and source commit in **Settings → Storage and release support** and copied privacy-safe diagnostics.

## Installation and identity

- Artifact: `Chiron-ACODEmy-0.1.0-arm64.dmg`
- Target: Apple silicon (`arm64`), macOS 12 or newer
- Release tag: `v0.1.0-internal.3`
- Source commit and SHA-256: see `WO-0010_RELEASE_MANIFEST.md` and `SHA256SUMS.txt` attached to the final prerelease

Verify the checksum before installation, copy the app to `/Applications`, remove quarantine only from that exact installed bundle when required, confirm the attribute is absent, and launch. Full instructions are in `docs/INTERNAL_RELEASE_GUIDE.md`.

## Provider storage and local-only use

Provider access is optional. Local-only intake, dashboard, capture, and deterministic assistant features require no network or provider key.

On macOS, choosing **Save key securely** may produce an expected Keychain prompt because the credential is protected through the operating system. If access is denied or cancelled, the key remains unsaved; leave **Local only** enabled and continue using the app. Automated E2E uses an isolated secure-storage substitute and should never prompt for Keychain access.

## Security boundary and limitations

The app is ad-hoc signed with hardened runtime and the required Electron entitlements. This verifies bundle integrity but does not provide Developer ID identity or notarization. The release is for authorized private internal testing only. It has no automatic updater, telemetry, cloud sync, App Store distribution, Windows build, or bundled provider credential.
