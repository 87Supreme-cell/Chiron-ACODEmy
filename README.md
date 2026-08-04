# Chiron-ACODEmy

Chiron-ACODEmy is a private, local-first Electron learning workspace for tracking learning paths, registering source material, preserving notes and summaries, recording certification evidence, and turning those records into grounded guidance.

## Local MVP

The current MVP includes:

- local profile and workspace-entry shell
- guided real-workspace intake with bulk paste, editable review, duplicate detection, and explicit keep/merge/replace choices
- bounded local Markdown, TXT, JSON, and CSV intake with no required network or AI parsing
- local knowledge ingestion for PDF, TXT, Markdown, pasted course/web content, and certification images with review-before-save
- private app-controlled copies of approved imported files, searchable metadata, path/certification/skill links, and explicit deletion
- create, edit, view, and delete flows for learning paths, sources, knowledge records, and certifications
- atomic JSON persistence under Electron's per-user application-data directory
- local context-aware assistant for next work, study planning, skills, sources, gaps, progress, and evidence-cited answers from ingested records
- optional OpenAI-compatible live assistant with explicit opt-in, first-request context review, and deterministic fallback
- external learning-site directory, OS-browser punch-out, return queue, and structured result capture
- captured sessions materialize into path progress, sources, knowledge, skill evidence, and assistant guidance
- dedicated external-work JSON import/export with absolute local file paths removed
- OS-backed encrypted provider-key storage in the Electron main process
- Today recommendations derived from learning progress, source provenance, knowledge links, and skill evidence
- dark-first Symbrook interface with bundled offline fonts
- ad-hoc-signed Apple silicon macOS `.dmg` packaging for private internal testing

Live provider mode is disabled by default and requires a user-supplied key plus explicit context approval. No crawler, Coursera integration, cloud sync, autonomous tools, updater, Developer ID signing, or notarization is enabled.

## Internal Tester Quickstart

The current direct internal build is Chiron-ACODEmy `0.1.0-internal-arm64` for Apple-silicon Macs running macOS 12 or newer.

1. Obtain `Chiron-ACODEmy-0.1.0-arm64.dmg` and its SHA-256 through the authorized internal handoff.
2. Verify the checksum against [`outputs/WO-0008_RELEASE_MANIFEST.md`](outputs/WO-0008_RELEASE_MANIFEST.md).
3. Open the DMG, drag Chiron-ACODEmy to Applications, and launch it.
4. Follow the exact installed-app quarantine and launch steps in [`docs/INTERNAL_RELEASE_GUIDE.md`](docs/INTERNAL_RELEASE_GUIDE.md); do not disable Gatekeeper globally.
5. Choose **Load demo workspace** for the five-minute product path, or choose **Set up my workspace** to turn real goals, courses, resources, tasks, credentials, skills, deadlines, and notes into reviewed local records.
6. Leave **Local only** enabled to skip provider credentials. Settings can clear the demo, reset all local data, and copy a privacy-safe diagnostic summary.

See the [internal release guide](docs/INTERNAL_RELEASE_GUIDE.md) for installation, demo/reset, provider, diagnostics, issue-reporting, and cleanup instructions. Release owners should use the [internal release checklist](docs/RELEASE_CHECKLIST.md).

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

## macOS Installer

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

## Local Data

The app displays its exact data-file path in Settings. Records are stored in a `workspace.json` file with user-only file permissions. The local profile shell is not password authentication or encryption; protection depends on the signed-in macOS user account.

Provider endpoint, model, mode, and context-consent settings are non-secret and persist in `workspace.json`. The API key is never stored there: Electron encrypts it through the operating system credential service and writes only encrypted bytes to a separate user-only file. The renderer can save or remove a key but cannot read it back. If OS-backed encryption is unavailable, the app refuses to store the key.

Live requests use the configured HTTPS `/v1/chat/completions` endpoint. Before the first request, Chiron shows the destination and every bounded local record selected for transmission. Provider failures, missing keys, invalid configuration, and local-only mode all use the deterministic assistant instead.

External Work stores directory records and session logs, never third-party passwords, cookies, browser sessions, or tokens. Learning sites open through the operating system's default browser after strict HTTPS validation. Referenced evidence files are not copied or read; local absolute paths remain device-local and are removed from external-work exports and imports. Captured notes, summaries, and links are untrusted evidence. A bounded excerpt can enter provider context only under the live-mode and context-consent controls above; file references are never included.

Workspace intake parses guided entries, pasted lists, and supported UTF-8 Markdown/TXT/JSON/CSV files entirely on the device. A review screen shows and permits edits to every staged record before save. Credential-free HTTPS validation, duplicate checks, strict structured-field allowlists, file size/type checks, and recognizable-secret rejection run before persistence. Do not paste passwords, cookies, tokens, private keys, or API keys; heuristic detection cannot prove that arbitrary prose contains no secret. Imported text remains untrusted data and can enter a live-provider request only through the existing bounded context preview and explicit approval.

Knowledge Base ingestion is a separate evidence workflow. Electron accepts only regular, non-symlink PDF, TXT, Markdown, PNG, JPEG, or WebP files up to 12 MB. Text and bounded PDF page content are extracted locally; certificate images retain metadata and require operator-authored evidence because OCR is not enabled. A staged file is copied into Chiron's owner-only `knowledge-files` directory under a generated name only after the review screen is approved. Workspace JSON stores the display name and opaque managed ID, never the source file's absolute path. Deleting the record deletes the managed copy; full reset clears all managed knowledge files. Recognizable secret-shaped content is blocked from new saves and excluded from assistant/provider retrieval. Provider mode receives only bounded excerpts visible in the explicit context preview, never file bytes, managed IDs, or filenames.

## Codex Start Prompt

```text
Read AGENTS.md, docs/OPERATING_CHARTER.md, docs/DESIGN_DIRECTION.md, docs/SYMBROOK_DESIGN_SYSTEM.md, and docs/work-orders/WO-0001.md first. We are in the Chiron-ACODEmy repo. Begin WO-0001 unless a required decision is truly blocked. If you need an installer target, use macOS .dmg for today's deliverable unless I say otherwise. Build the Electron MVP, verify it, produce a completion report, and ask permission before pushing.
```

## Governance

This repo is governed by work orders and change orders. Implemented scope is recorded in `docs/work-orders/WO-0001.md` through `docs/work-orders/WO-0011.md`.
