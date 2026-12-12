# Building, testing and packaging

[← Back to the README](../README.md)

## Development

Requirements: Node.js 22 or newer and npm.

```bash
npm install
npm run dev
```

The Vite development server binds only to `127.0.0.1`. Production builds load static files directly inside Electron and do not start a local server.

## Verification

```bash
npm test
npm run build
npm run test:e2e
npm audit --audit-level=moderate
```

The Electron workflow tests cover core records, real-workspace intake and persistence, managed knowledge-file ingestion and deletion, pasted-content review, evidence-cited assistant answers, demo replacement/merge/keep behavior, provider consent/fallback behavior without a real key, and the external learning punch-out/return workflow.

## macOS installer (internal builds)

```bash
npm run package:dmg
```

The output is written to `release/Chiron-ACODEmy-<version>-arm64.dmg`. The internal app is ad-hoc signed for complete bundle integrity but is not Developer ID signed or notarized, so macOS Gatekeeper will not treat it as a publicly trusted application.

After the final package build, bind the artifact to the tracked release manifest and verify it:

```bash
npm run release:manifest
npm run release:verify
```

Do not rebuild the DMG after generating the promoted checksum; rebuilding can change the bytes and invalidate the manifest.

The internal tester guide and release checklist used for the 2026 internal macOS builds are archived in [`docs/archive/internal-mac-release/`](archive/internal-mac-release/).
