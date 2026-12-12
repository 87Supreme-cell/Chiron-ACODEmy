import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = packageJson.version
const architecture = packageJson.chironRelease?.architecture
const releaseTag = packageJson.chironRelease?.tag
const artifactName = `Chiron-ACODEmy-${version}-${architecture}.dmg`
const artifactPath = path.join(root, 'release', artifactName)
const appPath = path.join(root, 'release', `mac-${architecture}`, 'Chiron-ACODEmy.app')
const manifestPath = path.join(root, 'docs', 'archive', 'ai-build-process', 'outputs', 'WO-0010_RELEASE_MANIFEST.md')
const checksumPath = path.join(root, 'release', 'SHA256SUMS.txt')
const guidePath = path.join(root, 'docs', 'INTERNAL_RELEASE_GUIDE.md')

function fail(message) {
  process.stderr.write(`Release verification failed: ${message}\n`)
  process.exit(1)
}

function plistValue(key) {
  return execFileSync('/usr/libexec/PlistBuddy', ['-c', `Print :${key}`, path.join(appPath, 'Contents', 'Info.plist')], { encoding: 'utf8' }).trim()
}

function sha256(file) {
  const hash = crypto.createHash('sha256')
  hash.update(fs.readFileSync(file))
  return hash.digest('hex')
}

function codeSign(args, description) {
  const result = spawnSync('codesign', args, { encoding: 'utf8' })
  const output = `${result.stdout || ''}${result.stderr || ''}`
  if (result.status !== 0) fail(`${description}: ${output.trim() || `codesign exited ${result.status}`}`)
  return output
}

function signatureFacts() {
  codeSign(['--verify', '--deep', '--strict', '--verbose=4', appPath], 'app bundle signature is invalid')
  const details = codeSign(['-d', '--verbose=4', appPath], 'could not inspect app bundle signature')
  const entitlementsOutput = codeSign(['-d', '--xml', '--entitlements', '-', appPath], 'could not inspect app bundle entitlements')
  const plistStart = entitlementsOutput.indexOf('<?xml') >= 0 ? entitlementsOutput.indexOf('<?xml') : entitlementsOutput.indexOf('<plist')
  if (plistStart < 0) fail('app signature did not return an entitlements plist')
  const plist = entitlementsOutput.slice(plistStart)
  const converted = spawnSync('plutil', ['-convert', 'json', '-o', '-', '--', '-'], { encoding: 'utf8', input: plist })
  if (converted.status !== 0) fail(`could not parse app entitlements: ${(converted.stderr || '').trim()}`)
  const entitlements = JSON.parse(converted.stdout)
  for (const expected of ['Identifier=com.symbrook.chironacodemy', 'Signature=adhoc', 'TeamIdentifier=not set', 'Info.plist entries=', 'Sealed Resources version=']) {
    if (!details.includes(expected)) fail(`app signature does not include ${expected}`)
  }
  const flags = details.match(/flags=0x[0-9a-f]+\(([^)]+)\)/i)?.[1]?.split(',').map(value => value.trim()) || []
  if (!flags.includes('adhoc') || !flags.includes('runtime') || flags.includes('linker-signed')) fail(`unexpected app signature flags: ${flags.join(', ') || 'missing'}`)
  for (const expected of ['com.apple.security.cs.allow-jit', 'com.apple.security.cs.allow-unsigned-executable-memory', 'com.apple.security.cs.disable-library-validation']) {
    if (entitlements[expected] !== true) fail(`app entitlement ${expected} is not enabled`)
  }
  if (details.includes('Info.plist=not bound') || details.includes('Sealed Resources=none')) fail('app bundle has an incomplete linker-only signature')
  return {
    signing: 'Ad-hoc bundle signature (no Apple Team ID)',
    hardenedRuntime: 'Enabled',
    entitlements: 'allow-jit, allow-unsigned-executable-memory, disable-library-validation',
    notarization: 'None — direct internal testing only',
  }
}

function facts() {
  if (!/^v\d+\.\d+\.\d+-internal\.\d+$/.test(releaseTag || '')) fail('release tag is missing or malformed')
  if (architecture !== 'arm64') fail('release architecture must be arm64')
  if (packageJson.build?.mac?.artifactName !== 'Chiron-ACODEmy-${version}-${arch}.${ext}') fail('package artifact naming does not match the release contract')
  if (packageJson.build?.mac?.identity !== '-') fail('internal macOS builds must request an ad-hoc signature')
  if (packageJson.build?.mac?.hardenedRuntime !== true) fail('internal macOS builds must keep hardened runtime enabled')
  if (packageJson.build?.mac?.strictVerify !== true) fail('internal macOS builds must require strict signature verification')
  if (packageJson.build?.mac?.gatekeeperAssess !== false) fail('internal ad-hoc builds must not claim Gatekeeper assessment')
  if (packageJson.build?.mac?.notarize !== false) fail('internal macOS builds must not imply notarization')
  if (packageJson.build?.forceCodeSigning !== true) fail('release builds must fail when code signing is skipped')
  if (packageJson.build?.dmg?.sign !== false) fail('internal DMG signing must remain disabled without a Developer ID certificate')
  if (!fs.existsSync(artifactPath)) fail(`missing ${path.relative(root, artifactPath)}`)
  if (!fs.existsSync(appPath)) fail(`missing ${path.relative(root, appPath)}`)
  const packagedIdentityPath = path.join(appPath, 'Contents', 'Resources', 'build-info.json')
  if (!fs.existsSync(packagedIdentityPath)) fail('packaged app is missing build-info.json')
  const packagedIdentity = JSON.parse(fs.readFileSync(packagedIdentityPath, 'utf8'))
  if (packagedIdentity.releaseTag !== releaseTag || packagedIdentity.version !== version || packagedIdentity.architecture !== architecture) fail('packaged release identity does not match package.json')
  if (!/^[0-9a-f]{40}$/.test(packagedIdentity.commit || '')) fail('packaged release identity does not contain a full Git commit')
  if (packagedIdentity.workingTreeDirty !== false) fail('packaged release identity marks the source worktree as modified')
  const bundleVersion = plistValue('CFBundleShortVersionString')
  const bundleBuild = plistValue('CFBundleVersion')
  const bundleId = plistValue('CFBundleIdentifier')
  const minimumMacOS = plistValue('LSMinimumSystemVersion')
  const executable = path.join(appPath, 'Contents', 'MacOS', 'Chiron-ACODEmy')
  const bundleArchitectures = execFileSync('lipo', ['-archs', executable], { encoding: 'utf8' }).trim().split(/\s+/)
  if (bundleVersion !== version || bundleBuild !== version) fail(`bundle version ${bundleVersion}/${bundleBuild} does not match package ${version}`)
  if (!bundleArchitectures.includes(architecture)) fail(`bundle architecture ${bundleArchitectures.join(', ')} does not include ${architecture}`)
  const signature = signatureFacts()
  return {
    version,
    releaseTag,
    sourceCommit: packagedIdentity.commit,
    buildId: `${releaseTag} · ${packagedIdentity.commit.slice(0, 12)} · ${architecture}`,
    architecture,
    artifactName,
    bytes: fs.statSync(artifactPath).size,
    sha: sha256(artifactPath),
    bundleVersion,
    bundleBuild,
    bundleId,
    minimumMacOS,
    ...signature,
  }
}

function render(value) {
  return `# WO-0010 Internal Release Manifest

This manifest identifies the WO-0009-capable, ad-hoc-signed Internal Release 3 artifact. If the DMG is rebuilt, regenerate this file before handoff.

- Release version: \`${value.version}\`
- Release tag: \`${value.releaseTag}\`
- Source commit: \`${value.sourceCommit}\`
- Visible build ID: \`${value.buildId}\`
- Target: \`macOS Apple silicon (${value.architecture})\`
- Artifact: \`release/${value.artifactName}\`
- Size: \`${value.bytes} bytes\`
- SHA-256: \`${value.sha}\`
- App bundle version/build: \`${value.bundleVersion} / ${value.bundleBuild}\`
- Bundle ID: \`${value.bundleId}\`
- Minimum macOS: \`${value.minimumMacOS}\`
- Signing: \`${value.signing}\`
- Hardened runtime: \`${value.hardenedRuntime}\`
- Electron runtime entitlements: \`${value.entitlements}\`
- Notarization: \`${value.notarization}\`

Verify from the repository root:

\`\`\`bash
shasum -a 256 release/${value.artifactName}
npm run release:verify
\`\`\`
`
}

const mode = process.argv[2] || 'verify'
const value = facts()

if (mode === 'generate') {
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
  fs.writeFileSync(manifestPath, render(value), { mode: 0o644 })
  fs.writeFileSync(checksumPath, `${value.sha}  ${value.artifactName}\n`, { mode: 0o644 })
  if (!fs.existsSync(guidePath)) fail(`missing ${path.relative(root, guidePath)}`)
  const guide = fs.readFileSync(guidePath, 'utf8').replace(/- Expected SHA-256: `[^`]+`/, `- Expected SHA-256: \`${value.sha}\``)
  fs.writeFileSync(guidePath, guide, { mode: 0o644 })
  process.stdout.write(`Generated ${path.relative(root, manifestPath)}, release/SHA256SUMS.txt, and the tester-guide checksum for ${value.sha}\n`)
} else if (mode === 'verify') {
  if (!fs.existsSync(manifestPath)) fail(`missing ${path.relative(root, manifestPath)}`)
  const manifest = fs.readFileSync(manifestPath, 'utf8')
  for (const expected of [value.version, value.releaseTag, value.sourceCommit, value.buildId, value.architecture, value.artifactName, String(value.bytes), value.sha, `${value.bundleVersion} / ${value.bundleBuild}`, value.bundleId, value.minimumMacOS, value.signing, value.hardenedRuntime, value.entitlements, value.notarization]) {
    if (!manifest.includes(expected)) fail(`manifest does not match ${expected}`)
  }
  if (!fs.existsSync(guidePath) || !fs.readFileSync(guidePath, 'utf8').includes(`Expected SHA-256: \`${value.sha}\``)) fail('tester guide checksum does not match the artifact')
  const expectedChecksum = `${value.sha}  ${value.artifactName}\n`
  if (!fs.existsSync(checksumPath) || fs.readFileSync(checksumPath, 'utf8') !== expectedChecksum) fail('release/SHA256SUMS.txt does not match the artifact')
  process.stdout.write(`Release manifest matches ${artifactName} (${value.sha}).\n`)
} else {
  fail(`unknown mode ${mode}`)
}
