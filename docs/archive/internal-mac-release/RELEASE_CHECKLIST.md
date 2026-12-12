# Internal Release Checklist

Use this checklist for a future approved release work order. It does not authorize publishing, signing, tagging, or pushing.

## Scope and identity

- [ ] Active work order identifies version, platform, architecture, distribution audience, and excluded channels.
- [ ] `package.json`, release tag, full source commit, artifact name, visible Settings build identity, `.app` Info.plist version/build, and release docs agree.
- [ ] Signing, hardened runtime, entitlements, notarization, updater, telemetry, and provider behavior are stated accurately.
- [ ] Release notes do not claim an unverified platform, provider call, credential store, or distribution channel.

## Source gate

- [ ] Install from the locked dependency graph without an unapproved dependency upgrade.
- [ ] `npm run verify` passes.
- [ ] `npm run test:e2e` passes with isolated user data.
- [ ] `npm audit --audit-level=moderate` passes or every finding has an approved disposition.
- [ ] Final credential, private-data, network, updater, and Electron-boundary scans pass.
- [ ] UI inspection covers the release identity, diagnostics, first run, demo, provider-offline state, and destructive confirmations at supported laptop sizes.
- [ ] Real-workspace intake covers guided paste, review/edit, duplicate and secret rejection, merge/replace/keep, persistence, and compact layout.
- [ ] `git diff --check` and scoped final diff review pass.

## Final artifact gate

- [ ] Package once after the source gate. Do not rebuild after manifest promotion.
- [ ] `hdiutil verify` passes.
- [ ] Packaged `Contents/Resources/build-info.json` identifies the exact clean source commit and intended tag; final verification rejects dirty or missing identity.
- [ ] Mount the DMG and confirm Chiron-ACODEmy plus the Applications link are present.
- [ ] Confirm bundle ID, version/build, minimum macOS, and executable architecture.
- [ ] Run the packaged application test suite with isolated user data.
- [ ] Exercise first run, demo load/persistence/clear/reset, local assistant, external capture, and provider-offline behavior.
- [ ] Exercise real-workspace replacement and merge in the packaged app; confirm new records drive Today and Assistant without a network request.
- [ ] In the installed app, confirm WO-0009 intake is visible and Settings shows the exact tag and source commit.
- [ ] `codesign --verify --deep --strict --verbose=4` passes for staged, DMG-copied, installed, and downloaded application copies.
- [ ] Confirm the internal app is fully ad-hoc signed with sealed resources, bound bundle metadata, hardened runtime, expected Electron entitlements, no Apple Team ID, and no notarization claim.
- [ ] Inspect packaged contents for `.env`, credentials, provider secret files, real workspace data, screenshots, test data, and unexpected update capability.
- [ ] Generate the manifest and `SHA256SUMS.txt`, then run `npm run release:verify`.
- [ ] Independently recompute SHA-256 and compare it with the manifest.

## Handoff gate

- [ ] Tester guide names the exact artifact and checksum.
- [ ] Install, Gatekeeper exception, launch, provider-skip, demo, reset, issue-reporting, uninstall, and local-data-retention instructions are current.
- [ ] Keychain guidance states that a prompt is expected only when secure provider storage is used and that denying it preserves local-only use.
- [ ] Handoff provides the DMG and checksum through the trusted internal channel.
- [ ] Tester verifies checksum before installation or any quarantine/Gatekeeper exception.
- [ ] Quarantine removal targets only the installed app after copy, and a separate check confirms the attribute is absent before launch.
- [ ] No release upload, Git tag, GitHub push, signing, or distribution occurs without its explicit operator gate.

## Completion evidence

- [ ] Completion report lists files changed, exact commands, results, issues, security findings, limitations, and GitHub readiness.
- [ ] The report identifies the final artifact byte size and SHA-256.
- [ ] Any unperformed clean-machine or quarantine test is labelled incomplete, not inferred from a staged `.app` run.
- [ ] Operator permission is requested before push or publication.
