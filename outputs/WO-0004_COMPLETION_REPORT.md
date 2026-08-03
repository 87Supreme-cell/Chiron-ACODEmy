# WO-0004 Completion Report

**Work Order ID:** `WO-0004`
**Final Status:** `Complete`
**Date:** `2026-08-02`

## 1. Outcome Delivered

Added a local-first External Work workspace that lets the student maintain external learning destinations, open validated HTTPS URLs in the operating system's default browser, and return to a visible uncaptured-session queue. The capture workflow turns external work into connected local records: path progress and next action, unverified source links, notes and summaries, skill tags, local file references, certification evidence, and a durable session log.

Today now surfaces uncaptured work, recent sessions, and differentiated follow-ups. The deterministic assistant uses captured sessions for next-work, planning, skills, gaps, progress, and explicit external-work questions. Guarded live-provider context can include only bounded captured-session text after the WO-0003 live-mode controls and a newly required context review; file references, full URLs, paths, credentials, cookies, and internal IDs are excluded.

No third-party API, embedded login, crawler, browser monitoring, cloud service, or new dependency was added.

## 2. Files and Systems Changed

- Governance and completion evidence: `docs/work-orders/WO-0004.md`, `outputs/WO-0004_COMPLETION_REPORT.md`.
- Durable UI design contract: `.impeccable/surfaces/src-externalworkview-tsx.md`, `DESIGN.md`.
- External browser/file/import-export main-process boundary: `electron/external.cjs`, `electron/main.cjs`, `electron/preload.cjs`.
- Strict persistence and provider validation: `electron/store.cjs`, `electron/provider.cjs`.
- External-work types, domain materialization, repository bridge, and provider context: `src/types.ts`, `src/external-work.ts`, `src/data.ts`, `src/provider-context.ts`, `src/vite-env.d.ts`.
- External Work route, Today integration, local assistant reasoning, and responsive UI: `src/ExternalWorkView.tsx`, `src/App.tsx`, `src/assistant.ts`, `src/styles.css`.
- Unit, persistence, provider, and Electron workflow verification: `tests/external.test.ts`, `tests/external-work.test.ts`, `tests/store.test.ts`, `tests/assistant.test.ts`, `tests/provider-context.test.ts`, `tests/provider.test.ts`, `tests/e2e/external-work.spec.ts`.
- Product and operator documentation: `README.md`, `PRODUCT.md`.
- Local ignored UI evidence: `screenshots/wo-0004-external.png`, `screenshots/wo-0004-return-queue.png`, `screenshots/wo-0004-capture.png`, `screenshots/wo-0004-captured.png`, `screenshots/wo-0004-home.png`, `screenshots/wo-0004-compact.png`.
- Packaged artifact: `release/Chiron-ACODEmy-0.1.0-arm64.dmg` and block map; release outputs remain ignored by Git.

Pre-existing untracked verifier markers under `.Codex/` and `.claude/` were not modified and are excluded from WO-0004.

## 3. Commands Executed

Material commands included:

```text
sed -n ... required governance, setup, design, work-order, report, and template documents
sed -n ... graphify and Impeccable skill instructions and relevant source/tests
graphify reflect --if-stale
graphify query ...
graphify save-result ... --outcome dead_end
node .../impeccable/scripts/context.mjs --target src/App.tsx
node .../impeccable/scripts/concept-seed.mjs ...
node .../impeccable/scripts/surface-brief.mjs write ...
node .../impeccable/scripts/detect.mjs --json src/App.tsx src/ExternalWorkView.tsx src/styles.css
npm test
npm run build
npm run verify
npm run test:e2e
npx playwright test tests/e2e/external-work.spec.ts
npm audit --audit-level=moderate
npm run package:dmg
env CHIRON_EXECUTABLE=.../Chiron-ACODEmy npx playwright test tests/e2e/external-work.spec.ts
rg ... URL, IPC, credential, file-reference, provider-context, and embedded-browser scans
git diff --check
git status --short
git diff --stat
shasum -a 256 release/Chiron-ACODEmy-0.1.0-arm64.dmg
```

The first Electron launch was denied by the GUI sandbox. The approved escalated retry and every final Electron run completed successfully.

## 4. Tests and Results

- `npm run verify`: **passed**.
  - Vitest: **6 files, 35/35 tests passed**.
  - TypeScript validation and Vite production build: **passed**.
- `npm run test:e2e`: **passed**, **2/2 Electron workflows** in 17.8 seconds on the final run.
  - Existing core CRUD, provider controls/fallback, assistant, responsive, and restart-persistence regression.
  - External-site create/edit/delete confirmation, OS-browser handoff stub, uncaptured queue, structured capture, linked collection updates, assistant reasoning, Today propagation, responsive layout, and restart persistence.
  - Zero captured console/page errors, failed requests, or unexpected non-`file:` renderer requests.
- Packaged-app verification: **passed**, **1/1 external-work workflow** against `release/mac-arm64/Chiron-ACODEmy.app` in 7.2 seconds.
- External boundary tests cover HTTPS-only and credential-free URLs, OS-shell invocation, regular-file references without content reads, strict transfer normalization, unknown credential-field removal, path-redacted export/import, and private export permissions.
- Capture tests cover materialization into paths, sources, notes/summaries, certifications, sessions, validation, collision-safe import merge, dashboard recommendations, and local assistant reasoning.
- Provider-context tests cover relevant captured-session selection, unrelated-session exclusion, untrusted-text separation, hostname-only link provenance, and omission of file paths/full URLs.
- `npm audit --audit-level=moderate`: **passed**, 0 vulnerabilities.
- `git diff --check`: **passed**.
- Installer packaging: **passed**; unsigned Apple-silicon DMG is 119 MB with SHA-256 `fed99b47ae299bb6352812f908e016dff79d4ea6c1eee1d0d92230b018a0fb5c`.
- Impeccable final design re-review: **SHIP** after readability, sticky capture actions/trust notice, compact labels, queue wording, recommendation hierarchy, and populated-state evidence were improved.

## 5. Acceptance Criteria Results

- Maintain external learning sites with the approved fields: **passed**.
- Open only validated HTTPS destinations through the OS default browser: **passed**.
- Create an uncaptured session only after successful handoff: **passed**.
- Capture notes, summary, links, file references, progress, next action, evidence, and practiced skills: **passed**.
- Materialize captured work into learning paths, sources, knowledge, certifications, dashboard guidance, and assistant reasoning: **passed**.
- Preserve usefulness without integrations or required network access after capture: **passed**.
- External site/session import and export with collision-safe merge and path redaction: **passed**.
- Persistence after Electron restart: **passed** in development and packaged-app workflows.
- Polished Symbrook dark-first daily student UI: **passed** by visual inspection and independent final design review.
- Security review for URLs, browser handoff, untrusted content, secret/cookie exclusion, file references, and provider boundaries: **passed**, with no blocking findings.

## 6. Stability Findings

- Browser-open failure, invalid URL, canceled file/transfer dialogs, malformed import, and failed persistence return explicit safe failures.
- An external session is not fabricated if the OS browser handoff fails.
- Deleting a site preserves session history through a site-name snapshot.
- Existing workspaces normalize to data version 2 with empty external collections; WO-0001 through WO-0003 records and controls remained green in the full regression.
- Imported collisions preserve existing local records. Unknown fields and invalid records are discarded.
- Capture requires at least one meaningful result, progress change, evidence item, skill, or next action.
- Source links become unverified records and require a later trust decision.
- No crash, blank screen, stale-dialog failure, horizontal overflow, unexpected renderer request, or data-loss defect remained in final verification.

## 7. UI Verification

- External Work uses a destination directory, active Return Queue, and captured-session ledger rather than generic dashboard cards.
- The active queue identifies opened time, site, path, status, and capture action; the empty state explains how to create a handoff.
- Site rows expose category, browser-login reminder, related path, last-opened state, and one dominant browser action.
- The capture dialog groups session progress, returned knowledge, and evidence/skills. Its sticky footer keeps the completion action and untrusted/provider boundary visible throughout the long form.
- At 1040×680, navigation becomes a drawer and site metadata retains inline labels without horizontal overflow.
- Today shows external session history and evidence counts; assistant responses identify captured site facts and keep pasted content labelled as untrusted evidence.
- The first independent finish review withheld ship on new-surface text size, buried modal actions, compact labels, and incomplete visual evidence. All four were addressed; the same reviewer returned **SHIP**.

Evidence:

- `screenshots/wo-0004-external.png`
- `screenshots/wo-0004-return-queue.png`
- `screenshots/wo-0004-capture.png`
- `screenshots/wo-0004-captured.png`
- `screenshots/wo-0004-home.png`
- `screenshots/wo-0004-compact.png`

Screenshots are local QA artifacts and intentionally ignored by Git.

## 8. Security Review

Blocking:

- None.

Required follow-up:

- None for WO-0004 acceptance.

Advisory:

- The existing local profile is a convenience shell, not authentication. Workspace JSON and referenced file paths are user-permission restricted but are not application-level encrypted.
- `shell.openExternal` transfers control to the user's browser and destination. Chiron cannot guarantee the destination's privacy, authentication, availability, or content safety.
- Free-text fields can contain sensitive strings if the user pastes them. The app provides no credential fields, strictly allowlists persisted/imported structure, and warns against credential entry, but it cannot infer every secret in authored notes.
- Absolute file paths remain private local metadata and can become stale. They are never read, copied, previewed, uploaded, included in provider context, or accepted from imported bundles; exports/imports retain only file display name and size.
- Prompt injection is risk-reduced, not eliminated. Captured/imported text is cleaned, bounded, provenance-labelled, React-rendered as inert text, and placed only in the provider's untrusted data envelope. Provider requests have no tools, navigation, file, command, or mutation authority.
- Live providers control retention, processing, regional handling, and cost after an explicitly approved request leaves the device. Provider consent advances from version 1 to 2 so previously approved contexts are reviewed again before external-session text can be included.
- A transient success toast can briefly overlap part of the modal action zone in screenshot timing; actions remain available and the toast dismisses automatically. This is a non-blocking visual polish note.
- `DESIGN.md` remains newer than `.impeccable/design.json`; the optional generated sidecar was intentionally not regenerated as an unrelated maintenance action.
- The DMG remains unsigned and unnotarized, so Gatekeeper will not treat it as a publicly trusted application.

Not applicable or safely bounded:

- Only credential-free HTTPS URLs with a hostname and maximum length are accepted. HTTP, `file:`, `javascript:`, embedded username/password, malformed, and oversized URLs are rejected in renderer validation and again in the main process.
- Third-party pages are never loaded into Electron. Window creation, navigation denial, sandboxing, context isolation, disabled Node integration, trusted IPC sender checks, and renderer request blocking remain unchanged.
- File selection uses a native dialog in the main process, accepts at most eight regular non-symlink files, and returns bounded metadata only. No file-content read occurs.
- External transfer files are strict 2 MB versioned JSON with maximum record counts, allowlisted fields, safe native dialogs, and `0600` export permissions.
- Imported external content cannot introduce cookies, tokens, passwords, unknown executable structure, or absolute file paths.
- Live context includes only prompt-relevant captured sessions or an explicit progress/evidence summary fallback, never uncaptured sessions, site-directory notes/URLs, local file metadata, full source URLs, or internal IDs.
- No crawler, embedded browser login, OAuth, browser token/session storage, browser monitoring, background activity, command execution, telemetry, cloud sync, or new dependency was added.
- Dependency audit reports 0 vulnerabilities.

## 9. Problems Encountered

- The first Electron verification attempt was blocked by the GUI sandbox and exited before launch. The approved external launch permission resolved it; final development and packaged-app runs passed.
- Early E2E assertions used ambiguous text locators after the same captured summary appeared in both the dialog and ledger. The harness was tightened to semantic surface locators; no product failure was involved.
- The first visual finish review correctly found small functional text, below-fold capture controls/trust copy, unlabeled compact metadata, duplicated recommendation language, and missing populated-state evidence. A single focused fix batch resolved the blocking UI findings, and the re-review returned `SHIP`.
- Graphify's current repository graph covered governance and early work only, so its result was recorded as a dead end and direct repository inspection was used.
- The Impeccable detector reported broad advisory palette/type/radius drift inherited from the established stylesheet and stale optional sidecar. No unapproved system-wide rewrite or sidecar regeneration was performed.

## 10. Known Limitations

- External sites are a manual directory and handoff log. There is no API integration, authentication, page capture, metadata fetch, crawling, or automatic browser-activity detection.
- A browser handoff records that Chiron successfully invoked the OS browser, not that the destination loaded or that work occurred.
- Local files are references only; moved or deleted files are not detected, and imported/exported records intentionally cannot recreate absolute paths.
- External-work transfer is a dedicated sites/sessions bundle, not a full workspace backup.
- Captured links create separate unverified source records; duplicate semantic links across sessions are not automatically consolidated.
- Session logs use the existing path progress/next-action model; a separate milestone subsystem remains out of scope.
- The installer remains Apple-silicon, unsigned, and unnotarized.

## 11. Deviations from Work Order

- No product-scope deviation.
- The work order allowed local file attachment or reference where safe/feasible. The implementation deliberately uses metadata-only native file references rather than copying or reading files.
- Importing absolute file paths was further restricted: imported bundles always redact paths, even if a hand-authored JSON file attempts to provide one.
- A provider consent-version advance was included because captured external text is a new outbound data category and the existing WO-0003 consent could not safely be assumed to cover it.
- A fresh macOS `.dmg` and packaged-app E2E check were completed even though installer rebuilding was not an explicit WO-0004 acceptance criterion.

## 12. Rollback Information

Revert the WO-0004 source, tests, styles, work order, surface brief, and documentation diff to restore WO-0003 behavior. Existing WO-0001 through WO-0003 records remain structurally compatible. An older normalizer ignores the new external collections. Export external-work records before rollback if their session history must be retained; path-redacted exports intentionally cannot restore local absolute file references.

## 13. Running Project Score Update

Completion:

- Approved work orders completed: `4/4` after operator acceptance of this report.
- WO-0004 acceptance criteria: all passed.
- Automated verification: unit/persistence/security `35/35`; Electron E2E `2/2`; packaged-app external workflow `1/1`; production build and DMG packaging passed; dependency audit clean.
- Reopened work orders: `0`.
- Blocking defects: `0`.
- Blocking or required-follow-up security findings: `0`.
- Score scale and weights remain `TBD by operator`; no unsupported numeric score is assigned.

Pace recommendation:

- `Maintain`

Evidence:

- The feature adds deliberate external navigation, untrusted imports, private path metadata, and a new provider-context category without weakening Electron isolation, local-only operation, provider consent, or repository hygiene. Verification covers pure logic, persistence, runtime, packaged runtime, responsive UI, failure handling, unexpected network traffic, dependency risk, security boundaries, and independent design review.

## 14. GitHub Readiness

Ready for GitHub:

- `Yes`, pending operator review and explicit permission.

Requested GitHub action:

- Commit the scoped WO-0004 source, tests, work order, surface brief, completion report, and documentation, then push to `origin/main` only with explicit operator permission.

Operator permission requested:

- Granted in the active task on 2026-08-02 for the scoped WO-0004 commit and push to `origin/main`.
