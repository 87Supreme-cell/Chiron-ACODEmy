import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { buildId, readReleaseIdentity } = require('../electron/release-identity.cjs')

describe('packaged release identity', () => {
  it('accepts a matching generated identity and exposes a compact visible build ID', () => {
    const resourcesPath = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-release-identity-'))
    fs.writeFileSync(path.join(resourcesPath, 'build-info.json'), JSON.stringify({
      schemaVersion: 1,
      releaseTag: 'v0.1.0-internal.3',
      commit: '40d98bb4150892d66f6cbb0c76b37645795b5308',
      version: '0.1.0',
      architecture: 'arm64',
      workingTreeDirty: false,
    }))
    const identity = readReleaseIdentity({ isPackaged: true, resourcesPath, version: '0.1.0', architecture: 'arm64' })
    expect(identity).toEqual({ releaseTag: 'v0.1.0-internal.3', commit: '40d98bb4150892d66f6cbb0c76b37645795b5308', workingTreeDirty: false })
    expect(buildId({ ...identity, architecture: 'arm64' })).toBe('v0.1.0-internal.3 · 40d98bb41508 · arm64')
  })

  it('fails closed for missing or mismatched packaged metadata', () => {
    const resourcesPath = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-release-identity-'))
    fs.writeFileSync(path.join(resourcesPath, 'build-info.json'), JSON.stringify({ releaseTag: 'malformed', commit: 'not-a-commit' }))
    expect(readReleaseIdentity({ isPackaged: true, resourcesPath, version: '0.1.0', architecture: 'arm64' })).toEqual({
      releaseTag: 'unidentified-package', commit: 'unknown', workingTreeDirty: false,
    })
  })

  it('marks source launches as development builds', () => {
    expect(readReleaseIdentity({ isPackaged: false, resourcesPath: '/unused', version: '0.1.0', architecture: 'arm64' })).toEqual({
      releaseTag: 'development', commit: 'uncommitted', workingTreeDirty: true,
    })
  })
})
