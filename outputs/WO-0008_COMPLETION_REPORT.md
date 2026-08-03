# WO-0008 Completion Report

**Work Order ID:** `WO-0008`
**Final Status:** `Complete`
**Date:** `2026-08-03`

## 1. Outcome Delivered

The macOS launchability defect is fixed in the local working tree and in one frozen Apple-silicon DMG. Electron Builder now applies a complete recursive ad-hoc bundle signature with hardened runtime and the required Electron entitlements. The staged, mounted, and installed applications pass strict nested signature verification. The exact installed app completed the approved first-run, demo, diagnostic, clear, and reset workflow using isolated user data.

The final local artifact is:

- `release/Chiron-ACODEmy-0.1.0-arm64.dmg`
- Size: `123574029 bytes`
- SHA-256: `85aee3e6a151870d598db6b258b9bd0e008607e46ea2c62f70d8304bbe08f266`
- Bundle ID: `com.symbrook.chironacodemy`
- Architecture/minimum macOS: `arm64` / `12.0`
- Signature: complete ad-hoc bundle signature, no Apple Team ID
- Runtime: hardened, with `allow-jit`, `allow-unsigned-executable-memory`, and `disable-library-validation`
- Notarization: none

The verified source is commit `f8f97f09e5c4304823ccc7f061dc14f98eb31581`. Annotated tag `v0.1.0-internal.2` (tag object `8e3b80c8d11c497c1caba458dbdf6df230302fbd`) peels to that exact commit. Private GitHub prerelease `364263204` is published, is not a draft, remains marked prerelease, and is not Latest:

- `https://github.com/87Supreme-cell/Chiron-ACODEmy/releases/tag/v0.1.0-internal.2`

The existing `.1` tag and two assets remain byte-identical and unchanged. Its original release notes are preserved below a new supersession warning that links testers to `.2`.

## 2. Files and Systems Changed

- `package.json` — explicit ad-hoc signing, hardened runtime, strict signing verification, entitlements, and unsigned DMG configuration.
- `build/entitlements.mac.plist` — Electron runtime entitlements used for the main and inherited signatures.
- `scripts/release-manifest.mjs` — strict/deep signature, identity, runtime flag, entitlement, architecture, bundle metadata, checksum, manifest, and guide verification.
- `electron/main.cjs` and `electron/e2e-safe-storage.cjs` — isolated E2E secure-storage substitution; ordinary launches still use Electron `safeStorage`.
- `tests/e2e-safe-storage.test.ts` — substitute round-trip, plaintext exclusion, invalid-ciphertext, and per-process-key coverage.
- `README.md`, `PRODUCT.md`, `docs/INTERNAL_RELEASE_GUIDE.md`, and `docs/RELEASE_CHECKLIST.md` — corrected signing and installation claims.
- `docs/work-orders/WO-0008.md` — approved scope, evidence, acceptance criteria, and recovery plan.
- `outputs/WO-0008_RELEASE_MANIFEST.md`, `outputs/WO-0008_RELEASE_NOTES.md`, and this report — frozen artifact identity and handoff evidence.
- `/Applications/Chiron-ACODEmy.app` — replaced once with the verified DMG copy for the authorized installed-app test.

The prior broken installed bundle is recoverable at `/private/tmp/Chiron-ACODEmy.pre-wo8-20260803.app`. Normal Chiron user data was not used or changed.

## 3. Material Commands Executed

```text
npm test -- --run tests/e2e-safe-storage.test.ts tests/provider.test.ts
npm run verify
npm run test:e2e
npm audit --audit-level=moderate
npm run package:dmg
npm run release:manifest
npm run release:verify
shasum -a 256 release/Chiron-ACODEmy-0.1.0-arm64.dmg
hdiutil verify release/Chiron-ACODEmy-0.1.0-arm64.dmg
codesign --verify --deep --strict --verbose=4 <staged|mounted|installed app>
codesign -d --verbose=4 release/mac-arm64/Chiron-ACODEmy.app
codesign -d --entitlements :- release/mac-arm64/Chiron-ACODEmy.app
CHIRON_EXECUTABLE=<staged executable> npx playwright test
hdiutil attach -readonly -nobrowse -mountpoint <isolated mount> <final DMG>
ditto <mounted app> /Applications/Chiron-ACODEmy.app
xattr -dr com.apple.quarantine /Applications/Chiron-ACODEmy.app
CHIRON_EXECUTABLE=/Applications/Chiron-ACODEmy.app/Contents/MacOS/Chiron-ACODEmy npx playwright test tests/e2e/demo-workspace.spec.ts
ASAR inventory and extracted-content security scans
git diff --check
```

## 4. Tests and Results

- Focused provider/E2E storage tests: **9/9 passed**.
- Full unit suite: **44/44 passed** across 9 files.
- TypeScript and Vite production build: **passed**.
- Source Electron E2E: **3/3 passed**.
- Staged packaged-app E2E: **3/3 passed**.
- Installed packaged-app E2E: **1/1 passed** with host process-control permission.
- Post-publication installed packaged-app E2E: **1/1 passed** after downloaded-asset byte/signature verification.
- Dependency audit: **passed**, 0 vulnerabilities.
- Release manifest/checksum agreement: **passed**.
- DMG filesystem checksum: **passed**.
- Staged, mounted, and installed strict/deep code-signature checks: **passed**.
- Mounted/staged and installed/staged application ASAR byte comparisons: **passed**.
- Installed quarantine absence: **passed**.
- Installed architecture: **passed**, `arm64`.
- ASAR inventory: **3,630 entries checked**; no forbidden workspace, provider-secret, environment, test, screenshot, docs, output, `.Codex`, or `.claude` path found.
- Extracted ASAR scan: **3,607 files checked**; no private local path, API-key/token/private-key pattern, updater, telemetry, or hosted crash-reporting integration found.
- GitHub-downloaded checksum: **passed**; `shasum -a 256 -c SHA256SUMS.txt` reported the DMG `OK`.
- GitHub-downloaded byte identity: **passed** for both the DMG and `SHA256SUMS.txt` against the frozen local assets.
- GitHub-downloaded DMG/signature: **passed**; `hdiutil verify` and strict/deep mounted-app verification succeeded.
- Published asset allowlist: **passed**; exactly the DMG and checksum file are attached.
- Published DMG GitHub digest: **passed**, `sha256:85aee3e6a151870d598db6b258b9bd0e008607e46ea2c62f70d8304bbe08f266`.
- Published checksum-file GitHub digest: **passed**, `sha256:f30944b36a904041d69b738d8d567ba31d7fed26ec00267dce1e5372009e52d9`.
- Final whitespace check: **passed**.

## 5. Acceptance Criteria Results

- Root cause attributed to the incomplete linker-generated `.1` signature: **passed**.
- Complete recursive ad-hoc signing with expected nested-code validation: **passed**.
- Hardened runtime and required Electron entitlements: **passed**.
- Bound `Info.plist`, sealed resources, ad-hoc identity, and no Team ID: **passed**.
- Final local DMG, checksum, guide, and WO-0008 manifest agree: **passed**.
- Staged, mounted, and `/Applications` signature/install/launch checks: **passed**.
- Fresh isolated first-run/demo/diagnostic/reset installed workflow: **passed**.
- Product, packaged-app, dependency, inventory, credential/private-data, updater/network, and diff gates: **passed**.
- Git commit/push and annotated `v0.1.0-internal.2` tag: **passed**; remote `main` and peeled tag both identify `f8f97f09e5c4304823ccc7f061dc14f98eb31581`.
- Private `.2` prerelease: **passed**; release `364263204` is published, prerelease enabled, draft disabled, with two approved assets only.
- `.1` supersession-note update: **passed**; tag, peeled commit, asset IDs, sizes, and digests remained unchanged.
- Downloaded-asset verification: **passed**; checksum, byte identity, DMG structure, mounted signature, installed byte identity, quarantine absence, and installed launch all succeeded.

## 6. Stability and UI Findings

- The E2E-only storage adapter prevents ordinary automated launches from querying macOS Keychain while preserving encrypted in-process round trips and corrupt-ciphertext behavior. It is selected only when E2E mode also supplies an isolated user-data directory.
- Production, development, and ordinary packaged launches continue to use Electron `safeStorage`; no production credential-storage fallback was added.
- The full source and staged packaged suites both passed in one controlled run. The prior session's one full packaged startup timeout did not recur.
- The installed demo workflow rendered the existing interface and completed onboarding, responsive demo use, diagnostics, demo clearing, and full reset. No UI implementation changed in WO-0008.

## 7. Security Review

Blocking findings:

- None in the local artifact or working tree.

Verified controls:

- Ad-hoc signing is described only as bundle integrity; no publisher identity, notarization, or public Gatekeeper trust is claimed.
- Release verification fails closed on missing/invalid deep signatures, linker-only signatures, unexpected identity/runtime flags, missing entitlements, wrong bundle metadata/architecture, and stale artifact documentation.
- The final app has sealed resources, bound bundle metadata, hardened runtime, no Apple Team ID, and the expected Electron entitlements.
- Quarantine removal targeted only `/Applications/Chiron-ACODEmy.app` after checksum and mounted-image verification; the attribute was confirmed absent before the successful launch test.
- All runtime workflow tests used fresh isolated user-data directories. The normal local workspace and macOS Keychain were not touched.
- No secret, provider credential, signing identity, private key, user workspace, private source path, updater, telemetry, or verifier artifact was found in the application ASAR.

Advisories:

- `disable-library-validation` is required for this ad-hoc hardened-runtime Electron build and is an explicit internal-build tradeoff.
- macOS `spctl` returned an internal Code Signing subsystem error for this ad-hoc application. This is not treated as a trust pass; strict `codesign` and the real installed launch are the applicable integrity/runtime evidence.
- The E2E adapter key exists only for one test app process, so ciphertext written by that process intentionally cannot be decrypted after a process restart. E2E does not use it as persistent credential storage.

## 8. Problems Encountered

- The previous `.app` had only an incomplete linker-generated signature (`Info.plist=not bound`, `Sealed Resources=none`), causing strict bundle verification to fail. Explicit Electron Builder ad-hoc signing corrected it.
- The first installed Playwright attempt ran inside the workspace sandbox and aborted while Playwright reported `EPERM` controlling the `/Applications` process. The identical command passed with host process-control permission in 4.3 seconds; the staged binary and all signature/byte checks also passed, isolating the first result to the sandbox boundary.
- A raw text scan of Electron framework binaries produced noisy vendor-library substring matches. The release-relevant scan was therefore repeated against the extracted application ASAR, where it passed cleanly.

## 9. Known Limitations

- The build is Apple-silicon only, requires macOS 12 or newer, and is for private internal testing.
- It is ad-hoc signed but not Developer ID signed or notarized; macOS may still require the documented narrow per-app exception.
- There is no App Store distribution, automatic update, Windows build, universal binary, telemetry, cloud sync, or hosted crash reporting.
- Private-repository access controls, ad-hoc signing limitations, and the absence of notarization still require the documented trusted-channel/checksum workflow for every tester.

## 10. Deviations from Work Order

- Publication proceeded only after the operator explicitly approved committing, pushing, tagging, publishing `.2`, updating `.1` notes, and downloading the new assets for verification.
- The E2E secure-storage substitute was added before final packaging to prevent test automation from invoking Keychain. This does not alter ordinary secure-storage behavior.
- The existing `v0.1.0-internal.1` tag and assets were not changed; only a supersession banner was prepended to its preserved release notes.

## 11. Rollback Information

Before publication, revert only the scoped WO-0008 source/docs changes and do not distribute the frozen DMG. The former installed bundle is preserved at `/private/tmp/Chiron-ACODEmy.pre-wo8-20260803.app`; restoring it would reintroduce the known signature defect and is useful only for comparison. Normal user data is separate from the application bundle and was not changed.

After this `.2` publication, do not retarget its tag or replace its assets silently. Mark it superseded and issue `.3` from a new verified build if recovery is required.

## 12. Running Project Score Update

Completion:

- `Complete. Implementation, local artifact verification, installed-app verification, private publication, supersession notice, and downloaded-asset verification all passed.`

Pace recommendation:

- `Maintain` — the release is complete and verified; retain the same immutable-artifact and explicit security-boundary discipline for future internal builds.

## 13. GitHub Readiness

Ready for GitHub:

- `Published and verified.`

Completed GitHub action:

- Committed and pushed the scoped WO-0008 implementation at `f8f97f09e5c4304823ccc7f061dc14f98eb31581`.
- Created and pushed annotated tag `v0.1.0-internal.2` on that exact commit.
- Published private prerelease `364263204` with only the frozen DMG and `SHA256SUMS.txt`.
- Added the `.1` supersession warning without modifying its tag or assets.
- Downloaded and verified both `.2` assets from GitHub.

Explicit exclusions:

- `.Codex/`, `.claude/`, `release/` build intermediates/metadata, screenshots, test results, the prior installed-app backup, and any unrelated file.

Operator permission:

- `Granted in the active task on 2026-08-03 before every Git and GitHub mutation category was performed.`
