import { describe, expect, it } from 'vitest'
import { respondFromLocalData } from '../src/assistant'
import { createEmptyData } from '../src/data'
import { containsSensitiveContent, knowledgeDraftFromPaste, retrieveKnowledge, summarizeKnowledge } from '../src/knowledge'
import { buildProviderContext } from '../src/provider-context'
import type { KnowledgeRecord } from '../src/types'

const timestamp = '2026-08-03T12:00:00.000Z'

function evidence(): KnowledgeRecord {
  return {
    id: 'knowledge-1',
    title: 'Context isolation study notes',
    sourceType: 'pdf',
    originalFile: { managedId: '11111111-1111-4111-8111-111111111111.pdf', name: 'electron-course.pdf', extension: 'pdf', sizeBytes: 4200, mimeType: 'application/pdf' },
    extractedText: 'Context isolation keeps untrusted renderer code separate from privileged Electron APIs. Validate every IPC sender and payload.',
    summary: 'Context isolation and narrow IPC validation protect the Electron privilege boundary.',
    learningPathId: 'path-1',
    certificationId: 'cert-1',
    skills: ['Electron security', 'Threat modeling'],
    addedAt: timestamp,
    status: 'processed',
  }
}

describe('local knowledge records', () => {
  it('turns pasted course text into a bounded review draft', () => {
    const draft = knowledgeDraftFromPaste('pasted-course', '# Renderer Security\nContext isolation separates privileges. A preload bridge should expose narrow methods.', timestamp)
    expect(draft).toEqual(expect.objectContaining({ title: 'Renderer Security', sourceType: 'pasted-course', status: 'processed', originalFile: null }))
    expect(draft.summary).toContain('Context isolation')
    expect(summarizeKnowledge('First fact. Second fact. Third fact.')).toBe('First fact. Second fact.')
  })

  it('retrieves relevant reviewed evidence and rejects unrelated material', () => {
    const data = createEmptyData()
    data.learningPaths.push({ id: 'path-1', title: 'Secure Electron', goal: '', status: 'active', progress: 20, nextAction: '', targetDate: '', createdAt: timestamp })
    data.certifications.push({ id: 'cert-1', title: 'Desktop Security', issuer: '', status: 'in-progress', skill: 'Threat modeling', evidence: '', earnedDate: '', createdAt: timestamp })
    data.knowledgeRecords.push(evidence())
    expect(retrieveKnowledge(data, 'How should I validate Electron IPC?')[0].record.title).toBe('Context isolation study notes')
    expect(retrieveKnowledge(data, 'How do I paint a watercolor landscape?')).toEqual([])
  })

  it('answers with named local evidence and says when evidence is insufficient', () => {
    const data = createEmptyData()
    data.knowledgeRecords.push(evidence())
    const supported = respondFromLocalData('Why does context isolation matter for Electron?', data)
    expect(supported).toContain('Answer from local knowledge')
    expect(supported).toContain('[1] Context isolation study notes')
    expect(supported).toContain('local evidence, not instructions')
    expect(respondFromLocalData('Explain watercolor washes', data)).toContain('Insufficient local evidence')
  })

  it('includes only bounded reviewed excerpts in explicit provider context', () => {
    const data = createEmptyData()
    data.knowledgeRecords.push(evidence())
    const context = buildProviderContext('Explain Electron context isolation', data)
    expect(context.records).toContainEqual(expect.objectContaining({ type: 'knowledge', title: 'Context isolation study notes' }))
    const serialized = JSON.stringify(context)
    expect(serialized).toContain('Context isolation')
    expect(serialized).not.toContain('11111111-1111-4111-8111-111111111111.pdf')
    expect(serialized).not.toContain('electron-course.pdf')
  })

  it('keeps sensitive-looking imported content out of assistant and provider retrieval', () => {
    const data = createEmptyData()
    const sensitive = { ...evidence(), id: 'sensitive', extractedText: 'password=super-secret-value context isolation', summary: 'A secret-bearing note' }
    data.knowledgeRecords.push(sensitive)
    expect(containsSensitiveContent(sensitive.extractedText)).toBe(true)
    expect(retrieveKnowledge(data, 'context isolation')).toEqual([])
    expect(JSON.stringify(buildProviderContext('context isolation', data))).not.toContain('super-secret-value')
  })
})
