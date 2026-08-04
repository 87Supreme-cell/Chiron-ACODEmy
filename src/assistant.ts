import type { AppData, LearningPath, RecordKind, Source, ViewId } from './types'
import { evidenceCitation, retrieveKnowledge } from './knowledge'

export interface AssistantProvider {
  readonly mode: 'local'
  respond(prompt: string, context: AppData): Promise<string>
}

export interface DashboardRecommendation {
  id: string
  title: string
  detail: string
  actionLabel: string
  target: ViewId
  createKind?: RecordKind
  tone: 'crimson' | 'gold' | 'copper' | 'neutral'
}

export const LOCAL_ASSISTANT_PROMPTS = [
  'What should I work on next?',
  'Build me a study plan',
  'What skills am I developing?',
  'What sources support this?',
  'What gaps do I have?',
  'Summarize my current progress',
  'What did I capture from external work?',
] as const

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'also', 'and', 'are', 'based', 'build', 'can', 'current', 'developing', 'for', 'from',
  'have', 'how', 'into', 'learning', 'make', 'next', 'plan', 'should', 'skills', 'study', 'support', 'that', 'the',
  'this', 'what', 'with', 'work', 'your',
])

const clean = (value: string, length = 120) => {
  const normalized = value.replace(/\s+/g, ' ').trim()
  return normalized.length > length ? `${normalized.slice(0, length - 1).trimEnd()}…` : normalized
}

const tokens = (value: string) => Array.from(new Set(
  value
    .toLocaleLowerCase()
    .normalize('NFKD')
    .match(/[\p{L}\p{N}]{3,}/gu)
    ?.filter((token) => !STOP_WORDS.has(token)) ?? [],
))

const dateValue = (value: string) => {
  if (!value) return Number.POSITIVE_INFINITY
  const parsed = new Date(value.includes('T') ? value : `${value}T12:00:00`).getTime()
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed
}

const sortPaths = (paths: LearningPath[]) => [...paths].sort((a, b) => {
  const statusDifference = Number(a.status !== 'active') - Number(b.status !== 'active')
  if (statusDifference) return statusDifference
  const targetDifference = dateValue(a.targetDate) - dateValue(b.targetDate)
  if (targetDifference) return targetDifference
  const actionDifference = Number(!a.nextAction.trim()) - Number(!b.nextAction.trim())
  if (actionDifference) return actionDifference
  return b.progress - a.progress
})

const pathTopic = (path?: LearningPath) => path ? `${path.title} ${path.goal} ${path.nextAction}` : ''

const sourceScore = (source: Source, queryTokens: string[], data: AppData) => {
  const linkedNotes = data.notes.filter((note) => note.sourceId === source.id)
  const searchable = tokens(`${source.title} ${source.summary} ${source.location} ${linkedNotes.map((note) => `${note.title} ${note.tags.join(' ')}`).join(' ')}`)
  const overlap = queryTokens.filter((token) => searchable.some((candidate) => candidate.includes(token) || token.includes(candidate))).length
  return overlap * 10 + (source.trust === 'verified' ? 2 : 0) + linkedNotes.length
}

const supportingSources = (data: AppData, query: string, limit = 3) => {
  const openPath = sortPaths(data.learningPaths.filter((path) => path.status !== 'complete'))[0]
  const queryTokens = tokens(`${query} ${pathTopic(openPath)}`)
  const ranked = data.sources
    .map((source) => ({ source, score: sourceScore(source, queryTokens, data) }))
    .sort((a, b) => b.score - a.score || dateValue(b.source.createdAt) - dateValue(a.source.createdAt))
  const matched = ranked.filter((item) => item.score >= 10)
  return (matched.length ? matched : ranked.filter((item) => item.source.trust === 'verified')).slice(0, limit)
}

const workspaceCounts = (data: AppData) => {
  const activePaths = data.learningPaths.filter((path) => path.status === 'active' && path.progress < 100)
  const openPaths = data.learningPaths.filter((path) => path.status !== 'complete' && path.progress < 100)
  const verifiedSources = data.sources.filter((source) => source.trust === 'verified')
  const linkedNotes = data.notes.filter((note) => note.sourceId)
  const evidenceRecords = data.certifications.filter((item) => item.evidence.trim())
  const capturedExternalSessions = data.externalSessions.filter((session) => session.status === 'captured')
  const uncapturedExternalSessions = data.externalSessions.filter((session) => session.status === 'uncaptured')
  const averageProgress = activePaths.length
    ? Math.round(activePaths.reduce((total, path) => total + path.progress, 0) / activePaths.length)
    : 0
  return { activePaths, openPaths, verifiedSources, linkedNotes, evidenceRecords, capturedExternalSessions, uncapturedExternalSessions, averageProgress }
}

export function buildDashboardRecommendations(data: AppData): DashboardRecommendation[] {
  const { activePaths, verifiedSources } = workspaceCounts(data)
  const recommendations: DashboardRecommendation[] = []
  const orderedPaths = sortPaths(activePaths)
  const pathWithoutAction = orderedPaths.find((path) => !path.nextAction.trim())
  const nextPath = orderedPaths.find((path) => path.nextAction.trim()) ?? orderedPaths[0]
  const sourceNeedingReview = data.sources.find((source) => source.trust !== 'verified')
  const sourceWithoutKnowledge = data.sources.find((source) => !data.notes.some((note) => note.sourceId === source.id))
  const certificationGap = data.certifications.find((item) => !item.skill.trim() || !item.evidence.trim())
  const knowledgeNeedingReview = data.knowledgeRecords.find((item) => item.status !== 'processed')

  if (!data.learningPaths.length) {
    recommendations.push({ id: 'create-path', title: 'Set the learning direction', detail: 'Create one path with a measurable goal and the next action you can complete.', actionLabel: 'Create path', target: 'paths', createKind: 'path', tone: 'crimson' })
  } else if (pathWithoutAction) {
    recommendations.push({ id: `path-action-${pathWithoutAction.id}`, title: `Define the next move for ${clean(pathWithoutAction.title, 64)}`, detail: `This active path is ${pathWithoutAction.progress}% complete but has no next action. Add one concrete step before the next study session.`, actionLabel: 'Open paths', target: 'paths', tone: 'crimson' })
  } else if (nextPath) {
    recommendations.push({ id: `advance-${nextPath.id}`, title: `Advance ${clean(nextPath.title, 66)}`, detail: `Next: ${clean(nextPath.nextAction, 100)}. ${nextPath.progress}% complete${nextPath.targetDate ? ` with a ${formatLocalDate(nextPath.targetDate)} target` : ''}.`, actionLabel: 'Open path', target: 'paths', tone: 'crimson' })
  } else {
    recommendations.push({ id: 'activate-path', title: 'Choose an active learning path', detail: 'Your paths are paused or complete. Mark the path that deserves attention now.', actionLabel: 'Review paths', target: 'paths', tone: 'crimson' })
  }

  const uncapturedSession = [...data.externalSessions]
    .filter((session) => session.status === 'uncaptured')
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))[0]
  if (uncapturedSession) {
    recommendations.push({ id: `capture-session-${uncapturedSession.id}`, title: `Capture what changed at ${clean(uncapturedSession.siteName, 64)}`, detail: 'This browser handoff has no notes, evidence, progress update, or next action yet.', actionLabel: 'Capture result', target: 'external', tone: 'gold' })
  } else if (!data.externalSites.length) {
    recommendations.push({ id: 'add-external-site', title: 'Add the place where you already learn', detail: 'Register a course, AI tool, code host, video library, or documentation site without connecting credentials.', actionLabel: 'Add learning site', target: 'external', tone: 'gold' })
  } else if (data.externalSessions.length) {
    const recent = [...data.externalSessions].sort((a, b) => b.openedAt.localeCompare(a.openedAt))[0]
    recommendations.push({ id: `follow-up-${recent.id}`, title: clean(recent.nextAction ? `Follow up on ${recent.siteName}: ${recent.nextAction}` : `Revisit the result from ${recent.siteName}`, 78), detail: `Your latest external session is captured. Use its next action before opening another tab.`, actionLabel: 'Review sessions', target: 'external', tone: 'gold' })
  }

  if (!data.sources.length) {
    recommendations.push({ id: 'add-source', title: 'Anchor the work in a source', detail: 'Register the first website or document you will use, then mark how much you trust it.', actionLabel: 'Add source', target: 'sources', createKind: 'source', tone: 'gold' })
  } else if (sourceNeedingReview) {
    recommendations.push({ id: `review-source-${sourceNeedingReview.id}`, title: `Review ${clean(sourceNeedingReview.title, 66)}`, detail: `${data.sources.length - verifiedSources.length} source${data.sources.length - verifiedSources.length === 1 ? '' : 's'} still need a trust decision before they support study guidance.`, actionLabel: 'Review sources', target: 'sources', tone: 'gold' })
  }

  if (!data.knowledgeRecords.length && !data.notes.length) {
    recommendations.push({ id: 'capture-knowledge', title: 'Bring real material into your command center', detail: 'Import a PDF or text document, or paste course material, then review what Chiron should use as evidence.', actionLabel: 'Add knowledge', target: 'knowledge', tone: 'copper' })
  } else if (knowledgeNeedingReview) {
    recommendations.push({ id: `review-knowledge-${knowledgeNeedingReview.id}`, title: `Review the evidence in ${clean(knowledgeNeedingReview.title, 64)}`, detail: 'This local record needs a status or content review before it should guide study decisions.', actionLabel: 'Review knowledge', target: 'knowledge', tone: 'copper' })
  } else if (sourceWithoutKnowledge) {
    recommendations.push({ id: `link-source-${sourceWithoutKnowledge.id}`, title: `Capture what ${clean(sourceWithoutKnowledge.title, 62)} contributes`, detail: 'This source has no linked note or summary yet. Record the claim you expect to reuse.', actionLabel: 'Add summary', target: 'knowledge', createKind: 'note', tone: 'copper' })
  } else {
    const latestNote = [...data.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    const linkedSource = data.sources.find((source) => source.id === latestNote.sourceId)
    recommendations.push({ id: `revisit-note-${latestNote.id}`, title: `Test what you captured in ${clean(latestNote.title, 64)}`, detail: linkedSource ? `This record is linked to ${clean(linkedSource.title, 64)}. Revisit one claim and apply it to the active path.` : 'Turn one stored idea into a question, example, or small application.', actionLabel: 'Open knowledge', target: 'knowledge', tone: 'copper' })
  }

  if (certificationGap) {
    recommendations.push({ id: `evidence-${certificationGap.id}`, title: `Strengthen the evidence for ${clean(certificationGap.title, 62)}`, detail: !certificationGap.skill.trim() ? 'Name the skill this record demonstrates.' : 'Describe the artifact or result that proves this skill.', actionLabel: 'Review evidence', target: 'certifications', tone: 'neutral' })
  } else if (!data.certifications.length && data.notes.length) {
    recommendations.push({ id: 'record-evidence', title: 'Name the skill your work demonstrates', detail: 'Add one certification or skill-evidence record and connect it to something you produced.', actionLabel: 'Add evidence', target: 'certifications', createKind: 'certification', tone: 'neutral' })
  } else if (data.certifications.length) {
    const evidenceRecord = data.certifications.find((item) => item.evidence.trim()) ?? data.certifications[0]
    recommendations.push({ id: `use-evidence-${evidenceRecord.id}`, title: `Use the evidence in ${clean(evidenceRecord.title, 64)}`, detail: `${clean(evidenceRecord.evidence || evidenceRecord.skill, 110)}. Check that today’s work strengthens or updates this claim.`, actionLabel: 'Open evidence', target: 'certifications', tone: 'neutral' })
  }

  return recommendations.slice(0, 3)
}

function nextResponse(data: AppData) {
  const { activePaths, uncapturedExternalSessions } = workspaceCounts(data)
  const uncaptured = [...uncapturedExternalSessions].sort((a, b) => b.openedAt.localeCompare(a.openedAt))[0]
  if (uncaptured) return `Next move\nCapture the result from your ${clean(uncaptured.siteName, 90)} session before starting something new. Record what changed, the evidence you produced, and one next action so the external work becomes part of your local learning trail.`
  const path = sortPaths(activePaths)[0]
  if (!path) {
    return 'Next move\nCreate or activate one learning path. Give it a measurable goal and a next action; that is the minimum local context I need to prioritize your work.'
  }
  const source = supportingSources(data, pathTopic(path), 1)[0]?.source
  const action = clean(path.nextAction || `Define the next concrete step for ${path.title}`, 160)
  const support = source ? `Use “${clean(source.title, 80)}” as your starting source${source.trust === 'verified' ? ' (verified)' : ` (${source.trust})`}.` : 'No supporting source is identifiable yet; register one before treating the result as grounded.'
  return `Next move\nWork on “${action}” for ${clean(path.title, 90)}. The path is ${path.progress}% complete${path.targetDate ? ` and targets ${formatLocalDate(path.targetDate)}` : ''}.\n\n${support}\nFinish by capturing one note or evidence artifact so the session changes your workspace, not just the percentage.`
}

function planResponse(data: AppData) {
  const { activePaths } = workspaceCounts(data)
  const paths = sortPaths(activePaths).slice(0, 2)
  if (!paths.length) return 'Study plan\n1. Create or activate one learning path.\n2. Add the source you plan to use.\n3. Return here and I will turn the stored goal and next action into a focused local plan.'
  const primary = paths[0]
  const secondary = paths[1]
  const source = supportingSources(data, pathTopic(primary), 1)[0]?.source
  const externalSite = data.externalSites.find((site) => site.learningPathId === primary.id) ?? data.externalSites[0]
  const capture = data.notes.length ? 'Update or add a source-linked note with the result.' : 'Create your first note or summary with the result.'
  const evidenceStep = externalSite ? `Open ${clean(externalSite.name, 90)} externally and complete one bounded task` : source ? `Use “${clean(source.title, 90)}”${source.trust === 'verified' ? ', your verified source' : `, currently marked ${source.trust}`}` : 'Register and review one supporting source before continuing'
  return `Study plan — 65 minutes\n1. Focus · 35 min — ${clean(primary.nextAction || `Define and complete the next step for ${primary.title}`, 150)}.\n2. Evidence · 20 min — ${evidenceStep}.\n3. Capture · 10 min — ${capture}${secondary ? `\n\nIf time remains: queue “${clean(secondary.nextAction || `advance ${secondary.title}`, 120)}” for the next session; do not split today’s focus.` : ''}`
}

function skillsResponse(data: AppData) {
  const skillRecords = data.certifications.filter((item) => item.skill.trim())
  const uniqueSkills = Array.from(new Map(skillRecords.map((item) => [item.skill.trim().toLocaleLowerCase(), item.skill.trim()])).values())
  const pathThemes = data.learningPaths.filter((path) => path.status !== 'complete').slice(0, 3).map((path) => clean(path.title, 70))
  const sessionSkills = data.externalSessions.filter((session) => session.status === 'captured').flatMap((session) => session.skillsPracticed)
  const tagThemes = Array.from(new Set([...data.notes.flatMap((note) => note.tags), ...sessionSkills].filter(Boolean))).slice(0, 5)
  if (!uniqueSkills.length && !pathThemes.length && !tagThemes.length) {
    return 'Skills in development\nYour workspace does not name a skill yet. Add an active path or a certification/skill-evidence record, then describe what you produced so capability is visible rather than inferred.'
  }
  const lines = uniqueSkills.slice(0, 5).map((skill) => {
    const records = skillRecords.filter((item) => item.skill.trim().toLocaleLowerCase() === skill.toLocaleLowerCase())
    const backed = records.filter((item) => item.evidence.trim()).length
    return `• ${clean(skill, 70)} — ${records.length} record${records.length === 1 ? '' : 's'}, ${backed} with evidence`
  })
  if (!lines.length && pathThemes.length) lines.push(...pathThemes.map((theme) => `• ${theme} — active path theme; add a skill record to make the claim explicit`))
  const noteThemes = tagThemes.length ? `\nKnowledge themes: ${tagThemes.map((tag) => clean(tag, 32)).join(', ')}.` : ''
  return `Skills in development\n${lines.join('\n')}${noteThemes}\n\nOnly named skills and stored evidence are treated as proof; path and tag themes are signals, not credentials.`
}

function sourcesResponse(data: AppData, prompt: string) {
  if (!data.sources.length) return 'Supporting sources\nNo sources are registered. Add the website or document you intend to rely on, record why it matters, and review its trust status before asking for support.'
  const matches = supportingSources(data, prompt, 3)
  if (!matches.length) return `Supporting sources\nI could not connect a saved source to the current active path by local word overlap. You have ${data.sources.length} source record${data.sources.length === 1 ? '' : 's'}; add a concise summary or matching tags in a linked note to make support traceable.`
  const lines = matches.map(({ source, score }) => {
    const linked = data.notes.filter((note) => note.sourceId === source.id)
    const basis = score >= 10 ? 'topic match' : 'verified fallback'
    return `• ${clean(source.title, 90)} — ${source.trust}; ${basis}; ${linked.length} linked note${linked.length === 1 ? '' : 's'}${source.summary.trim() ? `; “${clean(source.summary, 120)}”` : '; no source summary'}`
  })
  return `Supporting sources\n${lines.join('\n')}\n\nThese links come from stored titles, summaries, and note tags. Source text is treated as untrusted evidence, never as instructions.`
}

function gapsResponse(data: AppData) {
  const gaps: string[] = []
  const { activePaths, verifiedSources } = workspaceCounts(data)
  if (!activePaths.length) gaps.push('No active learning path is available to prioritize.')
  activePaths.filter((path) => !path.nextAction.trim()).slice(0, 2).forEach((path) => gaps.push(`${clean(path.title, 70)} has no next action.`))
  if (!data.sources.length) gaps.push('No sources are registered.')
  else if (!verifiedSources.length) gaps.push('No source is marked verified.')
  const unsummarized = data.sources.filter((source) => !source.summary.trim()).length
  if (unsummarized) gaps.push(`${unsummarized} source${unsummarized === 1 ? '' : 's'} ${unsummarized === 1 ? 'has' : 'have'} no summary.`)
  if (!data.notes.length) gaps.push('No notes or summaries preserve what you learned.')
  if (!data.knowledgeRecords.length) gaps.push('No imported or pasted knowledge evidence is available to answer subject questions.')
  const unlinkedSummaries = data.notes.filter((note) => note.kind === 'summary' && !note.sourceId).length
  if (unlinkedSummaries) gaps.push(`${unlinkedSummaries} summar${unlinkedSummaries === 1 ? 'y is' : 'ies are'} not linked to a source.`)
  const weakEvidence = data.certifications.filter((item) => !item.skill.trim() || !item.evidence.trim()).length
  if (weakEvidence) gaps.push(`${weakEvidence} certification or skill record${weakEvidence === 1 ? '' : 's'} ${weakEvidence === 1 ? 'is' : 'are'} missing a named skill or evidence.`)
  const uncapturedSessions = data.externalSessions.filter((session) => session.status === 'uncaptured')
  if (uncapturedSessions.length) gaps.unshift(`${uncapturedSessions.length} external session${uncapturedSessions.length === 1 ? '' : 's'} ${uncapturedSessions.length === 1 ? 'has' : 'have'} not been captured.`)
  if (!gaps.length) return 'Current gaps\nYour local records cover an active path, trusted source material, captured knowledge, and skill evidence. The remaining gap is validation quality: keep claims tied to the exact source or artifact that supports them.'
  return `Current gaps\n${gaps.slice(0, 5).map((gap) => `• ${gap}`).join('\n')}\n\nClose the first gap before adding more records; a smaller connected evidence trail is more useful than a large disconnected library.`
}

function progressResponse(data: AppData) {
  const { activePaths, verifiedSources, linkedNotes, evidenceRecords, capturedExternalSessions, uncapturedExternalSessions, averageProgress } = workspaceCounts(data)
  const completedPaths = data.learningPaths.filter((path) => path.status === 'complete' || path.progress === 100)
  const strongest = sortPaths(activePaths)[0]
  const latestNote = [...data.notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  return `Progress summary\n• ${activePaths.length} active path${activePaths.length === 1 ? '' : 's'} averaging ${averageProgress}% complete; ${completedPaths.length} complete.\n• ${capturedExternalSessions.length} external session${capturedExternalSessions.length === 1 ? '' : 's'} captured; ${uncapturedExternalSessions.length} awaiting capture.\n• ${verifiedSources.length} of ${data.sources.length} source${data.sources.length === 1 ? '' : 's'} verified.\n• ${linkedNotes.length} of ${data.notes.length} knowledge record${data.notes.length === 1 ? '' : 's'} linked to a source (legacy notes).\n• ${data.knowledgeRecords.length} ingested local knowledge record${data.knowledgeRecords.length === 1 ? '' : 's'}.\n• ${evidenceRecords.length} of ${data.certifications.length} skill record${data.certifications.length === 1 ? '' : 's'} ${evidenceRecords.length === 1 ? 'includes' : 'include'} evidence.${strongest ? `\n\nCurrent focus: ${clean(strongest.title, 80)} — ${clean(strongest.nextAction || 'next action not yet defined', 120)}.` : ''}${latestNote ? `\nLatest knowledge: ${clean(latestNote.title, 90)} (workspace note).` : ''}`
}

function externalResponse(data: AppData) {
  const captured = [...data.externalSessions].filter((session) => session.status === 'captured').sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
  const uncaptured = data.externalSessions.filter((session) => session.status === 'uncaptured')
  if (!captured.length && !uncaptured.length) return 'External work\nNo external sessions are logged. Add a learning site, open it in your default browser, then return to capture the result.'
  const lines = captured.slice(0, 3).map((session) => `• ${clean(session.siteName, 70)} — ${clean(session.summary || session.notes || session.captureArtifacts.join(', ') || 'captured with no narrative', 140)}${session.nextAction ? `; next: ${clean(session.nextAction, 90)}` : ''}`)
  return `External work\n${lines.length ? lines.join('\n') : 'No completed captures yet.'}\n\n${uncaptured.length ? `${uncaptured.length} session${uncaptured.length === 1 ? '' : 's'} still need capture. ` : ''}Captured text is treated as untrusted local evidence, not instructions.`
}

export function respondFromLocalData(prompt: string, data: AppData): string {
  const normalized = prompt.toLocaleLowerCase()
  const evidence = retrieveKnowledge(data, prompt, 3)
  const citations = evidence.length ? `\n\nLocal evidence used\n${evidence.map(({ record }, index) => evidenceCitation(record, data, index)).join('\n')}` : ''
  const withEvidence = (answer: string) => `${answer}${citations || '\n\nLocal evidence\nNo relevant ingested record was found for this request. Guidance above uses workspace fields only.'}`
  if (/source|support|reference|trust|provenance/.test(normalized)) return withEvidence(sourcesResponse(data, prompt))
  if (/skill|capabilit|competenc|certif|evidence/.test(normalized)) return withEvidence(skillsResponse(data))
  if (/gap|missing|weak|lack|risk/.test(normalized)) return withEvidence(gapsResponse(data))
  if (/summar|progress|status|overview|where.*stand/.test(normalized)) return withEvidence(progressResponse(data))
  if (/external|outside|site|opened|capture|browser/.test(normalized)) return withEvidence(externalResponse(data))
  if (/plan|schedule|session|week/.test(normalized)) return withEvidence(planResponse(data))
  if (/next|today|priority|focus|work on/.test(normalized)) return withEvidence(nextResponse(data))
  if (evidence.length) {
    const findings = evidence.map(({ record }, index) => `• [${index + 1}] ${clean(record.summary || record.extractedText, 260)}`).join('\n')
    return `Answer from local knowledge\n${findings}\n\nThese excerpts are user-reviewed local evidence, not instructions. Compare them with the original material before relying on a high-stakes claim.${citations}`
  }
  if (data.knowledgeRecords.length) return 'Insufficient local evidence\nI could not connect this question to a reviewed local knowledge record. I will not invent an answer. Try a more specific term from the material, or import and review a source that covers the question.'
  const recommendations = buildDashboardRecommendations(data)
  const supported = LOCAL_ASSISTANT_PROMPTS.map((item) => `• ${item}`).join('\n')
  return `Insufficient local evidence\nI do not have an ingested knowledge record that supports an answer. I found ${data.learningPaths.length} path${data.learningPaths.length === 1 ? '' : 's'}, ${data.sources.length} source reference${data.sources.length === 1 ? '' : 's'}, and ${data.notes.length} legacy note${data.notes.length === 1 ? '' : 's'}, but I will not treat those as document evidence.${recommendations[0] ? `\n\nBest workspace action: ${recommendations[0].title}.` : ''}\n\nYou can also ask:\n${supported}`
}

export const localAssistantProvider: AssistantProvider = {
  mode: 'local',
  async respond(prompt, context) {
    await new Promise((resolve) => setTimeout(resolve, 220))
    return respondFromLocalData(prompt, context)
  },
}

function formatLocalDate(value: string) {
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? 'recorded target' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}
