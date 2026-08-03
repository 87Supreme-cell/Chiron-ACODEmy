# WO-0010 Internal Release Manifest

This manifest identifies the WO-0009-capable, ad-hoc-signed Internal Release 3 artifact. If the DMG is rebuilt, regenerate this file before handoff.

- Release version: `0.1.0`
- Release tag: `v0.1.0-internal.3`
- Source commit: `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7`
- Visible build ID: `v0.1.0-internal.3 · ee5a32e730db · arm64`
- Target: `macOS Apple silicon (arm64)`
- Artifact: `release/Chiron-ACODEmy-0.1.0-arm64.dmg`
- Size: `123557295 bytes`
- SHA-256: `d9248ce80134f4f5e8b87052c7441393a17760955fb8234d4988e98d5295226c`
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
