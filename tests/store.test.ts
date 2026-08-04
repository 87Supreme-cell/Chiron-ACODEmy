import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { afterEach, describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { createDefaultData, createJsonStore, normalizeData } = require('../electron/store.cjs')

const directories: string[] = []
afterEach(() => {
  for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true })
})

describe('local JSON store', () => {
  it('returns a valid empty workspace when no file exists', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-store-'))
    directories.push(directory)
    const value = createJsonStore(path.join(directory, 'workspace.json')).load()
    expect(value).toEqual(expect.objectContaining({
      version: 4,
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
    }))
  })

  it('persists and reloads a profile and records with private permissions', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-store-'))
    directories.push(directory)
    const file = path.join(directory, 'workspace.json')
    const store = createJsonStore(file)
    const data = createDefaultData()
    data.profile = { id: 'p1', name: 'Sam', focus: 'Security', createdAt: new Date().toISOString() }
    data.learningPaths.push({ id: 'l1', title: 'Threat modeling', progress: 20 })
    store.save(data)
    expect(store.load().profile.name).toBe('Sam')
    expect(store.load().learningPaths[0].title).toBe('Threat modeling')
    expect(fs.statSync(file).mode & 0o777).toBe(0o600)
  })

  it('resets persisted data to pristine first-run defaults', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-store-'))
    directories.push(directory)
    const store = createJsonStore(path.join(directory, 'workspace.json'))
    const data = createDefaultData()
    data.profile = { id: 'p1', name: 'Sam', focus: 'Security', createdAt: new Date().toISOString() }
    data.workspaceMode = 'demo'
    data.onboardingCompleted = true
    store.save(data)
    const reset = store.reset()
    expect(reset).toEqual(expect.objectContaining({ version: 4, profile: null, workspaceMode: 'personal', onboardingCompleted: false, knowledgeRecords: [] }))
    expect(store.load().profile).toBeNull()
  })

  it('normalizes unknown data and strips unsupported object values', () => {
    const normalized = normalizeData({
      profile: { id: 'p1', name: 'Student', focus: 'Learning', createdAt: 'today', admin: true },
      learningPaths: [{ id: 'l1', title: 'Path', injected: { command: 'run' } }],
      sources: 'not-an-array',
      settings: { providerMode: 'live', localOnly: false, providerBaseUrl: 'https://provider.example/v1', providerModel: 'model-1', providerContextConsentVersion: 1, showAssistant: false },
      providerKey: 'must-not-persist',
    })
    expect(normalized.learningPaths[0].injected).toBeUndefined()
    expect(normalized.sources).toEqual([])
    expect(normalized.settings).toEqual({ providerMode: 'live', localOnly: false, providerBaseUrl: 'https://provider.example/v1', providerModel: 'model-1', providerContextConsentVersion: 1, showAssistant: false })
    expect(JSON.stringify(normalized)).not.toContain('must-not-persist')
  })

  it('migrates a version-2 profile to completed personal onboarding', () => {
    const normalized = normalizeData({ version: 2, profile: { id: 'p1', name: 'Legacy Student', focus: 'Security', createdAt: 'today' } })
    expect(normalized.version).toBe(4)
    expect(normalized.workspaceMode).toBe('personal')
    expect(normalized.onboardingCompleted).toBe(true)
    expect(normalized.walkthroughDismissed).toBe(false)
  })

  it('normalizes schema-v4 knowledge records without retaining source paths or unknown fields', () => {
    const normalized = normalizeData({
      version: 4,
      knowledgeRecords: [{
        id: 'k1', title: 'Local PDF', sourceType: 'pdf', extractedText: 'Reviewed text', summary: 'Summary', learningPathId: 'p1', certificationId: '', skills: ['Security'], addedAt: '2026-08-03', status: 'processed', sourcePath: '/private/original.pdf',
        originalFile: { managedId: '11111111-1111-4111-8111-111111111111.pdf', name: 'course.pdf', extension: 'pdf', sizeBytes: 3000, mimeType: 'application/pdf', absolutePath: '/private/managed.pdf' },
      }],
    })
    expect(normalized.knowledgeRecords[0]).toEqual(expect.objectContaining({ id: 'k1', title: 'Local PDF', originalFile: expect.objectContaining({ name: 'course.pdf' }) }))
    expect(JSON.stringify(normalized)).not.toContain('/private/')
  })

  it('persists strict external records while excluding credential-shaped fields', () => {
    const normalized = normalizeData({
      externalSites: [{ id: 's1', name: 'Docs', url: 'https://example.com', category: 'documentation', password: 'drop-me' }],
      externalSessions: [{ id: 'x1', siteId: 's1', siteName: 'Docs', status: 'captured', fileReferences: [{ name: 'proof.pdf', path: '/private/proof.pdf', size: 4 }], cookie: 'drop-me' }],
    })
    expect(normalized.externalSites[0].url).toBe('https://example.com/')
    expect(normalized.externalSessions[0].fileReferences[0].path).toBe('/private/proof.pdf')
    expect(JSON.stringify(normalized)).not.toContain('drop-me')
  })

  it('recovers from malformed JSON without trusting it', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-store-'))
    directories.push(directory)
    const file = path.join(directory, 'workspace.json')
    fs.writeFileSync(file, '{broken')
    const value = createJsonStore(file).load()
    expect(value.learningPaths).toEqual([])
    expect(fs.readdirSync(directory).some((name) => name.startsWith('workspace.json.corrupt-'))).toBe(true)
  })
})
