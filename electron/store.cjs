const fs = require('node:fs')
const path = require('node:path')
const { normalizeExternalBundle } = require('./external.cjs')

const DATA_VERSION = 4
const MAX_DATA_BYTES = 24 * 1024 * 1024
const COLLECTIONS = ['learningPaths', 'sources', 'notes', 'certifications', 'assistantMessages']

function createDefaultData() {
  return {
    version: DATA_VERSION,
    workspaceMode: 'personal',
    onboardingCompleted: false,
    walkthroughDismissed: false,
    profile: null,
    learningPaths: [],
    sources: [],
    notes: [],
    knowledgeRecords: [],
    certifications: [],
    externalSites: [],
    externalSessions: [],
    assistantMessages: [],
    settings: {
      providerMode: 'local',
      localOnly: true,
      providerBaseUrl: 'https://api.openai.com/v1',
      providerModel: 'gpt-4o-mini',
      providerContextConsentVersion: 0,
      showAssistant: true,
    },
    updatedAt: new Date().toISOString(),
  }
}

function cleanText(value, max = 10000) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function cleanRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  const cleaned = {}
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'string') cleaned[key] = cleanText(value)
    else if (typeof value === 'number' && Number.isFinite(value)) cleaned[key] = value
    else if (typeof value === 'boolean') cleaned[key] = value
    else if (Array.isArray(value)) cleaned[key] = value.slice(0, 100).map((item) => cleanText(item, 200))
  }
  return typeof cleaned.id === 'string' ? cleaned : null
}

function cleanKnowledgeRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null
  const id = cleanText(record.id, 100)
  const allowedTypes = new Set(['pdf', 'text', 'markdown', 'pasted-note', 'pasted-course', 'pasted-website', 'certificate-image'])
  const allowedStatuses = new Set(['processed', 'needs-review', 'unsupported'])
  if (!id || !allowedTypes.has(record.sourceType)) return null
  const file = record.originalFile && typeof record.originalFile === 'object' && !Array.isArray(record.originalFile)
    ? {
        managedId: cleanText(record.originalFile.managedId, 100),
        name: cleanText(record.originalFile.name, 240),
        extension: cleanText(record.originalFile.extension, 16),
        sizeBytes: Number.isFinite(record.originalFile.sizeBytes) ? Math.max(0, Math.min(record.originalFile.sizeBytes, 12 * 1024 * 1024)) : 0,
        mimeType: cleanText(record.originalFile.mimeType, 100),
      }
    : null
  return {
    id,
    title: cleanText(record.title, 160),
    sourceType: record.sourceType,
    originalFile: file?.managedId && file.name ? file : null,
    extractedText: cleanText(record.extractedText, 120_000),
    summary: cleanText(record.summary, 2_000),
    learningPathId: cleanText(record.learningPathId, 100),
    certificationId: cleanText(record.certificationId, 100),
    skills: Array.isArray(record.skills) ? record.skills.slice(0, 30).map((item) => cleanText(item, 100)).filter(Boolean) : [],
    addedAt: cleanText(record.addedAt, 80),
    status: allowedStatuses.has(record.status) ? record.status : 'needs-review',
  }
}

function normalizeData(candidate) {
  const defaults = createDefaultData()
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return defaults

  const normalized = { ...defaults }
  if (candidate.profile && typeof candidate.profile === 'object' && !Array.isArray(candidate.profile)) {
    normalized.profile = {
      id: cleanText(candidate.profile.id, 100),
      name: cleanText(candidate.profile.name, 80),
      focus: cleanText(candidate.profile.focus, 160),
      createdAt: cleanText(candidate.profile.createdAt, 80),
    }
    if (!normalized.profile.id || !normalized.profile.name) normalized.profile = null
  }
  normalized.workspaceMode = candidate.workspaceMode === 'demo' ? 'demo' : 'personal'
  const hasLegacyProfile = Boolean(normalized.profile)
  normalized.onboardingCompleted = typeof candidate.onboardingCompleted === 'boolean' ? candidate.onboardingCompleted : hasLegacyProfile
  normalized.walkthroughDismissed = candidate.walkthroughDismissed === true

  for (const key of COLLECTIONS) {
    normalized[key] = Array.isArray(candidate[key])
      ? candidate[key].slice(0, 1000).map(cleanRecord).filter(Boolean)
      : []
  }
  normalized.knowledgeRecords = Array.isArray(candidate.knowledgeRecords)
    ? candidate.knowledgeRecords.slice(0, 250).map(cleanKnowledgeRecord).filter(Boolean)
    : []

  const external = normalizeExternalBundle({
    schema: 'chiron-external-work',
    version: 1,
    exportedAt: candidate.updatedAt,
    sites: candidate.externalSites,
    sessions: candidate.externalSessions,
  })
  normalized.externalSites = external.sites
  normalized.externalSessions = external.sessions

  normalized.settings = {
    providerMode: candidate.settings?.providerMode === 'live' ? 'live' : 'local',
    localOnly: candidate.settings?.localOnly !== false,
    providerBaseUrl: cleanText(candidate.settings?.providerBaseUrl, 500) || 'https://api.openai.com/v1',
    providerModel: cleanText(candidate.settings?.providerModel, 120) || 'gpt-4o-mini',
    providerContextConsentVersion: candidate.settings?.providerContextConsentVersion === 2 ? 2 : candidate.settings?.providerContextConsentVersion === 1 ? 1 : 0,
    showAssistant: candidate.settings?.showAssistant !== false,
  }
  normalized.updatedAt = new Date().toISOString()
  return normalized
}

function createJsonStore(filePath) {
  return {
    load() {
      try {
        return normalizeData(JSON.parse(fs.readFileSync(filePath, 'utf8')))
      } catch (error) {
        if (error.code !== 'ENOENT') {
          const backup = `${filePath}.corrupt-${Date.now()}`
          try { fs.copyFileSync(filePath, backup) } catch { /* best effort recovery */ }
        }
        return createDefaultData()
      }
    },
    save(candidate) {
      const normalized = normalizeData(candidate)
      const serialized = JSON.stringify(normalized, null, 2)
      if (Buffer.byteLength(serialized, 'utf8') > MAX_DATA_BYTES) {
        throw new Error('Local workspace exceeds the 24 MB safety limit. Remove large extracted records before saving more.')
      }
      fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 })
      const temporaryPath = `${filePath}.tmp`
      fs.writeFileSync(temporaryPath, serialized, { encoding: 'utf8', mode: 0o600 })
      fs.renameSync(temporaryPath, filePath)
      return normalized
    },
    reset() {
      return this.save(createDefaultData())
    },
  }
}

module.exports = { createDefaultData, createJsonStore, normalizeData, MAX_DATA_BYTES }
