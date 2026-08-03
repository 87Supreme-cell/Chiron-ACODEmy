import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = packageJson.version
const architecture = 'arm64'
const artifactName = `Chiron-ACODEmy-${version}-${architecture}.dmg`
const artifactPath = path.join(root, 'release', artifactName)
const appPath = path.join(root, 'release', `mac-${architecture}`, 'Chiron-ACODEmy.app')
const manifestPath = path.join(root, 'outputs', 'WO-0006_RELEASE_MANIFEST.md')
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

function facts() {
  if (packageJson.build?.mac?.artifactName !== 'Chiron-ACODEmy-${version}-${arch}.${ext}') fail('package artifact naming does not match the release contract')
  if (!fs.existsSync(artifactPath)) fail(`missing ${path.relative(root, artifactPath)}`)
  if (!fs.existsSync(appPath)) fail(`missing ${path.relative(root, appPath)}`)
  const bundleVersion = plistValue('CFBundleShortVersionString')
  const bundleBuild = plistValue('CFBundleVersion')
  const bundleId = plistValue('CFBundleIdentifier')
  const minimumMacOS = plistValue('LSMinimumSystemVersion')
  const executable = path.join(appPath, 'Contents', 'MacOS', 'Chiron-ACODEmy')
  const bundleArchitectures = execFileSync('lipo', ['-archs', executable], { encoding: 'utf8' }).trim().split(/\s+/)
  if (bundleVersion !== version || bundleBuild !== version) fail(`bundle version ${bundleVersion}/${bundleBuild} does not match package ${version}`)
  if (!bundleArchitectures.includes(architecture)) fail(`bundle architecture ${bundleArchitectures.join(', ')} does not include ${architecture}`)
  return {
    version,
    buildId: `${version}-internal-${architecture}`,
    architecture,
    artifactName,
    bytes: fs.statSync(artifactPath).size,
    sha: sha256(artifactPath),
    bundleVersion,
    bundleBuild,
    bundleId,
    minimumMacOS,
  }
}

function render(value) {
  return `# WO-0006 Internal Release Manifest

This manifest identifies the one promoted direct internal test artifact. If the DMG is rebuilt, regenerate this file before handoff.

- Release version: \`${value.version}\`
- Visible build ID: \`${value.buildId}\`
- Target: \`macOS Apple silicon (${value.architecture})\`
- Artifact: \`release/${value.artifactName}\`
- Size: \`${value.bytes} bytes\`
- SHA-256: \`${value.sha}\`
- App bundle version/build: \`${value.bundleVersion} / ${value.bundleBuild}\`
- Bundle ID: \`${value.bundleId}\`
- Minimum macOS: \`${value.minimumMacOS}\`
- Signing/notarization: \`None — direct internal testing only\`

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
  for (const expected of [value.version, value.buildId, value.architecture, value.artifactName, String(value.bytes), value.sha, `${value.bundleVersion} / ${value.bundleBuild}`, value.bundleId, value.minimumMacOS]) {
    if (!manifest.includes(expected)) fail(`manifest does not match ${expected}`)
  }
  if (!fs.existsSync(guidePath) || !fs.readFileSync(guidePath, 'utf8').includes(`Expected SHA-256: \`${value.sha}\``)) fail('tester guide checksum does not match the artifact')
  const expectedChecksum = `${value.sha}  ${value.artifactName}\n`
  if (!fs.existsSync(checksumPath) || fs.readFileSync(checksumPath, 'utf8') !== expectedChecksum) fail('release/SHA256SUMS.txt does not match the artifact')
  process.stdout.write(`Release manifest matches ${artifactName} (${value.sha}).\n`)
} else {
  fail(`unknown mode ${mode}`)
}
