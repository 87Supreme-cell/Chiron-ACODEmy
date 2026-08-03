# Chiron-ACODEmy

Chiron-ACODEmy is a private, local-first Electron learning workspace for tracking learning paths, registering source material, preserving notes and summaries, recording certification evidence, and turning those records into deterministic offline guidance.

## Local MVP

The current MVP includes:

- local profile and workspace-entry shell
- create, edit, view, and delete flows for learning paths, sources, knowledge records, and certifications
- atomic JSON persistence under Electron's per-user application-data directory
- local context-aware assistant for next work, study planning, skills, sources, gaps, and progress
- Today recommendations derived from learning progress, source provenance, knowledge links, and skill evidence
- dark-first Symbrook interface with bundled offline fonts
- unsigned Apple silicon macOS `.dmg` packaging

No live AI provider, crawler, Coursera integration, credential flow, cloud service, updater, signing, or notarization is enabled.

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

The Electron workflow test creates, edits, deletes, searches, exercises all six local assistant actions, verifies dashboard recommendations, restarts the app, and confirms record and conversation persistence.

## macOS Installer

```bash
npm run package:dmg
```

The output is written to `release/Chiron-ACODEmy-<version>-arm64.dmg`. The WO-0001 installer is intentionally unsigned and unnotarized, so macOS Gatekeeper will not treat it as a publicly trusted application.

## Local Data

The app displays its exact data-file path in Settings. Records are stored in a `workspace.json` file with user-only file permissions. The local profile shell is not password authentication or encryption; protection depends on the signed-in macOS user account.

## Codex Start Prompt

```text
Read AGENTS.md, docs/OPERATING_CHARTER.md, docs/DESIGN_DIRECTION.md, docs/SYMBROOK_DESIGN_SYSTEM.md, and docs/work-orders/WO-0001.md first. We are in the Chiron-ACODEmy repo. Begin WO-0001 unless a required decision is truly blocked. If you need an installer target, use macOS .dmg for today's deliverable unless I say otherwise. Build the Electron MVP, verify it, produce a completion report, and ask permission before pushing.
```

## Governance

This repo is governed by work orders and change orders. The implemented product foundation begins with `docs/work-orders/WO-0001.md`; the current usefulness pass is `docs/work-orders/WO-0002.md`.
