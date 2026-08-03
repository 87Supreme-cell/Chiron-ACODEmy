import { describe, expect, it } from 'vitest'
import { respondFromLocalData } from '../src/assistant'
import { createEmptyData } from '../src/data'
import { clearDemoWorkspace, createDemoWorkspace } from '../src/demo-workspace'
import { emptyGuidedIntake, materializeWorkspaceIntake, parseWorkspaceIntake, validateReviewedIntake } from '../src/workspace-intake'
import type { AppData } from '../src/types'

const ids = () => { let index = 0; return () => `intake-${++index}` }
const profile = { id: 'profile-real', name: 'Alex Operator', focus: 'Cloud security', createdAt: '2026-08-03T12:00:00.000Z' }

function currentWorkspace(): AppData {
  const data = createEmptyData()
  data.onboardingCompleted = true
  data.profile = profile
  data.learningPaths.push({ id: 'existing-path', title: 'Existing course', goal: 'Keep it', status: 'active', progress: 20, nextAction: 'Continue existing course', targetDate: '', createdAt: profile.createdAt })
  data.sources.push({ id: 'existing-source', title: 'MDN', sourceType: 'website', location: 'https://developer.mozilla.org/', trust: 'verified', summary: 'Web reference', createdAt: profile.createdAt })
  data.certifications.push({ id: 'existing-cert', title: 'Security+', issuer: 'CompTIA', status: 'earned', skill: 'Security analysis', evidence: 'Credential', earnedDate: '2026-01-01', createdAt: profile.createdAt })
  return data
}

describe('workspace intake parsing', () => {
  it('turns every guided intake category into existing local record types', () => {
    const result = parseWorkspaceIntake({
      guided: {
        goals: 'Understand Kubernetes security',
        courses: 'Kubernetes Fundamentals',
        resources: 'https://kubernetes.io/docs/ | Kubernetes Docs',
        tasks: 'Build a least-privilege pod',
        certifications: 'CKA | in progress | CNCF',
        skills: 'Kubernetes threat modeling',
        deadlines: '2026-09-15 | Build a least-privilege pod',
        notes: 'Admission controller notes\nPolicies should be explicit.\n\nSecond note body',
      },
      current: createEmptyData(),
      id: ids(),
    })
    expect(result.rejected).toEqual([])
    expect(result.records.filter((record) => record.kind === 'path')).toHaveLength(3)
    expect(result.records.find((record) => record.kind === 'path' && record.title === 'Build a least-privilege pod')).toEqual(expect.objectContaining({ targetDate: '2026-09-15', nextAction: 'Build a least-privilege pod' }))
    expect(result.records.find((record) => record.kind === 'source')).toEqual(expect.objectContaining({ title: 'Kubernetes Docs', location: 'https://kubernetes.io/docs/' }))
    expect(result.records.filter((record) => record.kind === 'note')).toHaveLength(2)
    expect(result.records.filter((record) => record.kind === 'certification')).toHaveLength(2)
  })

  it('parses labelled bulk text, Markdown sections, JSON, and CSV locally', () => {
    const text = parseWorkspaceIntake({ guided: emptyGuidedIntake(), bulkText: 'goal: Ship a local app\nresource: https://electronjs.org/\nskill: Electron security', current: createEmptyData(), id: ids() })
    expect(text.records.map((record) => record.kind)).toEqual(['path', 'source', 'certification'])

    const markdown = parseWorkspaceIntake({ guided: emptyGuidedIntake(), bulkText: '# Courses\n- Advanced TypeScript\n# Tasks\n- Build a parser', format: 'markdown', current: createEmptyData(), id: ids() })
    expect(markdown.records.map((record) => record.kind)).toEqual(['path', 'path'])

    const json = parseWorkspaceIntake({ guided: emptyGuidedIntake(), bulkText: JSON.stringify({ goals: ['Learn Rust'], resources: [{ title: 'Rust Book', url: 'https://doc.rust-lang.org/book/' }], providerKey: ['must-not-import'] }), format: 'json', current: createEmptyData(), id: ids() })
    expect(json.records).toHaveLength(2)
    expect(JSON.stringify(json.records)).not.toContain('must-not-import')

    const csv = parseWorkspaceIntake({ guided: emptyGuidedIntake(), bulkText: 'type,title,detail\ncourse,"Data Engineering, Foundations",active\ncertification,Azure Fundamentals,Microsoft', format: 'csv', current: createEmptyData(), id: ids() })
    expect(csv.records).toHaveLength(2)
    expect(csv.records[0]).toEqual(expect.objectContaining({ kind: 'path', title: 'Data Engineering, Foundations' }))
  })

  it('rejects secret-bearing content and unsafe URLs before review', () => {
    const result = parseWorkspaceIntake({
      guided: { ...emptyGuidedIntake(), resources: 'http://unsafe.example\nhttps://user:password@example.com', notes: 'api_key=sk-abcdefghijklmnop\n\nSafe operator note' },
      current: createEmptyData(),
      id: ids(),
    })
    expect(result.rejected).toHaveLength(3)
    expect(result.records).toHaveLength(1)
    expect(JSON.stringify(result.records)).not.toMatch(/sk-|password@example/)
  })

  it('detects canonical link, course, skill, and certification duplicates', () => {
    const result = parseWorkspaceIntake({
      guided: { ...emptyGuidedIntake(), courses: 'Existing course', resources: 'https://developer.mozilla.org', certifications: 'Security+', skills: 'Security analysis' },
      current: currentWorkspace(),
      id: ids(),
    })
    expect(result.records).toEqual([])
    expect(result.duplicates.join(' ')).toMatch(/Course already exists/)
    expect(result.duplicates.join(' ')).toMatch(/Resource already exists/)
    expect(result.duplicates.join(' ')).toMatch(/Certification already exists/)
    expect(result.duplicates.join(' ')).toMatch(/Skill already exists/)
  })
})

describe('workspace intake review and save', () => {
  const staged = () => parseWorkspaceIntake({ guided: { ...emptyGuidedIntake(), goals: 'Pass the CKA', resources: 'https://kubernetes.io/docs/', skills: 'Cluster security', notes: 'Cluster notes\nUse least privilege.' }, current: createEmptyData(), id: ids() }).records

  it('merges reviewed records while preserving existing workspace state', () => {
    const current = currentWorkspace()
    const merged = materializeWorkspaceIntake({ current, profile, records: staged(), mode: 'merge', timestamp: new Date(profile.createdAt) })
    expect(merged.learningPaths.map((item) => item.title)).toEqual(['Pass the CKA', 'Existing course'])
    expect(merged.sources).toHaveLength(2)
    expect(merged.workspaceMode).toBe('personal')
  })

  it('keeps merged demo content labelled and clear-demo preserves only real records', () => {
    const demo = createDemoWorkspace(createEmptyData(), new Date(profile.createdAt))
    const merged = materializeWorkspaceIntake({ current: demo, profile, records: staged(), mode: 'merge', timestamp: new Date(profile.createdAt) })
    expect(merged.workspaceMode).toBe('demo')
    expect(merged.learningPaths.some((item) => item.id.startsWith('demo-'))).toBe(true)
    const cleared = clearDemoWorkspace(merged)
    expect(cleared.workspaceMode).toBe('personal')
    expect(cleared.profile).toEqual(profile)
    expect(cleared.learningPaths.map((item) => item.title)).toEqual(['Pass the CKA'])
    expect(cleared.learningPaths.some((item) => item.id.startsWith('demo-'))).toBe(false)
  })

  it('replaces demo records, forces local-only mode, and preserves non-secret preferences', () => {
    const current = currentWorkspace()
    current.workspaceMode = 'demo'
    current.settings = { ...current.settings, providerMode: 'live', localOnly: false, providerBaseUrl: 'https://provider.example/v1', providerModel: 'private-model', providerContextConsentVersion: 2, showAssistant: false }
    current.assistantMessages.push({ id: 'old', role: 'user', content: 'demo message', createdAt: profile.createdAt })
    const replaced = materializeWorkspaceIntake({ current, profile, records: staged(), mode: 'replace', timestamp: new Date(profile.createdAt) })
    expect(replaced.learningPaths.map((item) => item.title)).toEqual(['Pass the CKA'])
    expect(replaced.assistantMessages).toEqual([])
    expect(replaced.settings).toEqual(expect.objectContaining({ providerMode: 'local', localOnly: true, providerBaseUrl: 'https://provider.example/v1', providerModel: 'private-model', providerContextConsentVersion: 0, showAssistant: false }))
  })

  it('leaves the workspace unchanged when keep is selected', () => {
    const current = currentWorkspace()
    expect(materializeWorkspaceIntake({ current, profile, records: staged(), mode: 'keep' })).toBe(current)
  })

  it('revalidates edits before saving and catches new secrets and duplicates', () => {
    const records = staged()
    const duplicate = { ...records.find((record) => record.kind === 'path')!, id: 'duplicate-path' }
    const unsafe = { ...records.find((record) => record.kind === 'note')!, body: 'Authorization: Bearer abcdefghijklmnop' }
    const errors = validateReviewedIntake([...records, duplicate, unsafe], createEmptyData(), 'replace')
    expect(errors.join(' ')).toContain('Duplicate learning path')
    expect(errors.join(' ')).toContain('sensitive-looking content')
  })

  it('immediately grounds dashboard and assistant guidance in seeded records', () => {
    const saved = materializeWorkspaceIntake({ current: createEmptyData(), profile, records: staged(), mode: 'replace', timestamp: new Date(profile.createdAt) })
    const response = respondFromLocalData('What should I work on next?', saved)
    const sources = respondFromLocalData('What sources support Kubernetes?', saved)
    expect(response).toContain('Pass the CKA')
    expect(response).toContain('Define the first concrete step')
    expect(sources).toContain('kubernetes.io')
  })
})
