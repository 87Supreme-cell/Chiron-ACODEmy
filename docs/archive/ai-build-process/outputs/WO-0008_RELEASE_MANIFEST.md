# WO-0008 Internal Release Manifest

This manifest identifies the corrected ad-hoc-signed internal test artifact. If the DMG is rebuilt, regenerate this file before handoff.

- Release version: `0.1.0`
- Visible build ID: `0.1.0-internal-arm64`
- Target: `macOS Apple silicon (arm64)`
- Artifact: `release/Chiron-ACODEmy-0.1.0-arm64.dmg`
- Size: `123574029 bytes`
- SHA-256: `85aee3e6a151870d598db6b258b9bd0e008607e46ea2c62f70d8304bbe08f266`
- App bundle version/build: `0.1.0 / 0.1.0`
- Bundle ID: `com.symbrook.chironacodemy`
- Minimum macOS: `12.0`
- Signing: `Ad-hoc bundle signature (no Apple Team ID)`
- Hardened runtime: `Enabled`
- Electron runtime entitlements: `allow-jit, allow-unsigned-executable-memory, disable-library-validation`
- Notarization: `None — direct internal testing only`

Verify from the repository root:

```bash
shasum -a 256 release/Chiron-ACODEmy-0.1.0-arm64.dmg
npm run release:verify
```
