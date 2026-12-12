# WO-0003 Completion Report

**Work Order ID:** `WO-0003`
**Final Status:** `Complete`
**Date:** `2026-08-02`

## 1. Outcome Delivered

Added an optional, guarded OpenAI-compatible live assistant while preserving Chiron's deterministic local assistant as the default and universal fallback. The operator can configure an HTTPS `/v1` endpoint and model, save or remove a key through Electron's OS-backed `safeStorage`, explicitly turn off local-only mode, and review the exact bounded local context before the first live request.

The key remains outside workspace JSON and is never returned to the renderer. Provider requests originate only in the Electron main process, include one current question plus prompt-relevant local evidence, carry no conversation history or tools, and fall back to local guidance for missing/corrupt credentials, configuration errors, timeouts, network failures, provider failures, and malformed responses.

Per operator direction, no real API key was created, entered, logged, committed, or used. A successful billable live call is therefore not claimed.

## 2. Files and Systems Changed

- Work order and completion evidence: `docs/work-orders/WO-0003.md`, `outputs/WO-0003_COMPLETION_REPORT.md`.
- Main-process provider and secret boundary: `electron/provider.cjs`, `electron/main.cjs`, `electron/preload.cjs`.
- Non-secret local settings and normalization: `electron/store.cjs`, `src/data.ts`, `src/types.ts`, `src/vite-env.d.ts`.
- Minimal prompt-relevant context selection: `src/provider-context.ts`.
- Assistant/settings/consent experience: `src/App.tsx`, `src/styles.css`.
- Provider, context, persistence, and Electron workflow verification: `tests/provider.test.ts`, `tests/provider-context.test.ts`, `tests/store.test.ts`, `tests/e2e/workspace.spec.ts`, `playwright.config.ts`.
- Product, design, and operator documentation: `README.md`, `PRODUCT.md`, `DESIGN.md`.
- Local ignored UI evidence: `screenshots/wo-0003-settings.png`, `screenshots/wo-0003-context-review.png`.

Pre-existing untracked verifier markers under `.Codex/` and `.claude/` were not modified and are excluded from WO-0003.

## 3. Commands Executed

Material commands included:

```text
sed -n ... required governance, design, work-order, completion-report, and template documents
sed -n ... openai-platform-api-key, openai-docs, graphify, and Impeccable instructions
codex mcp add openaiDeveloperDocs --url https://developers.openai.com/mcp
graphify reflect --if-stale
graphify query ...
graphify save-result ... --outcome useful
OpenAI official documentation lookup for API authentication and Chat Completions
Electron official documentation lookup for safeStorage and application security
node .../impeccable/scripts/context.mjs --target src/App.tsx
node .../impeccable/scripts/detect.mjs --json src/App.tsx src/styles.css
npm test
npm run build
npm run verify
npm run test:e2e
npm audit --audit-level=moderate
rg ... credential, provider, IPC, context, and network-boundary scans
git diff --check
git status --short --branch
git diff --stat
git diff --name-only
git ls-files --others --exclude-standard
```

The final sandboxed audit attempt could not resolve `registry.npmjs.org`; the approved network-enabled retry completed successfully.

## 4. Tests and Results

- `npm run verify`: **passed**.
  - Vitest: **4 files, 24/24 tests passed**.
  - TypeScript validation and Vite production build: **passed**.
- `npm run test:e2e`: **passed**, **1/1** full Electron workflow in 12.1 seconds (12.3 seconds total) on the final run.
  - Existing CRUD, search, confirmations, deterministic assistant actions, responsive layout, and restart persistence.
  - No-key local mode and persisted non-secret endpoint/model settings.
  - Password-masked empty key field that is never repopulated.
  - Live-mode refusal without a key.
  - First-request destination/model/context review and cancel-without-send behavior.
  - Corrupt-secret provider error and deterministic fallback.
  - Forced live setting with no key and deterministic fallback.
  - Zero captured console/page errors, failed requests, or unexpected non-`file:` renderer requests.
- Provider unit coverage: encrypted storage adapter, `0600` secret file, status redaction, deletion, no plaintext fallback, missing-key no-fetch, endpoint/model/context validation, redirect denial, instruction/data separation, no tools/history, redacted provider errors, malformed responses, and timeout fallback.
- Context unit coverage: prompt-relevant selection, bounded size, private source-location omission, record-ID omission, progress-summary behavior, and malicious-looking stored text remaining inert data.
- `npm audit --audit-level=moderate`: **passed**, 0 vulnerabilities.
- `git diff --check`: **passed**.
- Credential scan: **passed**; no real API-key pattern or hard-coded bearer credential was found.
- Impeccable detector: **advisory only**; it reported existing design-token literal/ramp drift and a stale optional design sidecar, with no blocking structural issue in the new workflow.

## 5. Acceptance Criteria Results

- Full local operation with no key or network: **passed**.
- Local-only default for new and normalized existing workspaces: **passed**.
- Local credential configuration with safest available Electron option: **passed by implementation and mock-adapter tests**; real macOS Keychain interaction remains intentionally untested without the operator's credential.
- No plaintext secret fallback, workspace persistence, renderer read API, log output, or committed key: **passed**.
- Explicit live opt-in and clear `Offline Local Mode`, `Provider Ready`, and `Provider Error` states: **passed**.
- User-visible first-request context review: **passed**.
- Minimum bounded context with destination/model visibility: **passed**.
- Prompt-injection boundary and no provider tool authority: **passed**.
- Graceful fallback for missing key and provider failures: **passed**.
- Provider config, fallback, no-key, persistence, runtime, UI, and security verification: **passed**.
- Successful real provider response: **not run by approved operator choice**; the compatible request/response contract is covered with an injected mock provider.

## 6. Stability Findings

- The deterministic assistant remains available regardless of provider state and is used automatically on every handled live failure.
- Provider prompts, contexts, responses, secret files, endpoints, and model identifiers have explicit limits and validation.
- Requests deny redirects, abort after 30 seconds, cap response bodies at 128 KiB, and expose only classified errors rather than provider bodies.
- A missing or corrupt secret never produces a network request with an invalid credential.
- Key-save and key-removal bridge failures preserve existing settings and show recovery copy. A final review caught and fixed a case where failed deletion could previously have been reported as success.
- E2E persistence checkpoints now wait for the actual workspace JSON state, eliminating a startup/save timing race in the verification harness.
- No crash, blank screen, data loss, horizontal overflow, or unresolved workflow defect was observed in the final run.

## 7. UI Verification

- Settings clearly separates provider destination/model, local-only control, secret handling, provider policy, and local storage safety.
- The default state reads `Offline Local Mode`; live opt-in and error fallback language remains visible in settings, navigation, and assistant surfaces.
- The key input is password-masked, uncontrolled, never repopulated, and cleared after every save attempt.
- The first-request dialog shows destination, model, byte count, selected record titles, provenance, and bounded excerpts, with explicit cancel and approval actions.
- Screenshot review caught internal record identifiers in an earlier context draft; they were removed before final verification.
- Settings and consent surfaces preserve the Symbrook dark-first hierarchy at 1440×900, while the complete workspace remains usable at 1040×680 without horizontal overflow.
- Keyboard dialog behavior, focus visibility, disabled states, responsive navigation, and reduced-motion behavior remain intact.

Evidence:

- `screenshots/wo-0003-settings.png`
- `screenshots/wo-0003-context-review.png`

Screenshots are local QA artifacts and intentionally ignored by Git.

## 8. Security Review

Blocking:

- None.

Required follow-up:

- None for WO-0003 acceptance.

Advisory:

- A real credential and successful provider call were intentionally deferred. The operator should later verify macOS Keychain access and provider behavior through the UI using a limited-scope key, without sharing the key in chat, source, screenshots, or logs.
- `safeStorage` encrypts the separate credential using the OS facility and the file is mode `0600`, but deletion cannot guarantee physical secure erasure from storage media. Revoke the key at the provider if exposure is suspected.
- Custom providers control processing, retention, regional handling, and charges after approved context leaves the device. The UI identifies this boundary before the first request.
- URL validation blocks HTTP, credentials in URLs, queries, fragments, redirects, obvious private/loopback/local hosts, private IPv4 ranges, and IPv6 endpoints. DNS rebinding or a public hostname resolving privately cannot be eliminated through syntax validation alone.
- Prompt injection is risk-reduced, not mathematically eliminated. Local source/note text is control-character cleaned, bounded, provenance-labelled, placed only in an untrusted JSON data envelope, and given no tools, navigation, file, command, or mutation authority.
- The existing local profile remains a convenience shell, not authentication. Workspace JSON is permission-restricted but not application-level encrypted.
- `DESIGN.md` remains newer than `.impeccable/design.json`; refreshing that optional design-tool sidecar is a maintenance follow-up, not a security or product blocker.

Not applicable or safely bounded:

- The key is handled only by an uncontrolled password input, narrow preload save call, and main-process provider service. No renderer API can retrieve it, and status responses contain only booleans and redacted messages.
- Non-secret endpoint, model, mode, and consent version are normalized in workspace JSON; the encrypted credential is stored separately under Electron user data.
- Main-process IPC validates exact trusted renderer origins. Context isolation, sandboxing, disabled Node integration, navigation denial, and renderer request blocking remain enabled.
- Live requests contain a fixed system guardrail, the current question, and at most 12 selected records/20 KiB of cleaned context. Conversation history, local paths/URLs, internal UUIDs, files, tools, and unrelated records are omitted.
- Provider response text is rendered through React as inert text and cannot invoke Electron capabilities.
- No SDK or native dependency was added; the existing dependency audit reports 0 vulnerabilities.

## 9. Problems Encountered

- No usable API key was present. The operator explicitly chose to proceed without one, so secure storage and provider contracts were verified without a real secret or billable request.
- The official OpenAI documentation MCP was not initially configured. It was added to Codex, but the running session could not hot-load it; official OpenAI web documentation was used as the permitted fallback.
- Visual context review exposed internal record UUIDs in an early context envelope. The selector and contract were revised to send readable provenance only, and tests now prevent regression.
- Final failure-mode review found misleading key-deletion success handling. It was corrected before final verification.
- Two intermediate E2E runs failed: one on an animated menu detachment and one because the workflow advanced before initial local persistence settled. The harness now dispatches the semantic menu action and waits on JSON persistence checkpoints; the final complete run passed.
- The final sandboxed npm audit failed on DNS resolution. The approved network-enabled retry passed with 0 vulnerabilities.
- The design detector reported broad stylesheet/design-sidecar drift inherited from the existing system. No blanket token rewrite or unapproved sidecar regeneration was performed.

## 10. Known Limitations

- No successful live AI response or real macOS Keychain save/delete was verified because the operator deferred credential entry.
- The integration targets the widely supported OpenAI-compatible Chat Completions contract; a provider that implements a different compatibility surface will return a safe error and local fallback.
- Streaming, model discovery, usage/cost display, multi-provider routing, and provider-specific options are out of scope.
- First-request context consent is remembered for the configured endpoint/model and reset when either changes or the key is removed; it is not shown before every request.
- Custom-host validation cannot fully prevent DNS rebinding.
- Existing unsigned/unnotarized Apple-silicon packaging and local profile/workspace-encryption limitations are unchanged.

## 11. Deviations from Work Order

- No product-scope deviation.
- The approved plan anticipated runtime verification without a credential. Accordingly, successful provider behavior was contract-tested with a mock rather than presented as a real live call.
- No new dependency was required; Electron's existing `safeStorage` and Node's built-in `fetch` provide the narrowest implementation.
- No installer rebuild was requested or required because WO-0003 acceptance targets provider configuration and guarded runtime behavior.

## 12. Rollback Information

Revert the WO-0003 source, tests, styles, work order, and documentation diff to restore WO-0002 local-only behavior. Existing learning records remain schema-compatible. Removing `provider-secret.bin` disables the credential without affecting workspace JSON; the in-app remove action is preferred. Unknown provider settings are safely ignored by the older WO-0002 normalizer after rollback.

## 13. Running Project Score Update

Completion:

- Approved work orders completed: `3/3` after operator acceptance of this report.
- WO-0003 acceptance criteria: all passed except the intentionally deferred real-credential/live-service observation, which is not claimed.
- Automated verification: unit/persistence/security `24/24`; Electron E2E `1/1`; production build passed; dependency audit clean.
- Reopened work orders: `0`.
- Blocking defects: `0`.
- Blocking or required-follow-up security findings: `0`.
- Score scale and weights remain `TBD by operator`; no unsupported numeric score is assigned.

Pace recommendation:

- `Maintain`

Evidence:

- The high-risk credential and outbound-data boundary is implemented without plaintext fallback, new dependencies, renderer privilege, or loss of offline behavior. Final validation covers logic, persistence, packaged Electron workflows, responsive UI, failure recovery, unexpected network activity, dependency risk, and repository hygiene.

## 14. GitHub Readiness

Ready for GitHub:

- `Yes`, pending operator review and explicit permission.

Requested GitHub action:

- Commit the scoped WO-0003 source, tests, work order, completion report, and documentation, then push to `origin/main` only with explicit operator permission.

Operator permission requested:

- Granted in the active task on 2026-08-02 for the scoped WO-0003 commit and push to `origin/main`.
