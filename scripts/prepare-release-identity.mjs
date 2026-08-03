import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const releaseTag = packageJson.chironRelease?.tag
const architecture = packageJson.chironRelease?.architecture
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
const trackedChanges = execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], { cwd: root, encoding: 'utf8' }).trim()
const workingTreeDirty = Boolean(trackedChanges)

if (!/^v\d+\.\d+\.\d+-internal\.\d+$/.test(releaseTag || '')) throw new Error('package.json chironRelease.tag is not a valid internal release tag.')
if (architecture !== 'arm64') throw new Error('WO-0010 release identity must target arm64.')
if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Could not resolve a full Git commit for the release identity.')
if (workingTreeDirty && process.env.CHIRON_ALLOW_DIRTY_RELEASE !== '1') {
  throw new Error('Tracked working-tree changes are present. Commit the approved release source before producing the final DMG.')
}

const identity = {
  schemaVersion: 1,
  releaseTag,
  commit,
  version: packageJson.version,
  architecture,
  workingTreeDirty,
}
const outputPath = path.join(root, 'build', 'build-info.json')
fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, `${JSON.stringify(identity, null, 2)}\n`, { mode: 0o644 })
process.stdout.write(`Prepared ${path.relative(root, outputPath)} for ${releaseTag} at ${commit}${workingTreeDirty ? ' (modified worktree; verification only)' : ''}.\n`)
