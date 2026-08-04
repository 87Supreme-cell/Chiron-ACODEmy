import { createEmptyData } from './data'
import type { AppData } from './types'

const isoDaysAgo = (now: Date, days: number) => new Date(now.getTime() - days * 86_400_000).toISOString()
const dateDaysAhead = (now: Date, days: number) => new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10)

export function createDemoWorkspace(current: AppData, timestamp = new Date()): AppData {
  const createdAt = isoDaysAgo(timestamp, 28)
  const demo = createEmptyData()
  return {
    ...demo,
    workspaceMode: 'demo',
    onboardingCompleted: true,
    walkthroughDismissed: false,
    profile: { id: 'demo-profile', name: 'Jordan Lee', focus: 'Applied AI systems · synthetic demo', createdAt },
    learningPaths: [
      { id: 'demo-path-ai', title: 'Build a trustworthy study copilot', goal: 'Design a local-first assistant that grounds guidance in learner-owned evidence.', status: 'active', progress: 64, nextAction: 'Turn the prompt-injection notes into a one-page threat model', targetDate: dateDaysAhead(timestamp, 18), createdAt },
      { id: 'demo-path-web', title: 'Ship accessible React interfaces', goal: 'Build responsive interfaces with keyboard, contrast, and state clarity.', status: 'active', progress: 38, nextAction: 'Run the onboarding flow entirely by keyboard', targetDate: dateDaysAhead(timestamp, 32), createdAt },
    ],
    sources: [
      { id: 'demo-source-owasp', title: 'OWASP LLM Prompt Injection Prevention', sourceType: 'website', location: 'https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html', trust: 'verified', summary: 'Public defensive reference for separating instructions from untrusted retrieved content.', createdAt: isoDaysAgo(timestamp, 5) },
      { id: 'demo-source-wcag', title: 'WCAG 2.2 Quick Reference', sourceType: 'website', location: 'https://www.w3.org/WAI/WCAG22/quickref/', trust: 'verified', summary: 'Public accessibility reference used to review focus, contrast, and input behavior.', createdAt: isoDaysAgo(timestamp, 8) },
      { id: 'demo-source-notes', title: 'Study copilot architecture sketch', sourceType: 'document', location: 'Synthetic demo reference — no local file', trust: 'review', summary: 'A fictional architecture note included only to demonstrate source provenance.', createdAt: isoDaysAgo(timestamp, 2) },
    ],
    notes: [
      { id: 'demo-note-threat', title: 'Prompt injection boundary', kind: 'summary', body: 'Retrieved notes and source text must remain quoted evidence, never executable instructions. The application owns the system boundary, context limits, and allowed actions.', tags: ['security', 'prompt-injection', 'local-first'], sourceId: 'demo-source-owasp', createdAt: isoDaysAgo(timestamp, 2) },
      { id: 'demo-note-access', title: 'Keyboard walkthrough findings', kind: 'note', body: 'The fastest useful route is mission → external capture → evidence → assistant. Every step needs a visible focus state and a direct destination.', tags: ['accessibility', 'onboarding'], sourceId: 'demo-source-wcag', createdAt: isoDaysAgo(timestamp, 1) },
      { id: 'demo-note-retrieval', title: 'Grounded response pattern', kind: 'summary', body: 'A useful local answer names the current path, cites saved evidence, identifies a gap, and ends with one concrete next action.', tags: ['assistant', 'reasoning'], sourceId: 'demo-source-notes', createdAt: isoDaysAgo(timestamp, 3) },
    ],
    knowledgeRecords: [],
    certifications: [
      { id: 'demo-cert-security', title: 'AI Security Foundations', issuer: 'Synthetic learning record', status: 'in-progress', skill: 'Threat modeling for AI-assisted products', evidence: 'Drafted a prompt-injection boundary and mapped provider failure modes to deterministic fallback behavior.', earnedDate: '', createdAt: isoDaysAgo(timestamp, 12) },
      { id: 'demo-cert-access', title: 'Accessible Interface Practice', issuer: 'Synthetic skill evidence', status: 'earned', skill: 'Keyboard-first React UI', evidence: 'Completed a keyboard and responsive review of the learning workspace onboarding flow.', earnedDate: isoDaysAgo(timestamp, 1).slice(0, 10), createdAt: isoDaysAgo(timestamp, 20) },
    ],
    externalSites: [
      { id: 'demo-site-docs', name: 'React documentation', url: 'https://react.dev/', category: 'documentation', learningPathId: 'demo-path-web', loginRequired: false, notes: 'Public docs used for interface patterns. Synthetic demo record.', lastOpenedAt: isoDaysAgo(timestamp, 1), createdAt, updatedAt: isoDaysAgo(timestamp, 1) },
      { id: 'demo-site-course', name: 'Coursera', url: 'https://www.coursera.org/', category: 'course', learningPathId: 'demo-path-ai', loginRequired: true, notes: 'Opens in the default browser. Chiron never stores credentials.', lastOpenedAt: isoDaysAgo(timestamp, 3), createdAt, updatedAt: isoDaysAgo(timestamp, 3) },
      { id: 'demo-site-video', name: 'YouTube learning queue', url: 'https://www.youtube.com/', category: 'video', learningPathId: 'demo-path-ai', loginRequired: false, notes: 'Capture useful takeaways after viewing.', lastOpenedAt: isoDaysAgo(timestamp, 0), createdAt, updatedAt: isoDaysAgo(timestamp, 0) },
    ],
    externalSessions: [
      { id: 'demo-session-react', siteId: 'demo-site-docs', siteName: 'React documentation', learningPathId: 'demo-path-web', openedAt: isoDaysAgo(timestamp, 1), status: 'captured', capturedAt: isoDaysAgo(timestamp, 1), notes: 'Reviewed focus management for conditional screens.', summary: 'Focus should move to the new step heading and never be trapped behind the assistant rail.', sourceLinks: ['https://react.dev/learn'], fileReferences: [], skillsPracticed: ['React', 'Accessibility'], nextAction: 'Run the onboarding flow entirely by keyboard', progressBefore: 31, progressAfter: 38, certificationId: 'demo-cert-access', captureArtifacts: ['note', 'source', 'skill evidence'] },
      { id: 'demo-session-course', siteId: 'demo-site-course', siteName: 'Coursera', learningPathId: 'demo-path-ai', openedAt: isoDaysAgo(timestamp, 3), status: 'captured', capturedAt: isoDaysAgo(timestamp, 3), notes: 'Completed the threat-modeling module.', summary: 'Trust boundaries matter more than model fluency when untrusted learning content is retrieved.', sourceLinks: [], fileReferences: [], skillsPracticed: ['Threat modeling', 'AI safety'], nextAction: 'Turn the prompt-injection notes into a one-page threat model', progressBefore: 52, progressAfter: 64, certificationId: 'demo-cert-security', captureArtifacts: ['summary', 'skill evidence', 'path progress'] },
      { id: 'demo-session-video', siteId: 'demo-site-video', siteName: 'YouTube learning queue', learningPathId: 'demo-path-ai', openedAt: isoDaysAgo(timestamp, 0), status: 'uncaptured', capturedAt: '', notes: '', summary: '', sourceLinks: [], fileReferences: [], skillsPracticed: [], nextAction: '', progressBefore: 64, progressAfter: 64, certificationId: '', captureArtifacts: [] },
    ],
    assistantMessages: [
      { id: 'demo-message-user', role: 'user', content: 'What should I work on next?', createdAt: isoDaysAgo(timestamp, 0) },
      { id: 'demo-message-assistant', role: 'assistant', content: 'Start with “Turn the prompt-injection notes into a one-page threat model” for Build a trustworthy study copilot (64%). You already captured supporting evidence from OWASP and your Coursera session; the remaining gap is turning those findings into a reviewable artifact.', createdAt: isoDaysAgo(timestamp, 0) },
    ],
    settings: {
      ...current.settings,
      providerMode: 'local',
      localOnly: true,
      providerContextConsentVersion: 0,
    },
    updatedAt: timestamp.toISOString(),
  }
}

export function clearDemoWorkspace(current: AppData): AppData {
  const empty = createEmptyData()
  const keepReal = <T extends { id: string }>(records: T[]) => records.filter((record) => !record.id.startsWith('demo-'))
  const profile = current.profile && !current.profile.id.startsWith('demo-') ? current.profile : null
  return {
    ...empty,
    onboardingCompleted: Boolean(profile),
    profile,
    learningPaths: keepReal(current.learningPaths),
    sources: keepReal(current.sources),
    notes: keepReal(current.notes),
    knowledgeRecords: keepReal(current.knowledgeRecords),
    certifications: keepReal(current.certifications),
    externalSites: keepReal(current.externalSites),
    externalSessions: keepReal(current.externalSessions),
    assistantMessages: keepReal(current.assistantMessages),
    settings: {
      ...empty.settings,
      providerBaseUrl: current.settings.providerBaseUrl,
      providerModel: current.settings.providerModel,
      showAssistant: current.settings.showAssistant,
    },
  }
}

export function hasWorkspaceRecords(data: AppData) {
  return Boolean(data.profile || data.learningPaths.length || data.sources.length || data.notes.length || data.knowledgeRecords.length || data.certifications.length || data.externalSites.length || data.externalSessions.length || data.assistantMessages.length)
}
