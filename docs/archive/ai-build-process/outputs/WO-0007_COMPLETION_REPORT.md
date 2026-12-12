# WO-0007 Completion Report

**Work Order ID:** `WO-0007`

**Final Status:** `Complete`

**Date:** `2026-08-02`

## 1. Outcome Delivered

The verified WO-0006 Apple-silicon macOS installer is now available to authorized collaborators as a private GitHub prerelease. The annotated tag `v0.1.0-internal.1` peels to the exact verified source commit `72a71e745ce67d238ec2b226000770422ce62e07`. GitHub Release `364027576` is published, marked prerelease, not a draft, and not promoted as Latest.

Release URL:

- `https://github.com/87Supreme-cell/Chiron-ACODEmy/releases/tag/v0.1.0-internal.1`

Attached assets:

- `Chiron-ACODEmy-0.1.0-arm64.dmg` — 124,730,111 bytes — SHA-256 `f74c1b6ea28d6303dee176b719c77a101106fa1bb4f0a652ec65778f986a8749`
- `SHA256SUMS.txt` — 97 bytes — GitHub asset SHA-256 `da1a8c76cdc0e59d17d1687ec3216dd21d3c9f4d721ac6473e3d55477789cc18`

The release notes explain included capability, installation, checksum verification, the unsigned/unnotarized boundary, the macOS per-app override, a quarantine-removal fallback only after exact checksum verification, demo workspace use, provider/local-only behavior, diagnostics, and known limitations.

## 2. Files Changed Locally

- `docs/work-orders/WO-0007.md`
- `outputs/WO-0007_RELEASE_NOTES.md`
- `outputs/WO-0007_COMPLETION_REPORT.md`

No application source, package metadata, dependency, release manifest, installer guide, or binary was changed. The three WO-0007 evidence files are currently local and uncommitted. Pre-existing untracked `.Codex/` and `.claude/` verifier markers remain excluded.

## 3. Git and GitHub Changes

- Created annotated tag `v0.1.0-internal.1`.
- Annotated tag object SHA: `964bf44f2b35afe7cd9aa3f8287dc8e0eced8d51`.
- Tag peeled commit: `72a71e745ce67d238ec2b226000770422ce62e07`.
- Pushed only `refs/tags/v0.1.0-internal.1`.
- Created GitHub Release `364027576` first as a private draft prerelease.
- Uploaded only the approved DMG and checksum file.
- Inspected the draft metadata, notes, asset count, names, sizes, states, and GitHub-calculated digests.
- Published the release with `draft=false`, `prerelease=true`, and Latest disabled.

No branch commit or branch push was performed during WO-0007.

## 4. Material Commands Run

```text
git status -sb
git rev-parse HEAD
git log -5 --oneline --decorate
git ls-remote origin main 'refs/tags/*'
gh auth login -h github.com --web
gh api user --jq .login
gh api repos/87Supreme-cell/Chiron-ACODEmy ...
gh api repos/87Supreme-cell/Chiron-ACODEmy/releases/tags/v0.1.0-internal.1
shasum -a 256 release/Chiron-ACODEmy-0.1.0-arm64.dmg
npm run release:verify
hdiutil verify release/Chiron-ACODEmy-0.1.0-arm64.dmg
asar package inventory scan
credential/private-key scan against app.asar
git diff --check
git tag -a v0.1.0-internal.1 72a71e745ce67d238ec2b226000770422ce62e07 ...
git cat-file -p refs/tags/v0.1.0-internal.1
git rev-list -n 1 v0.1.0-internal.1
git push origin refs/tags/v0.1.0-internal.1
gh release create v0.1.0-internal.1 ... --verify-tag --draft --prerelease --latest=false
gh release view v0.1.0-internal.1 ...
gh release edit v0.1.0-internal.1 ...
gh release edit v0.1.0-internal.1 --draft=false --prerelease --latest=false
gh release download v0.1.0-internal.1 ...
shasum -a 256 -c SHA256SUMS.txt
cmp downloaded assets against frozen local assets
hdiutil verify downloaded DMG
git ls-remote origin refs/tags/v0.1.0-internal.1 'refs/tags/v0.1.0-internal.1^{}'
```

## 5. Verification Results

- Local and remote `main`: **passed**, exact commit `72a71e745ce67d238ec2b226000770422ce62e07`.
- GitHub repository visibility: **passed**, `private`.
- Publishing identity and permission: **passed**, authenticated as `87Supreme-cell` with administrator permission.
- Tag/release collision preflight: **passed**, neither existed before publication.
- Local SHA-256: **passed**, exact approved value.
- `npm run release:verify`: **passed**; DMG, manifest, package metadata, and guide agree.
- Local `hdiutil verify`: **passed**, disk image checksum valid.
- Packaged ASAR inventory: **passed**; no workspace/provider-secret/environment/test/screenshot/docs/output/verifier-marker path was present.
- Packaged credential scan: **passed**; no API-key, bearer credential, or private-key pattern was found.
- Annotated tag: **passed**; remote tag object exists and peels to the exact release commit.
- Draft inspection: **passed**; correct title/tag, prerelease enabled, two uploaded assets only, exact sizes, and matching GitHub asset digests.
- Published release metadata: **passed**; `draft=false`, `prerelease=true`, stable tag URL available.
- Downloaded checksum file: **passed**, `shasum -a 256 -c` reported the DMG `OK`.
- Downloaded DMG digest: **passed**, exact approved SHA-256.
- Downloaded-to-local byte comparison: **passed** for both assets.
- Downloaded DMG structure: **passed**, `hdiutil verify` reported valid.
- Final upload allowlist: **passed**; `.blockmap`, `latest-mac.yml`, `builder-debug.yml`, staged `.app`, logs, screenshots, `.Codex/`, and `.claude/` were not uploaded.

WO-0006 product tests, packaged-app E2E, UI review, dependency audit, and security verification remain applicable because WO-0007 did not rebuild or modify the application artifact.

## 6. Acceptance Criteria

- Annotated tag exists on correct commit: **passed**.
- GitHub Release exists in the private repository: **passed**.
- Release is marked prerelease/internal and is not Latest: **passed**.
- Verified DMG attached: **passed**.
- `SHA256SUMS.txt` attached: **passed**.
- SHA-256 documented and matches local, GitHub-reported, and downloaded artifact bytes: **passed**.
- Release notes provide clear install, unsigned warning, verification, safe exception ordering, demo, provider, diagnostics, and limitation guidance: **passed**.
- Stable release URL works through the authenticated private-repository API/download path: **passed**.
- No secret, private local data, provider credential, or unapproved artifact uploaded: **passed**.

## 7. Security Review

Blocking findings:

- None.

Verified controls:

- Repository privacy was checked through the authenticated GitHub API immediately before mutation.
- Release permission and publishing identity were checked without printing or handling a token.
- Artifact provenance is bound by an immutable annotated tag, exact source commit, release manifest, checksum file, GitHub asset digest, and post-publication download comparison.
- The executable remains clearly labelled unsigned and unnotarized. Release notes require exact SHA verification before any Gatekeeper exception or quarantine removal.
- The fallback `xattr` command targets only `/Applications/Chiron-ACODEmy.app`; release notes prohibit broad-directory use and place it after checksum verification.
- No provider secret, user workspace, local path, cookies, sessions, tokens, `.env`, private key, diagnostics sample, screenshot, or verifier marker was uploaded.
- No update metadata was uploaded, so the prerelease does not create an automatic-update feed.

Advisories:

- GitHub “internal” is a release label, not a separate audience control. Access is governed by the private repository's collaborator permissions.
- GitHub automatically offers source archives for tags. Testers should use the attached DMG, not generated source archives, for installation.
- The build remains unsigned/unnotarized, Apple-silicon only, and appropriate only for the approved internal testing audience.
- The local profile remains a convenience shell, not password authentication; local workspace protection depends on the signed-in macOS account.

## 8. Issues Encountered

- The existing GitHub CLI credential was stale. The operator completed GitHub's device authorization flow; authentication was then verified as `87Supreme-cell` through the GitHub API. No password or token was exposed to Codex.
- Sandboxed GitHub CLI calls initially produced a misleading authentication/network failure. The same authenticated API checks succeeded through the approved network boundary.
- The in-app browser control surface was unavailable, and Safari disallowed JavaScript automation. These paths made no GitHub mutation; the authenticated GitHub CLI completed the release safely.
- The 119 MiB upload required an extended command session but completed successfully.

## 9. Known Limitations

- The repository and Release are private; only authorized GitHub collaborators can access the URL and downloads.
- The build requires Apple silicon and macOS 12 or newer.
- It is unsigned and unnotarized and may require an explicit per-app macOS security exception.
- There is no App Store distribution, signing/notarization, automatic update, Windows build, universal binary, telemetry, cloud sync, or hosted crash reporting.

## 10. GitHub Readiness

Publication readiness:

- `Complete`. The tag, private prerelease, attached artifacts, checksum, stable URL, and downloaded-byte verification all passed.

Documentation readiness:

- `Ready for scoped commit and push after operator permission.`
- Proposed scope: `docs/work-orders/WO-0007.md`, `outputs/WO-0007_RELEASE_NOTES.md`, and `outputs/WO-0007_COMPLETION_REPORT.md` only.
- Exclude `.Codex/`, `.claude/`, release binaries, downloaded verification copies, and every unrelated file.

Operator permission:

- `Granted` in the active task on 2026-08-02 to commit the three scoped WO-0007 documentation/evidence files and push that documentation commit to `origin/main`.
- The published release tag remains fixed at `72a71e745ce67d238ec2b226000770422ce62e07`.
