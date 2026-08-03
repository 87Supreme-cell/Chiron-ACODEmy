# WO-0010 Completion Report

**Work Order:** `WO-0010 - Publish Internal Release 3 from Latest Main`

**Status:** Pre-publication verification complete; clean-source artifact, `/Applications` verification, Git operations, tag, and GitHub prerelease are pending operator approval

**Prepared:** 2026-08-03

## 1. Outcome at the Publication Gate

The current `main` branch is exactly `40d98bb4150892d66f6cbb0c76b37645795b5308`, matches `origin/main`, and satisfies the requirement to include that WO-0009 commit or newer.

WO-0010 now generates packaged release provenance from Git, embeds it as a bounded JSON resource, validates it in the Electron main process, and shows the release tag, full source commit, compact build identity, architecture, and assistant mode in **Settings → Storage and release support**. Privacy-safe diagnostics include the tag and commit without including local paths, workspace content, or provider configuration.

Final packaging fails closed when tracked source is modified. A deliberately marked rehearsal DMG was built only to exercise packaging, signature, mounted-image, and packaged-runtime behavior before the Git gate. It is **not** the Internal Release 3 artifact and must not be distributed.

No commit, push, tag, GitHub release, or `/Applications` replacement has occurred. Existing `v0.1.0-internal.1` and `v0.1.0-internal.2` releases are unchanged.

## 2. Files and Systems Changed

- `package.json` and `.gitignore` — Internal Release 3 identity contract, generated-resource packaging, and ignored generated metadata.
- `scripts/prepare-release-identity.mjs` — derives tag/commit/version/architecture from the release configuration and Git; rejects tracked dirty state unless an explicit rehearsal override is used.
- `electron/release-identity.cjs` and `electron/main.cjs` — validates packaged metadata and exposes it through the existing trusted IPC boundary.
- `src/types.ts`, `src/data.ts`, and `src/App.tsx` — typed metadata, safe development fallbacks, visible Settings identity, and a non-publishable warning for dirty/unidentified builds.
- `electron/diagnostics.cjs` — release tag and source commit in the privacy-safe diagnostic summary.
- `scripts/release-manifest.mjs` — WO-0010 manifest path and fail-closed embedded identity verification while retaining WO-0008 signing checks.
- `tests/release-identity.test.ts`, `tests/diagnostics.test.ts`, and Electron E2E — valid/fallback identity, diagnostic boundary, packaged Settings identity, and intake persistence stabilization.
- `docs/INTERNAL_RELEASE_GUIDE.md` and `docs/RELEASE_CHECKLIST.md` — `.3` provenance, WO-0009 intake, final identity checks, and Keychain/local-only guidance.
- `docs/work-orders/WO-0010.md`, `outputs/WO-0010_RELEASE_NOTES.md`, and this report — work-order, handoff, and release evidence.

No dependency, schema, provider behavior, network capability, updater, telemetry, or unrelated product feature was added.

## 3. Material Commands Executed

```text
git rev-parse HEAD
git merge-base --is-ancestor 40d98bb4150892d66f6cbb0c76b37645795b5308 main
npm run verify
npm run test:e2e
npx playwright test <targeted affected specifications>
npm audit --audit-level=moderate
targeted credential/private-data/network/updater scans
node scripts/prepare-release-identity.mjs
CHIRON_ALLOW_DIRTY_RELEASE=1 npm run package:dmg
codesign --verify --deep --strict --verbose=4 <rehearsal staged app>
hdiutil verify release/Chiron-ACODEmy-0.1.0-arm64.dmg
CHIRON_EXECUTABLE=<rehearsal staged executable> npx playwright test
hdiutil attach -readonly -nobrowse -mountpoint <isolated mount> <rehearsal DMG>
CHIRON_EXECUTABLE=<mounted rehearsal executable> npx playwright test tests/e2e/workspace-intake.spec.ts
npx asar list <rehearsal app.asar>
npm run release:verify
git diff --check
gh repo view 87Supreme-cell/Chiron-ACODEmy
gh release view v0.1.0-internal.3
git ls-remote --tags origin v0.1.0-internal.3
```

## 4. Verification Results

- Required WO-0009 baseline: **passed**; `main` is `40d98bb4150892d66f6cbb0c76b37645795b5308` and the ancestor check succeeds.
- Unit/domain/security tests: **60/60 passed** across 12 files.
- TypeScript and Vite production build: **passed**.
- Source Electron E2E: **4/4 passed** in the final controlled run.
- Dependency audit: **passed**, 0 vulnerabilities.
- Impeccable mechanical detector: **completed**; it reported incumbent advisory palette/type-scale literals in the existing stylesheet. WO-0010 added no CSS token, color, radius, typography, layout, or motion rule.
- Settings identity visual review: **passed** at `1440×900`; long data path, separate tag/commit rows, compact identity, architecture, and non-release warning wrap inside the existing ledger.
- Dirty-source release guard: **passed**; ordinary identity generation stops before packaging with tracked changes.
- Rehearsal packaged-app E2E: **4/4 passed** with isolated data and the E2E-only secure-storage substitute.
- Rehearsal mounted-DMG WO-0009 intake E2E: **1/1 passed**, including exact tag/commit visibility, replace/merge/review, persistence, Today/Assistant grounding, duplicate handling, and secret rejection.
- Rehearsal staged strict/deep code signature: **passed**.
- Rehearsal DMG `hdiutil verify`: **passed**.
- Rehearsal bundle metadata: **passed** — `com.symbrook.chironacodemy`, version `0.1.0`, architecture `arm64`.
- Rehearsal ASAR allowlist scan: **passed** across 3,632 entries; no workspace JSON, provider-secret file, `.env`, screenshots, project tests/docs/outputs, `.Codex`, `.claude`, or updater path was found.
- Final `git diff --check`: **passed** at this gate.
- Private repository identity: **passed** for `87Supreme-cell/Chiron-ACODEmy`.
- `.3` namespace: **available**; no remote tag and no GitHub release currently exists.

The rehearsal artifact is `123557296 bytes`, SHA-256 `02c18c9c9a7efda026e101d165d9e999563f665f2c11d048468d4ee067c96cdc`. Its embedded metadata explicitly records `workingTreeDirty: true`. `npm run release:verify` correctly rejects it with `packaged release identity marks the source worktree as modified`. These bytes and checksum are not release evidence and must not be uploaded or placed in the final manifest.

## 5. Security Findings

Blocking findings:

- None in the source changes or rehearsal package.

Verified controls:

- Build identity accepts only a strict internal-release tag, full lowercase Git SHA, matching version, matching architecture, schema version, and boolean dirty flag.
- Missing, malformed, mismatched, or dirty packaged identity is non-publishable; final release verification rejects dirty metadata.
- The embedded JSON contains no branch, repository URL, username, filesystem path, workspace record, endpoint, credential, or environment value.
- Existing renderer sandbox, context isolation, disabled Node integration, trusted-sender IPC checks, outbound-request blocking, import trust boundary, provider-context consent, and E2E-only secure-storage adapter remain unchanged.
- Provider authorization remains the single expected runtime bearer-header sink. No credential literal or secret file was added or packaged.
- Automated source, staged, and mounted runs used `CHIRON_E2E=1` plus isolated user-data paths and did not invoke ordinary macOS Keychain storage.
- The guide and release notes state that choosing **Save key securely** may trigger an expected macOS Keychain prompt. If denied or cancelled, the key remains unsaved and the operator should keep **Local only** enabled; intake, dashboard, capture, and deterministic assistant use continue locally.
- WO-0008 ad-hoc signing, hardened runtime, strict verification, sealed-resource checks, and required Electron entitlements remain enforced.

Advisories:

- Ad-hoc signing establishes bundle integrity only. The build is not Developer ID signed or notarized and remains private/internal.
- `disable-library-validation` remains the documented Electron ad-hoc hardened-runtime tradeoff.
- The exact normal Keychain prompt/denial flow is not automated because doing so would touch operator credential state; guidance and local-only fallback are documented, while E2E explicitly avoids Keychain.

## 6. Problems Encountered

- The first full source E2E run retained an obsolete generic-build assertion and then experienced two downstream worker/process failures. The identity assertion was updated; the intake test now polls persisted personal state before checking the rendered demo label. Targeted reruns passed, followed by a clean full 4/4 source run.
- Packaged Playwright launches initially failed with `EPERM` under workspace process controls. The same signed executable passed all 4 tests with the required host process-control permission, isolating the failure to the sandbox boundary.
- Electron Builder initially lacked network access for its required Electron package. The approved packaging command succeeded with narrowly escalated network access.

## 7. Pending Final Release Gates

The following are intentionally incomplete until the operator authorizes commit/push/tag/publication:

1. Commit and push the WO-0010 release-source changes, producing the exact clean source commit to embed.
2. Build the final DMG once from that clean commit without `CHIRON_ALLOW_DIRTY_RELEASE`.
3. Generate `outputs/WO-0010_RELEASE_MANIFEST.md`, `release/SHA256SUMS.txt`, and the final tester-guide checksum; run `npm run release:verify`.
4. Verify the final staged and mounted app, checksum, package inventory, signature, entitlements, and exact embedded tag/commit.
5. Replace only `/Applications/Chiron-ACODEmy.app` from the exact final mounted DMG, confirm quarantine state, strict signature, launch, WO-0009 intake visibility, and release identity once with isolated data.
6. Update this report with final artifact size/SHA and install evidence; commit/push the evidence while leaving the release tag pointed at the embedded source commit.
7. Create annotated tag `v0.1.0-internal.3`, publish the private prerelease with only the DMG and `SHA256SUMS.txt`, and read back tag/release/assets. Existing `.1` and `.2` remain unchanged.

## 8. GitHub Readiness

The scoped source is ready for the explicit publication gate. The repository is private, the `.3` tag/release namespace is unused, release notes are drafted, source/package rehearsal gates pass, and final verification is designed to reject the current dirty rehearsal bytes.

Operator permission is required before any commit, push, tag, or GitHub prerelease publication.
