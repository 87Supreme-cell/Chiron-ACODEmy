import { describe, expect, it } from 'vitest'
import { respondFromLocalData } from '../src/assistant'
import { createEmptyData } from '../src/data'
import { clearDemoWorkspace, createDemoWorkspace, hasWorkspaceRecords } from '../src/demo-workspace'

const timestamp = new Date('2026-08-02T12:00:00.000Z')

describe('demo workspace lifecycle', () => {
  it('loads a deterministic, connected, local-only synthetic workspace', () => {
    const current = createEmptyData()
    current.settings = { ...current.settings, providerMode: 'live', localOnly: false, providerBaseUrl: 'https://provider.example/v1', providerModel: 'student-model', providerContextConsentVersion: 2 }
    const demo = createDemoWorkspace(current, timestamp)
    expect(demo.workspaceMode).toBe('demo')
    expect(demo.onboardingCompleted).toBe(true)
    expect(demo.walkthroughDismissed).toBe(false)
    expect(demo.profile?.focus).toContain('synthetic demo')
    expect(demo.learningPaths).toHaveLength(2)
    expect(demo.externalSites).toHaveLength(3)
    expect(demo.externalSessions.filter((session) => session.status === 'uncaptured')).toHaveLength(1)
    expect(demo.notes.every((note) => !note.sourceId || demo.sources.some((source) => source.id === note.sourceId))).toBe(true)
    expect(demo.settings).toEqual(expect.objectContaining({ providerMode: 'local', localOnly: true, providerContextConsentVersion: 0, providerBaseUrl: 'https://provider.example/v1', providerModel: 'student-model' }))
    expect(JSON.stringify(demo)).not.toMatch(/api[_-]?key|password|bearer\s+[a-z0-9]|\/Users\//i)
  })

  it('gives specific deterministic guidance from demo records', () => {
    const demo = createDemoWorkspace(createEmptyData(), timestamp)
    const next = respondFromLocalData('What should I work on next?', demo)
    expect(next).toContain('YouTube learning queue')
    const progress = respondFromLocalData('Summarize my current progress', demo)
    expect(progress).toContain('2 active paths')
    expect(progress).toContain('2 external sessions captured; 1 awaiting capture')
  })

  it('clears demo records while keeping only non-secret provider preferences in local-only mode', () => {
    const demo = createDemoWorkspace(createEmptyData(), timestamp)
    demo.settings.providerBaseUrl = 'https://provider.example/v1'
    demo.settings.providerModel = 'student-model'
    const cleared = clearDemoWorkspace(demo)
    expect(hasWorkspaceRecords(cleared)).toBe(false)
    expect(cleared.workspaceMode).toBe('personal')
    expect(cleared.onboardingCompleted).toBe(false)
    expect(cleared.settings).toEqual(expect.objectContaining({ providerBaseUrl: 'https://provider.example/v1', providerModel: 'student-model', providerMode: 'local', localOnly: true, providerContextConsentVersion: 0 }))
  })
})
