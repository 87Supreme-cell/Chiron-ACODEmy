import { describe, expect, it } from 'vitest'
import { respondFromLocalData, buildDashboardRecommendations } from '../src/assistant'
import { createEmptyData } from '../src/data'
import { buildExternalWorkBundle, captureExternalSession, mergeExternalWorkBundle, parseCaptureLinks, validateExternalSiteUrl } from '../src/external-work'
import type { ExternalSession, ExternalSite } from '../src/types'

const now = '2026-08-02T12:00:00.000Z'
const site: ExternalSite = { id: 'site-1', name: 'GitHub Docs', url: 'https://docs.github.com/', category: 'documentation', learningPathId: 'path-1', loginRequired: false, notes: '', lastOpenedAt: now, createdAt: now, updatedAt: now }
const session: ExternalSession = { id: 'session-1', siteId: site.id, siteName: site.name, learningPathId: 'path-1', openedAt: now, status: 'uncaptured', capturedAt: '', notes: '', summary: '', sourceLinks: [], fileReferences: [], skillsPracticed: [], nextAction: '', progressBefore: 0, progressAfter: 0, certificationId: '', captureArtifacts: [] }

function workspace() {
  const data = createEmptyData()
  data.learningPaths.push({ id: 'path-1', title: 'GitHub Actions', goal: 'Ship safe automation', status: 'active', progress: 10, nextAction: 'Read workflow syntax', targetDate: '', createdAt: now })
  data.externalSites.push(site)
  data.externalSessions.push(session)
  return data
}

describe('external-work capture', () => {
  it('materializes one capture into paths, sources, knowledge, evidence, and the session log', () => {
    let sequence = 0
    const result = captureExternalSession(workspace(), session.id, {
      learningPathId: 'path-1', notes: 'Tried a matrix build.', summary: 'Jobs can fan out across a matrix.',
      sourceLinks: ['https://docs.github.com/en/actions'], fileReferences: [{ name: 'workflow.yml', path: '/private/workflow.yml', size: 90 }],
      skillsPracticed: ['CI', 'YAML'], nextAction: 'Build a matrix workflow', progressAfter: 55,
      certificationId: '', certificationTitle: 'Workflow evidence', certificationStatus: 'in-progress', certificationEvidence: 'A working matrix build.',
    }, () => `new-${++sequence}`, '2026-08-02T13:00:00.000Z')
    expect(result.learningPaths[0]).toEqual(expect.objectContaining({ progress: 55, nextAction: 'Build a matrix workflow' }))
    expect(result.sources[0]).toEqual(expect.objectContaining({ trust: 'unverified', location: 'https://docs.github.com/en/actions' }))
    expect(result.notes.map((note) => note.kind)).toEqual(['summary', 'note'])
    expect(result.certifications[0]).toEqual(expect.objectContaining({ title: 'Workflow evidence', skill: 'CI, YAML' }))
    expect(result.externalSessions[0]).toEqual(expect.objectContaining({ status: 'captured', progressBefore: 10, progressAfter: 55, skillsPracticed: ['CI', 'YAML'] }))
  })

  it('requires a result and validates pasted links', () => {
    expect(() => captureExternalSession(workspace(), session.id, { learningPathId: 'path-1', notes: '', summary: '', sourceLinks: [], fileReferences: [], skillsPracticed: [], nextAction: '', progressAfter: 10, certificationId: '', certificationTitle: '', certificationStatus: 'planned', certificationEvidence: '' }, () => 'id', now)).toThrow(/Capture at least one result/)
    expect(validateExternalSiteUrl('https://example.com')).toBe('https://example.com/')
    expect(validateExternalSiteUrl('http://example.com')).toBeNull()
    expect(parseCaptureLinks('https://example.com/a\nfile:///tmp/a\nhttps://example.com/a')).toEqual(['https://example.com/a'])
  })

  it('redacts file paths in transfer bundles and merges without overwriting local IDs', () => {
    const data = workspace()
    data.externalSessions[0].fileReferences = [{ name: 'private.pdf', path: '/private/private.pdf', size: 1 }]
    const bundle = buildExternalWorkBundle(data, now)
    expect(bundle.sessions[0].fileReferences[0].path).toBe('')
    const merged = mergeExternalWorkBundle(data, { ...bundle, sites: [site, { ...site, id: 'site-2', name: 'YouTube' }], sessions: [session, { ...session, id: 'session-2' }] })
    expect(merged.externalSites.map((item) => item.id)).toEqual(['site-1', 'site-2'])
    expect(merged.externalSessions.map((item) => item.id)).toEqual(['session-1', 'session-2'])
  })

  it('uses uncaptured and captured sessions in local guidance and dashboard actions', () => {
    const data = workspace()
    expect(respondFromLocalData('What should I work on next?', data)).toContain('Capture the result from your GitHub Docs session')
    expect(buildDashboardRecommendations(data)).toContainEqual(expect.objectContaining({ id: 'capture-session-session-1', target: 'external' }))
    data.externalSessions[0] = { ...session, status: 'captured', capturedAt: now, summary: 'Matrix jobs run in parallel.', skillsPracticed: ['CI'], nextAction: 'Build a matrix workflow', captureArtifacts: ['summary'] }
    expect(respondFromLocalData('What did I capture from external work?', data)).toContain('Matrix jobs run in parallel')
    expect(respondFromLocalData('What skills am I developing?', data)).toContain('CI')
  })
})
