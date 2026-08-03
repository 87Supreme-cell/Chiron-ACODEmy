const fs = require('node:fs')
const path = require('node:path')

const MAX_URL_LENGTH = 2048
const MAX_IMPORT_BYTES = 2 * 1024 * 1024
const SITE_CATEGORIES = new Set(['course', 'ai', 'code', 'video', 'documentation', 'community', 'other'])

function safeError(errorCode, message) {
  return { ok: false, errorCode, message }
}

function cleanText(value, max) {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}

function cleanMultiline(value, max) {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, max)
    : ''
}

function clampProgress(value) {
  return Math.min(100, Math.max(0, Number.isFinite(value) ? Math.round(value) : 0))
}

function validateExternalUrl(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > MAX_URL_LENGTH) throw new Error('invalid_url')
  let parsed
  try { parsed = new URL(value.trim()) } catch { throw new Error('invalid_url') }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) throw new Error('invalid_url')
  return parsed.toString()
}

function cleanSite(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null
  let url
  try { url = validateExternalUrl(candidate.url) } catch { return null }
  const id = cleanText(candidate.id, 100)
  const name = cleanText(candidate.name, 160)
  if (!id || !name) return null
  return {
    id,
    name,
    url,
    category: SITE_CATEGORIES.has(candidate.category) ? candidate.category : 'other',
    learningPathId: cleanText(candidate.learningPathId, 100),
    loginRequired: candidate.loginRequired === true,
    notes: cleanMultiline(candidate.notes, 2_000),
    lastOpenedAt: cleanText(candidate.lastOpenedAt, 80),
    createdAt: cleanText(candidate.createdAt, 80),
    updatedAt: cleanText(candidate.updatedAt, 80),
  }
}

function cleanFileReference(candidate, redactPath) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null
  const name = cleanText(candidate.name, 240)
  if (!name) return null
  return {
    name,
    path: redactPath ? '' : cleanText(candidate.path, 2048),
    size: Math.max(0, Math.min(Number.isFinite(candidate.size) ? Math.round(candidate.size) : 0, 10_000_000_000)),
  }
}

function cleanStringArray(value, maxItems, maxLength) {
  return Array.isArray(value) ? [...new Set(value.map((item) => cleanText(item, maxLength)).filter(Boolean))].slice(0, maxItems) : []
}

function cleanSession(candidate, redactPaths) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null
  const id = cleanText(candidate.id, 100)
  const siteName = cleanText(candidate.siteName, 160)
  if (!id || !siteName) return null
  const sourceLinks = []
  for (const link of Array.isArray(candidate.sourceLinks) ? candidate.sourceLinks : []) {
    try { sourceLinks.push(validateExternalUrl(link)) } catch { /* invalid imported link is discarded */ }
    if (sourceLinks.length === 10) break
  }
  return {
    id,
    siteId: cleanText(candidate.siteId, 100),
    siteName,
    learningPathId: cleanText(candidate.learningPathId, 100),
    openedAt: cleanText(candidate.openedAt, 80),
    status: candidate.status === 'captured' ? 'captured' : 'uncaptured',
    capturedAt: cleanText(candidate.capturedAt, 80),
    notes: cleanMultiline(candidate.notes, 10_000),
    summary: cleanMultiline(candidate.summary, 10_000),
    sourceLinks: [...new Set(sourceLinks)],
    fileReferences: (Array.isArray(candidate.fileReferences) ? candidate.fileReferences : []).slice(0, 8).map((file) => cleanFileReference(file, redactPaths)).filter(Boolean),
    skillsPracticed: cleanStringArray(candidate.skillsPracticed, 12, 80),
    nextAction: cleanText(candidate.nextAction, 240),
    progressBefore: clampProgress(candidate.progressBefore),
    progressAfter: clampProgress(candidate.progressAfter),
    certificationId: cleanText(candidate.certificationId, 100),
    captureArtifacts: cleanStringArray(candidate.captureArtifacts, 12, 120),
  }
}

function normalizeExternalBundle(candidate, { redactPaths = false } = {}) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || candidate.schema !== 'chiron-external-work' || candidate.version !== 1) throw new Error('invalid_bundle')
  return {
    schema: 'chiron-external-work',
    version: 1,
    exportedAt: cleanText(candidate.exportedAt, 80) || new Date().toISOString(),
    sites: (Array.isArray(candidate.sites) ? candidate.sites : []).slice(0, 500).map(cleanSite).filter(Boolean),
    sessions: (Array.isArray(candidate.sessions) ? candidate.sessions : []).slice(0, 2000).map((session) => cleanSession(session, redactPaths)).filter(Boolean),
  }
}

function createExternalService({ shell, dialog }) {
  return {
    async open(url) {
      let validated
      try { validated = validateExternalUrl(url) } catch { return safeError('invalid_url', 'Enter a valid HTTPS learning-site URL before opening it.') }
      try {
        await shell.openExternal(validated, { activate: true })
        return { ok: true, openedAt: new Date().toISOString(), message: 'Opened in your default browser.' }
      } catch {
        return safeError('open_failed', 'The site could not be opened in your default browser.')
      }
    },

    async chooseFiles() {
      try {
        const result = await dialog.showOpenDialog({
          title: 'Reference local evidence files',
          buttonLabel: 'Reference files',
          properties: ['openFile', 'multiSelections', 'dontAddToRecent'],
        })
        if (result.canceled) return { ok: true, files: [] }
        const files = []
        for (const selectedPath of result.filePaths.slice(0, 8)) {
          try {
            const metadata = fs.lstatSync(selectedPath)
            if (!metadata.isFile()) continue
            files.push({ name: path.basename(selectedPath).slice(0, 240), path: selectedPath.slice(0, 2048), size: metadata.size })
          } catch { /* unavailable references are skipped */ }
        }
        return { ok: true, files }
      } catch {
        return safeError('file_picker_failed', 'Local file references could not be selected.')
      }
    },

    async exportBundle(candidate) {
      let bundle
      try { bundle = normalizeExternalBundle(candidate, { redactPaths: true }) } catch { return safeError('invalid_bundle', 'External-work records could not be prepared for export.') }
      const serialized = JSON.stringify(bundle, null, 2)
      if (Buffer.byteLength(serialized, 'utf8') > MAX_IMPORT_BYTES) return safeError('bundle_too_large', 'External-work records exceed the 2 MB export limit.')
      try {
        const result = await dialog.showSaveDialog({
          title: 'Export external-work records',
          buttonLabel: 'Export records',
          defaultPath: 'chiron-external-work.json',
          filters: [{ name: 'JSON', extensions: ['json'] }],
          properties: ['createDirectory', 'showOverwriteConfirmation', 'dontAddToRecent'],
        })
        if (result.canceled || !result.filePath) return { ok: true, message: 'Export canceled.' }
        fs.writeFileSync(result.filePath, serialized, { encoding: 'utf8', mode: 0o600 })
        return { ok: true, message: 'External-work records exported without absolute file paths.' }
      } catch {
        return safeError('export_failed', 'External-work records could not be exported.')
      }
    },

    async importBundle() {
      try {
        const result = await dialog.showOpenDialog({
          title: 'Import external-work records',
          buttonLabel: 'Import records',
          filters: [{ name: 'JSON', extensions: ['json'] }],
          properties: ['openFile', 'dontAddToRecent'],
        })
        if (result.canceled || !result.filePaths[0]) return { ok: true, message: 'Import canceled.' }
        const selectedPath = result.filePaths[0]
        const metadata = fs.lstatSync(selectedPath)
        if (!metadata.isFile() || metadata.size > MAX_IMPORT_BYTES) return safeError('bundle_too_large', 'Choose a JSON export smaller than 2 MB.')
        const candidate = JSON.parse(fs.readFileSync(selectedPath, 'utf8'))
        return { ok: true, bundle: normalizeExternalBundle(candidate, { redactPaths: true }), message: 'External-work records imported.' }
      } catch (error) {
        const errorCode = error.message === 'invalid_bundle' ? 'invalid_bundle' : 'import_failed'
        return safeError(errorCode, errorCode === 'invalid_bundle' ? 'This is not a valid Chiron external-work export.' : 'External-work records could not be imported.')
      }
    },
  }
}

module.exports = {
  MAX_IMPORT_BYTES,
  createExternalService,
  normalizeExternalBundle,
  validateExternalUrl,
}
