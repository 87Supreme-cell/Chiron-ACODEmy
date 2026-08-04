import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const { createKnowledgeFileService, extractPdf, matchesSignature } = require('../electron/knowledge-files.cjs') as {
  createKnowledgeFileService: (options: { dialog: object; userDataPath: string }) => any
  extractPdf: (bytes: Buffer) => Promise<{ text: string; pageCount: number }>
  matchesSignature: (extension: string, bytes: Buffer) => boolean
}

const directories: string[] = []
const temporaryDirectory = () => { const value = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-knowledge-test-')); directories.push(value); return value }
afterEach(() => { for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true }) })

function minimalPdf(text: string) {
  const escaped = text.replace(/[()\\]/g, '\\$&')
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${index + 1} 0 obj\n${object}\nendobj\n` })
  const xref = Buffer.byteLength(pdf)
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n `).join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf)
}

describe('managed local knowledge files', () => {
  it('extracts UTF-8 text, stages it, finalizes a private copy, and deletes it', async () => {
    const root = temporaryDirectory()
    const source = path.join(root, 'course.md')
    fs.writeFileSync(source, '# Secure preload\nValidate sender and payload.', { mode: 0o600 })
    const service = createKnowledgeFileService({ dialog: {}, userDataPath: path.join(root, 'user-data') })
    const staged = await service.stagePath(source)
    expect(staged).toEqual(expect.objectContaining({ ok: true, candidate: expect.objectContaining({ sourceType: 'markdown', extractedText: expect.stringContaining('Validate sender') }) }))
    const finalized = service.finalize(staged.candidate.stagingToken)
    expect(finalized.ok).toBe(true)
    const managedPath = path.join(root, 'user-data', 'knowledge-files', finalized.managedId)
    expect(fs.readFileSync(managedPath, 'utf8')).toContain('Secure preload')
    expect(fs.statSync(managedPath).mode & 0o777).toBe(0o600)
    expect(service.remove(finalized.managedId).ok).toBe(true)
    expect(fs.existsSync(managedPath)).toBe(false)
  })

  it('extracts text from a bounded PDF using local PDF.js', async () => {
    const root = temporaryDirectory()
    const source = path.join(root, 'certificate.pdf')
    const pdfBytes = minimalPdf('Local certificate evidence for threat modeling.')
    fs.writeFileSync(source, pdfBytes)
    await expect(extractPdf(pdfBytes)).resolves.toEqual(expect.objectContaining({ pageCount: 1 }))
    const service = createKnowledgeFileService({ dialog: {}, userDataPath: path.join(root, 'user-data') })
    const result = await service.stagePath(source)
    expect(result.ok, JSON.stringify(result)).toBe(true)
    expect(result.candidate).toEqual(expect.objectContaining({ sourceType: 'pdf', pageCount: 1, status: 'processed', extractedText: expect.stringContaining('threat modeling') }))
  })

  it('rejects disguised files and symbolic links without creating managed copies', async () => {
    const root = temporaryDirectory()
    const fakePdf = path.join(root, 'fake.pdf')
    fs.writeFileSync(fakePdf, 'not a pdf')
    const source = path.join(root, 'source.txt')
    const link = path.join(root, 'linked.txt')
    fs.writeFileSync(source, 'local content')
    fs.symlinkSync(source, link)
    const service = createKnowledgeFileService({ dialog: {}, userDataPath: path.join(root, 'user-data') })
    expect(await service.stagePath(fakePdf)).toEqual(expect.objectContaining({ ok: false, errorCode: 'type_mismatch' }))
    expect(await service.stagePath(link)).toEqual(expect.objectContaining({ ok: false, errorCode: 'unsupported_file' }))
    expect(matchesSignature('.pdf', Buffer.from('%PDF-1.4'))).toBe(true)
    expect(fs.existsSync(path.join(root, 'user-data', 'knowledge-files'))).toBe(false)
  })
})
