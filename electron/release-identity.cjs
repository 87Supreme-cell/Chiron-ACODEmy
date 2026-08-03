const fs = require('node:fs')
const path = require('node:path')

const RELEASE_TAG_PATTERN = /^v\d+\.\d+\.\d+-internal\.\d+$/
const COMMIT_PATTERN = /^[0-9a-f]{40}$/

function readReleaseIdentity({ isPackaged, resourcesPath, version, architecture }) {
  const fallback = {
    releaseTag: isPackaged ? 'unidentified-package' : 'development',
    commit: isPackaged ? 'unknown' : 'uncommitted',
    workingTreeDirty: !isPackaged,
  }

  if (!isPackaged) return fallback

  try {
    const raw = JSON.parse(fs.readFileSync(path.join(resourcesPath, 'build-info.json'), 'utf8'))
    if (
      raw?.schemaVersion !== 1 ||
      raw?.version !== version ||
      raw?.architecture !== architecture ||
      !RELEASE_TAG_PATTERN.test(raw?.releaseTag) ||
      !COMMIT_PATTERN.test(raw?.commit) ||
      typeof raw?.workingTreeDirty !== 'boolean'
    ) return fallback

    return {
      releaseTag: raw.releaseTag,
      commit: raw.commit,
      workingTreeDirty: raw.workingTreeDirty,
    }
  } catch {
    return fallback
  }
}

function buildId({ releaseTag, commit, workingTreeDirty, architecture }) {
  const shortCommit = COMMIT_PATTERN.test(commit) ? commit.slice(0, 12) : commit
  return `${releaseTag} · ${shortCommit}${workingTreeDirty ? ' · modified' : ''} · ${architecture}`
}

module.exports = { buildId, readReleaseIdentity }
