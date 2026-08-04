const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const MAX_KNOWLEDGE_FILE_BYTES = 12 * 1024 * 1024
const MAX_EXTRACTED_TEXT = 120_000
const MAX_PDF_PAGES = 80
const STAGING_MAX_AGE_MS = 24 * 60 * 60 * 1000
const SUPPORTED_EXTENSIONS = new Map([
  ['.pdf', { sourceType: 'pdf', mimeType: 'application/pdf' }],
  ['.txt', { sourceType: 'text', mimeType: 'text/plain' }],
  ['.md', { sourceType: 'markdown', mimeType: 'text/markdown' }],
  ['.markdown', { sourceType: 'markdown', mimeType: 'text/markdown' }],
  ['.png', { sourceType: 'certificate-image', mimeType: 'image/png' }],
  ['.jpg', { sourceType: 'certificate-image', mimeType: 'image/jpeg' }],
  ['.jpeg', { sourceType: 'certificate-image', mimeType: 'image/jpeg' }],
  ['.webp', { sourceType: 'certificate-image', mimeType: 'image/webp' }],
])

const safeError = (errorCode, message) => ({ ok: false, errorCode, message })
const truncate = (value, limit = MAX_EXTRACTED_TEXT) => value.length > limit ? `${value.slice(0, limit - 1).trimEnd()}…` : value
const safeBaseName = (value) => path.basename(value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 240) || 'Imported file'
const tokenPattern = /^[0-9a-f-]{36}\.(pdf|txt|md|markdown|png|jpg|jpeg|webp)$/

function matchesSignature(extension, bytes) {
  if (extension === '.pdf') return bytes.subarray(0, 5).toString('ascii') === '%PDF-'
  if (extension === '.png') return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  if (extension === '.jpg' || extension === '.jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (extension === '.webp') return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  return true
}

function decodeUtf8(bytes) {
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n?/g, '\n').replace(/\u0000/g, '')
}

async function defaultPdfLoader() {
  if (typeof globalThis.DOMMatrix === 'undefined') {
    globalThis.DOMMatrix = class DOMMatrix {
      constructor(values) {
        const source = Array.isArray(values) || ArrayBuffer.isView(values) ? values : [1, 0, 0, 1, 0, 0]
        ;[this.a, this.b, this.c, this.d, this.e, this.f] = source.length >= 6 ? source : [1, 0, 0, 1, 0, 0]
        this.is2D = true
      }
      static fromMatrix(value) { return new globalThis.DOMMatrix([value.a, value.b, value.c, value.d, value.e, value.f]) }
      multiply(other) {
        return new globalThis.DOMMatrix([
          this.a * other.a + this.c * other.b, this.b * other.a + this.d * other.b,
          this.a * other.c + this.c * other.d, this.b * other.c + this.d * other.d,
          this.a * other.e + this.c * other.f + this.e, this.b * other.e + this.d * other.f + this.f,
        ])
      }
      multiplySelf(other) { Object.assign(this, this.multiply(other)); return this }
      preMultiplySelf(other) { Object.assign(this, globalThis.DOMMatrix.fromMatrix(other).multiply(this)); return this }
      translate(x = 0, y = 0) { return this.multiply(new globalThis.DOMMatrix([1, 0, 0, 1, x, y])) }
      translateSelf(x = 0, y = 0) { Object.assign(this, this.translate(x, y)); return this }
      scale(x = 1, y = x) { return this.multiply(new globalThis.DOMMatrix([x, 0, 0, y, 0, 0])) }
      scaleSelf(x = 1, y = x) { Object.assign(this, this.scale(x, y)); return this }
      inverse() {
        const determinant = this.a * this.d - this.b * this.c
        if (!determinant) return new globalThis.DOMMatrix([Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN])
        return new globalThis.DOMMatrix([this.d / determinant, -this.b / determinant, -this.c / determinant, this.a / determinant, (this.c * this.f - this.d * this.e) / determinant, (this.b * this.e - this.a * this.f) / determinant])
      }
      inverseSelf() { Object.assign(this, this.inverse()); return this }
    }
  }
  if (typeof globalThis.Path2D === 'undefined') globalThis.Path2D = class Path2D {}
  if (typeof globalThis.ImageData === 'undefined') globalThis.ImageData = class ImageData {}
  return import('pdfjs-dist/legacy/build/pdf.mjs')
}

async function extractPdf(bytes, pdfLoader = defaultPdfLoader) {
  const { getDocument } = await pdfLoader()
  const task = getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: true, disableFontFace: true })
  const document = await task.promise
  try {
    if (document.numPages > MAX_PDF_PAGES) throw Object.assign(new Error('page_limit'), { code: 'page_limit' })
    const pages = []
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()
      const text = content.items.map((item) => typeof item.str === 'string' ? item.str : '').filter(Boolean).join(' ')
      pages.push(text)
      if (pages.join('\n\n').length >= MAX_EXTRACTED_TEXT) break
    }
    return { text: truncate(pages.join('\n\n').replace(/\s+\n/g, '\n').trim()), pageCount: document.numPages }
  } finally {
    await task.destroy()
  }
}

function createKnowledgeFileService({ dialog, userDataPath, pdfLoader = defaultPdfLoader }) {
  const stagingDirectory = path.join(userDataPath, 'knowledge-staging')
  const managedDirectory = path.join(userDataPath, 'knowledge-files')
  const ensurePrivateDirectory = (directory) => fs.mkdirSync(directory, { recursive: true, mode: 0o700 })

  function clearStaleStaging() {
    try {
      for (const entry of fs.readdirSync(stagingDirectory, { withFileTypes: true })) {
        if (!entry.isFile() || !tokenPattern.test(entry.name)) continue
        const candidate = path.join(stagingDirectory, entry.name)
        if (Date.now() - fs.statSync(candidate).mtimeMs > STAGING_MAX_AGE_MS) fs.unlinkSync(candidate)
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }

  async function stagePath(selectedPath) {
    let selectedSourceType = ''
    try {
      const extension = path.extname(selectedPath).toLowerCase()
      const supported = SUPPORTED_EXTENSIONS.get(extension)
      selectedSourceType = supported?.sourceType || ''
      if (!supported) return safeError('unsupported_file', 'Choose a PDF, TXT, Markdown, PNG, JPEG, or WebP file.')
      const metadata = fs.lstatSync(selectedPath)
      if (!metadata.isFile() || metadata.isSymbolicLink()) return safeError('unsupported_file', 'Choose a regular local file, not a folder or symbolic link.')
      if (!metadata.size || metadata.size > MAX_KNOWLEDGE_FILE_BYTES) return safeError('file_too_large', 'Choose a non-empty file no larger than 12 MB.')
      const bytes = fs.readFileSync(selectedPath)
      if (!matchesSignature(extension, bytes)) return safeError('type_mismatch', 'The file contents do not match the selected file type.')

      let extractedText = ''
      let pageCount = 0
      let status = 'needs-review'
      if (supported.sourceType === 'text' || supported.sourceType === 'markdown') {
        extractedText = truncate(decodeUtf8(bytes))
        status = extractedText.trim() ? 'processed' : 'unsupported'
      } else if (supported.sourceType === 'pdf') {
        const extracted = await extractPdf(bytes, pdfLoader)
        extractedText = extracted.text
        pageCount = extracted.pageCount
        status = extractedText ? 'processed' : 'needs-review'
      }

      ensurePrivateDirectory(stagingDirectory)
      clearStaleStaging()
      const stagingToken = `${crypto.randomUUID()}${extension}`
      fs.writeFileSync(path.join(stagingDirectory, stagingToken), bytes, { mode: 0o600, flag: 'wx' })
      return {
        ok: true,
        candidate: {
          stagingToken,
          name: safeBaseName(selectedPath),
          extension: extension.slice(1),
          sizeBytes: metadata.size,
          mimeType: supported.mimeType,
          sourceType: supported.sourceType,
          extractedText,
          pageCount,
          status,
        },
        message: 'The local file was extracted and staged for review. Nothing has entered the knowledge base yet.',
      }
    } catch (error) {
      if (error instanceof TypeError && (selectedSourceType === 'text' || selectedSourceType === 'markdown')) return safeError('invalid_encoding', 'Text and Markdown files must use UTF-8 encoding.')
      if (error?.code === 'page_limit') return safeError('page_limit', `Choose a PDF with no more than ${MAX_PDF_PAGES} pages.`)
      if (error?.name === 'PasswordException') return safeError('password_protected', 'Password-protected PDFs are not supported. Export an unlocked copy first.')
      return safeError('file_read_failed', 'The selected file could not be safely processed. Nothing was imported.')
    }
  }

  return {
    async chooseFile() {
      const result = await dialog.showOpenDialog({
        title: 'Add local knowledge',
        buttonLabel: 'Extract for review',
        filters: [
          { name: 'Knowledge and evidence', extensions: ['pdf', 'txt', 'md', 'markdown', 'png', 'jpg', 'jpeg', 'webp'] },
          { name: 'Documents', extensions: ['pdf', 'txt', 'md', 'markdown'] },
          { name: 'Certificate images', extensions: ['png', 'jpg', 'jpeg', 'webp'] },
        ],
        properties: ['openFile', 'dontAddToRecent'],
      })
      if (result.canceled || !result.filePaths[0]) return { ok: true, message: 'Knowledge import canceled.' }
      return stagePath(result.filePaths[0])
    },
    stagePath,
    finalize(stagingToken) {
      try {
        if (typeof stagingToken !== 'string' || !tokenPattern.test(stagingToken)) return safeError('invalid_stage', 'The staged file reference is invalid. Choose the file again.')
        const stagedPath = path.join(stagingDirectory, stagingToken)
        const metadata = fs.lstatSync(stagedPath)
        if (!metadata.isFile() || metadata.isSymbolicLink()) return safeError('invalid_stage', 'The staged file is no longer available. Choose it again.')
        ensurePrivateDirectory(managedDirectory)
        const extension = path.extname(stagingToken).toLowerCase()
        const managedId = `${crypto.randomUUID()}${extension}`
        fs.renameSync(stagedPath, path.join(managedDirectory, managedId))
        fs.chmodSync(path.join(managedDirectory, managedId), 0o600)
        return { ok: true, managedId, message: 'The reviewed file is now stored in Chiron’s private knowledge directory.' }
      } catch {
        return safeError('finalize_failed', 'The reviewed file could not be moved into managed storage.')
      }
    },
    discard(stagingToken) {
      try {
        if (typeof stagingToken === 'string' && tokenPattern.test(stagingToken)) fs.rmSync(path.join(stagingDirectory, stagingToken), { force: true })
        return { ok: true }
      } catch { return safeError('discard_failed', 'The staged file could not be removed.') }
    },
    remove(managedId) {
      try {
        if (typeof managedId !== 'string' || !tokenPattern.test(managedId)) return safeError('invalid_file_reference', 'The managed file reference is invalid.')
        fs.rmSync(path.join(managedDirectory, managedId), { force: true })
        return { ok: true, message: 'The managed file was deleted.' }
      } catch { return safeError('delete_failed', 'The managed file could not be deleted. The knowledge record was kept.') }
    },
    reset() {
      try {
        fs.rmSync(stagingDirectory, { recursive: true, force: true })
        fs.rmSync(managedDirectory, { recursive: true, force: true })
        return { ok: true }
      } catch { return safeError('knowledge_reset_failed', 'Managed knowledge files could not be reset.') }
    },
  }
}

module.exports = {
  MAX_EXTRACTED_TEXT,
  MAX_KNOWLEDGE_FILE_BYTES,
  MAX_PDF_PAGES,
  SUPPORTED_EXTENSIONS,
  createKnowledgeFileService,
  extractPdf,
  matchesSignature,
}
