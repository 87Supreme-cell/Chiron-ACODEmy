# WO-0006 Internal Release Manifest

This manifest identifies the one promoted direct internal test artifact. If the DMG is rebuilt, regenerate this file before handoff.

- Release version: `0.1.0`
- Visible build ID: `0.1.0-internal-arm64`
- Target: `macOS Apple silicon (arm64)`
- Artifact: `release/Chiron-ACODEmy-0.1.0-arm64.dmg`
- Size: `124730111 bytes`
- SHA-256: `f74c1b6ea28d6303dee176b719c77a101106fa1bb4f0a652ec65778f986a8749`
- App bundle version/build: `0.1.0 / 0.1.0`
- Bundle ID: `com.symbrook.chironacodemy`
- Minimum macOS: `12.0`
- Signing/notarization: `None — direct internal testing only`

Verify from the repository root:

```bash
shasum -a 256 release/Chiron-ACODEmy-0.1.0-arm64.dmg
npm run release:verify
```
