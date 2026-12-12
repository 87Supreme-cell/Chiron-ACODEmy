# WO-0010 Completion Report

**Work Order:** `WO-0010 - Publish Internal Release 3 from Latest Main`

**Status:** Complete — private Internal Release 3 published and independently read back

**Prepared:** 2026-08-03

## 1. Outcome

The release source is commit `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7`, which is newer than and contains required WO-0009 commit `40d98bb4150892d66f6cbb0c76b37645795b5308`. It was pushed to private `origin/main` before final packaging.

WO-0010 now generates packaged release provenance from Git, embeds it as a bounded JSON resource, validates it in the Electron main process, and shows the release tag, full source commit, compact build identity, architecture, and assistant mode in **Settings → Storage and release support**. Privacy-safe diagnostics include the tag and commit without including local paths, workspace content, or provider configuration.

Final packaging fails closed when tracked source is modified. The final DMG was built once from the clean release-source commit and embeds that exact full SHA with `workingTreeDirty: false`.

The exact final DMG app was copied into `/Applications`, verified, and launched through the installed executable with isolated local data. The installed test completed WO-0009 review/replace/merge/persistence and confirmed the `.3` tag and source commit in Settings. The prior installed app is recoverably preserved at `/private/tmp/Chiron-ACODEmy.pre-wo10-20260803.app`.

Annotated tag `v0.1.0-internal.3` peels to the exact embedded release-source commit. Private GitHub prerelease `364359592` is published, is not a draft, remains marked prerelease, and contains exactly the DMG and checksum file:

- `https://github.com/87Supreme-cell/Chiron-ACODEmy/releases/tag/v0.1.0-internal.3`

Existing `v0.1.0-internal.1` and `v0.1.0-internal.2` releases remain unchanged.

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
git commit -m "Prepare internal release 3"
git push origin main
npm run package:dmg
npm run release:manifest
npm run release:verify
shasum -a 256 -c SHA256SUMS.txt
codesign -d --verbose=4 --entitlements :- <final staged app>
CHIRON_EXECUTABLE=<final staged executable> npx playwright test
ditto <exact mounted final app> /Applications/Chiron-ACODEmy.app
xattr -dr com.apple.quarantine /Applications/Chiron-ACODEmy.app
codesign --verify --deep --strict --verbose=4 /Applications/Chiron-ACODEmy.app
CHIRON_EXECUTABLE=/Applications/Chiron-ACODEmy.app/Contents/MacOS/Chiron-ACODEmy npx playwright test tests/e2e/workspace-intake.spec.ts
```

## 4. Verification Results

- Required WO-0009 baseline: **passed**; release source `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7` contains `40d98bb4150892d66f6cbb0c76b37645795b5308`.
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
- Clean release-source commit/push: **passed**; private `origin/main` accepted `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7` before packaging.
- Final artifact identity: **passed** — release tag `v0.1.0-internal.3`, commit `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7`, `workingTreeDirty: false`.
- Final manifest/checksum agreement: **passed**.
- Final staged packaged-app E2E: **4/4 passed**.
- Final staged signature and entitlements: **passed** — ad-hoc/runtime flags, sealed resources, bound bundle metadata, no Team ID, and all three required Electron entitlements.
- Final DMG `hdiutil verify`: **passed**.
- Exact `/Applications` copy: **passed**; installed ASAR is byte-identical to the mounted source, quarantine is absent after the documented exact-path command, and strict/deep signature verification passes.
- Installed WO-0009 and identity E2E: **1/1 passed**; the app opened from `/Applications`, displayed `.3` plus the full release-source commit, and completed intake review/replace/merge/persistence and grounded guidance with isolated data.
- Annotated tag: **passed** — tag object `bf6b79923e44add828890c277506c3b896940a68` peels to `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7`.
- Private GitHub prerelease: **passed** — release `364359592`, non-draft, prerelease enabled, published `2026-08-03T17:38:37Z`.
- Published asset allowlist: **passed** — exactly `Chiron-ACODEmy-0.1.0-arm64.dmg` and `SHA256SUMS.txt`.
- Published DMG metadata: **passed** — asset `500345810`, `123557295 bytes`, GitHub digest `sha256:d9248ce80134f4f5e8b87052c7441393a17760955fb8234d4988e98d5295226c`.
- Published checksum metadata: **passed** — asset `500291543`, `97 bytes`, GitHub digest `sha256:2d0d8670542e0292e1ab81d6b1a00158c681497a31c0855525a69d54ea4b117c`.
- Fresh published-asset read-back: **passed** via the authenticated release-asset API; the downloaded DMG and checksum file are byte-identical to the frozen local assets.
- Downloaded DMG integrity/signature: **passed** — independent SHA-256, `hdiutil verify`, mounted strict/deep signature, installed/downloaded ASAR identity, and clean embedded release metadata all agree.

The final frozen artifact is `release/Chiron-ACODEmy-0.1.0-arm64.dmg`, `123557295 bytes`, SHA-256 `d9248ce80134f4f5e8b87052c7441393a17760955fb8234d4988e98d5295226c`.

The earlier rehearsal artifact was `123557296 bytes`, SHA-256 `02c18c9c9a7efda026e101d165d9e999563f665f2c11d048468d4ee067c96cdc`, and explicitly recorded `workingTreeDirty: true`. It was overwritten by the clean final build and was never uploaded.

## 5. Security Findings

Blocking findings:

- None in the source changes, final package, or installed flow.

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
- The ordinary GitHub release-download path encountered three peer-side TCP/HTTP stream resets during the 124 MB read-back. The authenticated asset API over HTTP/1.1 completed successfully; the resulting full-size asset passed byte identity, checksum, DMG integrity, mount, signature, ASAR, and embedded-identity checks.

## 7. Publication Evidence

The operator authorized commit, push, tag, and publication. All gates completed:

1. Release source committed/pushed as `ee5a32e730dbf5f15b16b385560c066d4fa0d3f7`.
2. Local artifact evidence committed/pushed as `0410185074b6a6ee6f632f5ef4938987b87a1bce`.
3. Annotated tag `v0.1.0-internal.3` created on the embedded source commit and pushed.
4. Private prerelease published with only the frozen DMG and checksum sidecar.
5. Published release metadata, tag target, two-asset allowlist, server digests, downloaded bytes, DMG filesystem, mounted application signature, ASAR, and embedded identity read back successfully.

## 8. GitHub Readiness

WO-0010 is GitHub-complete. Private Internal Release 3 is published and verified at the URL above. The installed test copy remains at `/Applications/Chiron-ACODEmy.app`; its normal workspace data was not used or changed by isolated E2E. The old installed application bundle remains at the temporary rollback path documented above and may be removed later after the operator is satisfied with `.3`.
