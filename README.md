# Chiron-ACODEmy

Chiron-ACODEmy is a private, local-first Electron learning workspace for tracking learning paths, registering source material, preserving notes and summaries, recording certification evidence, and turning those records into grounded guidance.

## Local MVP

The current MVP includes:

- local profile and workspace-entry shell
- create, edit, view, and delete flows for learning paths, sources, knowledge records, and certifications
- atomic JSON persistence under Electron's per-user application-data directory
- local context-aware assistant for next work, study planning, skills, sources, gaps, and progress
- optional OpenAI-compatible live assistant with explicit opt-in, first-request context review, and deterministic fallback
- external learning-site directory, OS-browser punch-out, return queue, and structured result capture
- captured sessions materialize into path progress, sources, knowledge, skill evidence, and assistant guidance
- dedicated external-work JSON import/export with absolute local file paths removed
- OS-backed encrypted provider-key storage in the Electron main process
- Today recommendations derived from learning progress, source provenance, knowledge links, and skill evidence
- dark-first Symbrook interface with bundled offline fonts
- unsigned Apple silicon macOS `.dmg` packaging

Live provider mode is disabled by default and requires a user-supplied key plus explicit context approval. No crawler, Coursera integration, cloud sync, autonomous tools, updater, signing, or notarization is enabled.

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

The Electron workflow tests cover core records, all local assistant actions, provider consent/fallback behavior without a real key, and the external learning punch-out/return workflow. They restart the app to confirm record, session, and conversation persistence.

## macOS Installer

```bash
npm run package:dmg
```

The output is written to `release/Chiron-ACODEmy-<version>-arm64.dmg`. The WO-0001 installer is intentionally unsigned and unnotarized, so macOS Gatekeeper will not treat it as a publicly trusted application.

## Local Data

The app displays its exact data-file path in Settings. Records are stored in a `workspace.json` file with user-only file permissions. The local profile shell is not password authentication or encryption; protection depends on the signed-in macOS user account.

Provider endpoint, model, mode, and context-consent settings are non-secret and persist in `workspace.json`. The API key is never stored there: Electron encrypts it through the operating system credential service and writes only encrypted bytes to a separate user-only file. The renderer can save or remove a key but cannot read it back. If OS-backed encryption is unavailable, the app refuses to store the key.

Live requests use the configured HTTPS `/v1/chat/completions` endpoint. Before the first request, Chiron shows the destination and every bounded local record selected for transmission. Provider failures, missing keys, invalid configuration, and local-only mode all use the deterministic assistant instead.

External Work stores directory records and session logs, never third-party passwords, cookies, browser sessions, or tokens. Learning sites open through the operating system's default browser after strict HTTPS validation. Referenced evidence files are not copied or read; local absolute paths remain device-local and are removed from external-work exports and imports. Captured notes, summaries, and links are untrusted evidence. A bounded excerpt can enter provider context only under the live-mode and context-consent controls above; file references are never included.

## Codex Start Prompt

```text
Read AGENTS.md, docs/OPERATING_CHARTER.md, docs/DESIGN_DIRECTION.md, docs/SYMBROOK_DESIGN_SYSTEM.md, and docs/work-orders/WO-0001.md first. We are in the Chiron-ACODEmy repo. Begin WO-0001 unless a required decision is truly blocked. If you need an installer target, use macOS .dmg for today's deliverable unless I say otherwise. Build the Electron MVP, verify it, produce a completion report, and ask permission before pushing.
```

## Governance

This repo is governed by work orders and change orders. The implemented product foundation begins with `docs/work-orders/WO-0001.md`, the local usefulness pass is `docs/work-orders/WO-0002.md`, guarded provider wiring is `docs/work-orders/WO-0003.md`, and the external learning capture workflow is `docs/work-orders/WO-0004.md`.
