import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { afterEach, describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const { createExternalService, normalizeExternalBundle, validateExternalUrl } = require('../electron/external.cjs')
const directories: string[] = []

afterEach(() => {
  vi.restoreAllMocks()
  for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true })
})

const site = {
  id: 'site-1', name: 'GitHub Docs', url: 'https://docs.github.com/', category: 'documentation',
  learningPathId: 'path-1', loginRequired: false, notes: 'Reference', lastOpenedAt: '',
  createdAt: '2026-08-02T12:00:00.000Z', updatedAt: '2026-08-02T12:00:00.000Z',
}
const session = {
  id: 'session-1', siteId: 'site-1', siteName: 'GitHub Docs', learningPathId: 'path-1',
  openedAt: '2026-08-02T12:00:00.000Z', status: 'captured', capturedAt: '2026-08-02T13:00:00.000Z',
  notes: 'Notes', summary: 'Summary', sourceLinks: ['https://docs.github.com/en/actions'],
  fileReferences: [{ name: 'evidence.pdf', path: '/private/evidence.pdf', size: 42 }],
  skillsPracticed: ['CI'], nextAction: 'Build a workflow', progressBefore: 10, progressAfter: 25,
  certificationId: '', captureArtifacts: ['summary'],
}
const bundle = { schema: 'chiron-external-work', version: 1, exportedAt: '2026-08-02T13:00:00.000Z', sites: [site], sessions: [session] }

describe('external browser and transfer boundary', () => {
  it('accepts only credential-free HTTPS URLs', () => {
    expect(validateExternalUrl('https://docs.github.com')).toBe('https://docs.github.com/')
    for (const value of ['http://example.com', 'file:///tmp/a', 'javascript:alert(1)', 'https://user:pass@example.com', 'not a url']) {
      expect(() => validateExternalUrl(value)).toThrow('invalid_url')
    }
  })

  it('opens only the validated URL through the injected OS shell', async () => {
    const openExternal = vi.fn(async () => undefined)
    const service = createExternalService({ shell: { openExternal }, dialog: {} })
    expect(await service.open('https://docs.github.com')).toEqual(expect.objectContaining({ ok: true }))
    expect(openExternal).toHaveBeenCalledWith('https://docs.github.com/', { activate: true })
    expect(await service.open('file:///tmp/private')).toEqual(expect.objectContaining({ ok: false, errorCode: 'invalid_url' }))
    expect(openExternal).toHaveBeenCalledTimes(1)
  })

  it('references regular files without reading their content', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-files-'))
    directories.push(directory)
    const evidence = path.join(directory, 'evidence.txt')
    fs.writeFileSync(evidence, 'private evidence')
    const readSpy = vi.spyOn(fs, 'readFileSync')
    const service = createExternalService({ shell: {}, dialog: { showOpenDialog: vi.fn(async () => ({ canceled: false, filePaths: [evidence, directory] })) } })
    const result = await service.chooseFiles()
    expect(result.files).toEqual([{ name: 'evidence.txt', path: evidence, size: 16 }])
    expect(readSpy).not.toHaveBeenCalled()
  })

  it('exports and imports strict records without absolute file paths or credential-shaped extras', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-transfer-'))
    directories.push(directory)
    const transferPath = path.join(directory, 'external.json')
    const dialog = {
      showSaveDialog: vi.fn(async () => ({ canceled: false, filePath: transferPath })),
      showOpenDialog: vi.fn(async () => ({ canceled: false, filePaths: [transferPath] })),
    }
    const service = createExternalService({ shell: {}, dialog })
    expect(await service.exportBundle(bundle)).toEqual(expect.objectContaining({ ok: true }))
    const exported = JSON.parse(fs.readFileSync(transferPath, 'utf8'))
    expect(exported.sessions[0].fileReferences[0].path).toBe('')
    exported.sites[0].password = 'must-drop'
    exported.sessions[0].cookie = 'must-drop'
    exported.sessions[0].fileReferences[0].path = '/injected/path'
    fs.writeFileSync(transferPath, JSON.stringify(exported))
    const imported = await service.importBundle()
    expect(imported.bundle.sessions[0].fileReferences[0].path).toBe('')
    expect(JSON.stringify(imported)).not.toContain('must-drop')
    expect(fs.statSync(transferPath).mode & 0o777).toBe(0o600)
  })

  it('drops invalid records and unknown fields during normalization', () => {
    const normalized = normalizeExternalBundle({ ...bundle, sites: [{ ...site, apiKey: 'secret' }, { ...site, id: 'bad', url: 'http://unsafe.test' }] })
    expect(normalized.sites).toHaveLength(1)
    expect(normalized.sites[0].apiKey).toBeUndefined()
  })
})
