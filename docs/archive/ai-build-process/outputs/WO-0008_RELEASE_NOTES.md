# Chiron-ACODEmy v0.1.0-internal.2

This private Apple-silicon prerelease replaces `v0.1.0-internal.1`. The earlier installer contained an incomplete linker-generated signature and should not be used. Its tag and assets remain unchanged for audit history.

## Artifact

- `Chiron-ACODEmy-0.1.0-arm64.dmg`
- Size: `123574029 bytes`
- SHA-256: `85aee3e6a151870d598db6b258b9bd0e008607e46ea2c62f70d8304bbe08f266`
- Target: Apple silicon (`arm64`), macOS 12 or newer

Verify before installation:

```bash
shasum -a 256 Chiron-ACODEmy-0.1.0-arm64.dmg
```

The result must exactly match the SHA-256 above and the attached `SHA256SUMS.txt`.

## What changed

- Electron Builder now applies a complete recursive ad-hoc application-bundle signature.
- Hardened runtime remains enabled with the Electron runtime entitlements required by this internal build.
- Release verification now rejects incomplete linker-only signatures, missing sealed resources, stale checksums, incorrect bundle metadata, and missing entitlements.
- The install guide now verifies the checksum before copy, removes quarantine only from the installed app, confirms the attribute is absent, and then launches.
- E2E launches use an isolated in-memory secure-storage substitute so automated tests do not invoke a tester's Keychain. Ordinary app launches continue to use Electron `safeStorage` and the macOS credential service.

## Installation

1. Verify the DMG checksum.
2. Open the DMG and drag Chiron-ACODEmy to Applications.
3. Eject the disk image.
4. Remove quarantine only from the installed application:

```bash
xattr -dr com.apple.quarantine "/Applications/Chiron-ACODEmy.app"
```

5. Confirm the quarantine attribute is absent, then launch from Applications. Follow `docs/INTERNAL_RELEASE_GUIDE.md` for the full check and the narrow per-app macOS fallback.

## Security boundary and limitations

The complete ad-hoc signature provides bundle-integrity checking but does not establish publisher identity. This build is not Developer ID signed or notarized, may still require a per-app macOS security exception, and is intended only for authorized collaborators with access to the private repository. It has no automatic updater, telemetry, cloud sync, Windows build, universal binary, or App Store distribution.

Provider access remains optional and local-only mode remains the default. The application does not include a provider credential; live provider use requires a tester-supplied key and explicit context approval.
