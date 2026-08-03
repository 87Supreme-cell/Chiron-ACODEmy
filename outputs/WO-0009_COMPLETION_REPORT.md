# WO-0009 Completion Report

**Work Order ID:** `WO-0009`
**Final Status:** `Complete — Local Working Tree`
**Date:** `2026-08-03`

## 1. Outcome Delivered

Chiron can now turn real operator information into a useful local workspace without a required network, provider, crawler, or platform integration. First run and Settings both expose a guided intake flow for goals, courses/platforms, resources, tasks/projects, certifications, skills, deadlines, and notes. Mixed pasted lists and explicitly selected UTF-8 Markdown, TXT, JSON, or CSV files are parsed deterministically on-device.

Every proposed record stops at an editable review screen before persistence. Unsafe URLs, unsupported files, recognizable secret-bearing content, and duplicate links/course names/skills/certifications are excluded with visible findings. The operator can keep the current workspace, merge unique records, or replace current/demo records. Newly saved paths, sources, notes, and skill evidence immediately drive Today recommendations, deterministic assistant answers, source references, gap analysis, and the existing bounded provider-context preview.

The final local verification artifact is:

- `release/Chiron-ACODEmy-0.1.0-arm64.dmg`
- Size: `123566783 bytes`
- SHA-256: `bdeee1e147f93e7cc61cd7d75a40a975700fb6344e24d3cda6cdda8b921d5fd7`
- Architecture/minimum macOS: `arm64` / `12.0`
- Signature: complete recursive ad-hoc signature with hardened runtime and approved Electron entitlements
- Notarization: none
- Purpose: WO-0009 verification only; not promoted or published

The existing GitHub `v0.1.0-internal.2` release, tag, notes, and assets were not changed. Its published DMG intentionally retains the WO-0008 checksum and does not contain WO-0009.

## 2. Files and Systems Changed

- `src/workspace-intake.ts` — deterministic guided/text/Markdown/JSON/CSV parsing, sanitization, HTTPS canonicalization, duplicate detection, review validation, and merge/replace/keep materialization over schema-v3 records.
- `src/WorkspaceIntakeFlow.tsx` — optional add → review → save UI, profile setup, exact record editing/removal, parser findings, file staging, and explicit lifecycle choices.
- `electron/intake.cjs` — narrow read-only file picker with extension allowlist, 512 KB cap, regular-file/non-symlink enforcement, fatal UTF-8 decoding, and no absolute-path return.
- `electron/main.cjs`, `electron/preload.cjs`, `src/data.ts`, `src/types.ts`, and `src/vite-env.d.ts` — trusted IPC registration and typed renderer boundary.
- `src/OnboardingFlow.tsx` and `src/App.tsx` — first-run and Settings entry points, save behavior, immediate Today transition, and mixed demo/real labeling.
- `src/demo-workspace.ts` — clear-demo now removes tracked synthetic records while preserving real records previously merged through intake.
- `src/styles.css` — responsive/keyboard-visible intake and review composition in the existing Symbrook design system.
- `tests/workspace-intake.test.ts` and `tests/intake-file.test.ts` — parser, format, duplicate, secret, URL, review, lifecycle, assistant, and file-boundary coverage.
- `tests/e2e/workspace-intake.spec.ts` — real replacement, edit/review, persistence, local assistant, merge, duplicate detection, and keep-current workflow.
- Existing core/external E2E setup was updated to use the still-available **Create empty workspace** path.
- `README.md`, `PRODUCT.md`, `docs/INTERNAL_RELEASE_GUIDE.md`, and `docs/RELEASE_CHECKLIST.md` — operator workflow, product boundary, safety, and verification guidance.
- `docs/work-orders/WO-0009.md` and this report — approved scope and completion evidence.

No dependency, schema-version, provider, cloud, scraping, credential, or external-platform integration was added.

## 3. Material Commands Executed

```text
node <Impeccable context script> --target src/OnboardingFlow.tsx
npm run build
npm test
npx playwright test tests/e2e/workspace-intake.spec.ts
npm run test:e2e
npm run verify
npm audit --audit-level=moderate
git diff --check
targeted execution-sink and credential-pattern scans
npm run package:dmg
codesign --verify --deep --strict --verbose=4 <staged and mounted app>
codesign -d --verbose=4 --entitlements :- <staged app>
hdiutil verify release/Chiron-ACODEmy-0.1.0-arm64.dmg
hdiutil attach -readonly -nobrowse -mountpoint <isolated mount> <final DMG>
CHIRON_EXECUTABLE=<staged executable> npm run test:e2e
CHIRON_EXECUTABLE=<mounted executable> npx playwright test tests/e2e/workspace-intake.spec.ts
ASAR packaged-content allowlist check
shasum -a 256 release/Chiron-ACODEmy-0.1.0-arm64.dmg
shasum -a 256 -c release/SHA256SUMS.txt
```

## 4. Tests and Results

- Unit/domain/security suite: **57/57 passed** across 11 files.
- TypeScript and Vite production build: **passed**.
- Source Electron E2E: **4/4 passed**.
- Signed staged packaged-app E2E: **4/4 passed**.
- Exact mounted-DMG intake E2E: **1/1 passed**.
- Restart persistence: **passed** for seeded records and existing core/external flows.
- Existing demo lifecycle, full reset, external capture/import/export, provider-offline behavior, CRUD, and assistant workflows: **passed**.
- Dependency audit: **0 vulnerabilities**.
- Strict/deep staged and mounted signature verification: **passed**.
- DMG filesystem checksum: **passed**.
- SHA-256 sidecar agreement: **passed**.
- Packaged-content check: **passed**; no `.env`, workspace JSON, provider secret, screenshots, or project tests packaged.
- Final whitespace check: **passed**.

## 5. Acceptance Criteria Results

- Create a real local workspace without demo data: **passed**.
- Bulk paste real information into structured local records: **passed**.
- Guided coverage for every requested intake category: **passed**.
- Local-only deterministic parsing with no AI/API requirement: **passed**.
- Review, edit, remove, and approve before persistence: **passed**.
- Duplicate detection for links, course names, skills, and certifications: **passed**.
- Keep, merge, and replace choices: **passed**.
- Local Markdown/TXT/JSON/CSV file import: **passed** at the parser and file-service boundaries.
- Dashboard and assistant immediately use real records: **passed**.
- Persistence after restart: **passed**.
- Demo and reset flows preserved: **passed**; merged real records survive clear-demo.
- External capture, provider settings, and external import/export regressions: **passed**.
- Security and package checks: **passed**, with advisories below.
- Completion evidence and GitHub readiness: **documented**.

## 6. Stability and UI Findings

- Intake reuses schema-v3 collections, so no migration or new storage subsystem was necessary.
- Atomic private-permission JSON persistence and the 2 MB total workspace limit remain enforced by the existing store.
- Desktop `1440×900` and compact `1040×680` review layouts were inspected after real record staging. Content remained readable, bounded, scrollable, and free of viewport overflow.
- Review controls have explicit labels, visible focus, keyboard traversal, Escape close for the modal flow, and a non-blocking first-run **Create empty workspace** alternative.
- The Impeccable onboarding guidance led to the optional, progressive add → review → save structure and kept the first useful result—the concrete next action—visible immediately after approval.

Evidence:

- `screenshots/wo-0009-intake-review.png`
- `screenshots/wo-0009-intake-review-compact.png`

## 7. Security Review

Blocking findings:

- None.

Verified controls:

- Imported/pasted content is never evaluated, executed, rendered as HTML, or treated as an instruction source.
- Renderer code receives no filesystem path or Node capability. One trusted-sender IPC invokes a main-process picker and returns only bounded content, basename, and normalized format.
- File intake accepts only `.md`, `.markdown`, `.txt`, `.json`, and `.csv`; rejects symbolic links/non-files and files over 512 KB; and requires valid UTF-8.
- URLs require credential-free HTTPS and are canonicalized before duplicate comparison.
- Recognizable API keys, bearer authorization, access/session/refresh tokens, cookies, passwords, private-key blocks, GitHub tokens, OpenAI-style keys, and AWS access-key IDs are rejected before review and rechecked after review edits.
- JSON accepts only known top-level intake categories and allowlisted value/detail fields. Unknown provider/credential fields do not enter staged records.
- Provider credentials remain in the separate OS-backed secret store and are never accepted by intake or included in workspace/external-work exports.
- Replacement forces provider execution to Local only and resets provider-context consent while preserving only non-secret endpoint/model/display preferences.
- Imported text retains the existing untrusted-data notice in provider context; any live transmission still requires the separate destination-and-record context preview.
- Package inventory contains no workspace data, provider secret, environment file, project tests, or screenshots.

Advisories:

- Secret detection is conservative pattern matching, not a proof that arbitrary prose is non-sensitive. The UI and guide explicitly tell operators not to paste secrets.
- `spctl` returns an internal Code Signing subsystem error for this ad-hoc build. This is not treated as a trust pass; strict nested `codesign`, DMG integrity, and packaged runtime tests are the applicable internal evidence.
- The build remains ad-hoc signed and unnotarized; it is not suitable for public distribution.

## 8. Problems Encountered

- TypeScript initially inferred the guided `flatMap` too narrowly; an explicit typed reduction corrected the build.
- Initial tests exposed three useful defects: resource JSON objects lost their URL when a title was present, bearer-header detection grouped incorrectly, and one assistant assertion asked for unrelated source overlap. Parser/security logic and the test query were corrected.
- The first packaged Playwright runs aborted before launch inside the managed sandbox. Direct packaged launch and the identical suites passed with host GUI/process-control permission, isolating the failure to the sandbox boundary rather than application startup.
- Final lifecycle review found that merging into demo could hide or later erase merged real records. Demo labeling now remains active for mixed content, and clear-demo filters synthetic IDs while preserving real intake records/profile.

## 9. Known Limitations

- Parsing is deterministic and intentionally heuristic. JSON uses known category arrays; CSV works best with `type/category/kind` and `value/title/name/content/url` headers; deadlines require ISO `YYYY-MM-DD` plus a title.
- Courses, goals, projects, tasks, and deadline-only items map into the existing learning-path model. Desired skills map into planned certification/evidence records. This avoids schema churn but is less specialized than dedicated task/course collections.
- The native file picker itself is not automated by Playwright. Real filesystem reads and every rejection mode are covered by service tests; the UI staging/review path is covered independently by Electron E2E.
- File import does not crawl URLs, inspect linked documents, infer arbitrary formats, or call an AI model.
- The verification DMG has the same application version and base filename as `.2` but different bytes. It must not be represented as the published `.2` artifact or distributed using the WO-0008 manifest/checksum. A future release requires a separately approved version/tag/manifest step.
- No `/Applications` replacement was performed for WO-0009; the working installed `.2` application was intentionally left untouched.

## 10. Deviations from Work Order

- No schema migration was needed because requested concepts mapped coherently to existing path/source/note/certification records.
- No release manifest was generated, because doing so would overwrite the authoritative WO-0008 artifact identity before a separately approved release step.
- The package was produced and verified locally only. No tag, GitHub release, existing release asset, or `/Applications` installation was changed.

## 11. Rollback Information

Before commit, discard only the scoped WO-0009 files/edits listed above; do not alter `.Codex/` or `.claude/`. After commit, revert the WO-0009 commit as one unit. Workspace schema remains version 3, so existing workspaces do not need a reverse migration. Operators can use the existing full reset to remove local workspace records and the encrypted provider key.

The verification-only DMG is ignored build output and can be rebuilt from source. Do not substitute it into the immutable `v0.1.0-internal.2` release.

## 12. Running Project Score Update

Completion:

- `Complete locally. Real workspace intake, safety controls, regressions, UI verification, signed package verification, and documentation all passed.`

Pace recommendation:

- `Maintain` — the local-first record model now supports useful real operator data without adding integration fragility. Future work should use actual operator feedback before expanding parser heuristics or the schema.

## 13. GitHub Readiness

Ready for GitHub:

- `Yes for a scoped source/docs commit and push after operator approval.`

Requested GitHub action:

- `Scoped WO-0009 commit and direct push to main, as approved. No tag or release publication is proposed in this work order.`

Explicit exclusions:

- `.Codex/`, `.claude/`, `release/`, screenshots, test results, and any unrelated local files.
- Existing `v0.1.0-internal.1` and `v0.1.0-internal.2` tags/releases/assets.

Operator permission requested:

- `Granted in the operator's follow-up on 2026-08-03. The final commit hash and push result are recorded in the session handoff; no tag or publication was authorized.`
