import type {
  AppData,
  Certification,
  ExternalFileReference,
  ExternalSession,
  ExternalSite,
  ExternalWorkBundle,
  LearningPath,
  Note,
  Source,
} from './types'

const clean = (value: string, limit: number) => value
  .replace(/[\u0000-\u001f\u007f]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, limit)

const cleanMultiline = (value: string, limit: number) => value
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
  .trim()
  .slice(0, limit)

const clampProgress = (value: number) => Math.min(100, Math.max(0, Number.isFinite(value) ? Math.round(value) : 0))

export function validateExternalSiteUrl(value: string) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) return null
  try {
    const parsed = new URL(value.trim())
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function parseCaptureLinks(value: string) {
  const unique = new Set<string>()
  for (const candidate of value.split(/[\n,]/)) {
    const valid = validateExternalSiteUrl(candidate)
    if (valid) unique.add(valid)
    if (unique.size === 10) break
  }
  return [...unique]
}

export function createExternalSession(site: ExternalSite, openedAt: string): ExternalSession {
  return {
    id: crypto.randomUUID(),
    siteId: site.id,
    siteName: site.name,
    learningPathId: site.learningPathId,
    openedAt,
    status: 'uncaptured',
    capturedAt: '',
    notes: '',
    summary: '',
    sourceLinks: [],
    fileReferences: [],
    skillsPracticed: [],
    nextAction: '',
    progressBefore: 0,
    progressAfter: 0,
    certificationId: '',
    captureArtifacts: [],
  }
}

export interface ExternalCaptureInput {
  learningPathId: string
  notes: string
  summary: string
  sourceLinks: string[]
  fileReferences: ExternalFileReference[]
  skillsPracticed: string[]
  nextAction: string
  progressAfter: number
  certificationId: string
  certificationTitle: string
  certificationStatus: Certification['status']
  certificationEvidence: string
}

export function captureExternalSession(
  data: AppData,
  sessionId: string,
  input: ExternalCaptureInput,
  makeId: () => string,
  capturedAt: string,
) {
  const session = data.externalSessions.find((item) => item.id === sessionId)
  if (!session) throw new Error('External session not found.')

  const notesText = cleanMultiline(input.notes, 10_000)
  const summaryText = cleanMultiline(input.summary, 10_000)
  const sourceLinks = [...new Set(input.sourceLinks.map((link) => validateExternalSiteUrl(link)).filter((link): link is string => Boolean(link)))].slice(0, 10)
  const skills = [...new Set(input.skillsPracticed.map((skill) => clean(skill, 80)).filter(Boolean))].slice(0, 12)
  const fileReferences = input.fileReferences.slice(0, 8).map((file) => ({
    name: clean(file.name, 240),
    path: clean(file.path, 2048),
    size: Math.max(0, Math.min(Number.isFinite(file.size) ? Math.round(file.size) : 0, 10_000_000_000)),
  })).filter((file) => file.name)
  const nextAction = clean(input.nextAction, 240)
  const learningPathId = clean(input.learningPathId, 100)
  const path = data.learningPaths.find((item) => item.id === learningPathId)
  const progressBefore = path?.progress ?? 0
  const progressAfter = path ? clampProgress(input.progressAfter) : 0
  const certificationEvidence = cleanMultiline(input.certificationEvidence, 2_000)
  const certificationTitle = clean(input.certificationTitle, 160)

  if (!notesText && !summaryText && !sourceLinks.length && !fileReferences.length && !skills.length && !nextAction && progressAfter === progressBefore && !certificationEvidence && !certificationTitle) {
    throw new Error('Capture at least one result or next action before completing the session.')
  }

  const createdSources: Source[] = sourceLinks.map((link) => {
    const url = new URL(link)
    const pathLabel = url.pathname === '/' ? '' : url.pathname.split('/').filter(Boolean).slice(0, 2).join(' / ')
    return {
      id: makeId(),
      title: clean(`${url.hostname}${pathLabel ? ` — ${pathLabel}` : ''}`, 160),
      sourceType: 'website',
      location: link,
      trust: 'unverified',
      summary: `Captured during an external learning session at ${clean(session.siteName, 100)}. Review the source before relying on it.`,
      createdAt: capturedAt,
    }
  })
  const linkedSourceId = createdSources[0]?.id ?? ''
  const createdNotes: Note[] = []
  if (summaryText) createdNotes.push({ id: makeId(), title: clean(`${session.siteName} session summary`, 160), kind: 'summary', body: summaryText, tags: skills, sourceId: linkedSourceId, createdAt: capturedAt })
  if (notesText) createdNotes.push({ id: makeId(), title: clean(`${session.siteName} session notes`, 160), kind: 'note', body: notesText, tags: skills, sourceId: linkedSourceId, createdAt: capturedAt })

  let certifications = data.certifications
  let certificationId = ''
  const existingCertification = data.certifications.find((item) => item.id === input.certificationId)
  if (existingCertification) {
    certificationId = existingCertification.id
    const evidence = certificationEvidence
      ? [existingCertification.evidence.trim(), certificationEvidence].filter(Boolean).join('\n\n')
      : existingCertification.evidence
    certifications = data.certifications.map((item) => item.id === existingCertification.id ? {
      ...item,
      status: input.certificationStatus,
      skill: item.skill || skills.join(', '),
      evidence: evidence.slice(0, 2_000),
      earnedDate: input.certificationStatus === 'earned' ? item.earnedDate || capturedAt.slice(0, 10) : item.earnedDate,
    } : item)
  } else if (certificationTitle || certificationEvidence) {
    certificationId = makeId()
    certifications = [{
      id: certificationId,
      title: certificationTitle || `${session.siteName} skill evidence`,
      issuer: session.siteName,
      status: input.certificationStatus,
      skill: skills.join(', '),
      evidence: certificationEvidence,
      earnedDate: input.certificationStatus === 'earned' ? capturedAt.slice(0, 10) : '',
      createdAt: capturedAt,
    }, ...certifications]
  }

  const learningPaths: LearningPath[] = path ? data.learningPaths.map((item) => item.id === path.id ? {
    ...item,
    progress: progressAfter,
    status: progressAfter === 100 ? 'complete' : item.status,
    nextAction: nextAction || item.nextAction,
  } : item) : data.learningPaths

  const captureArtifacts = [
    notesText && 'notes',
    summaryText && 'summary',
    sourceLinks.length && `${sourceLinks.length} source link${sourceLinks.length === 1 ? '' : 's'}`,
    fileReferences.length && `${fileReferences.length} file reference${fileReferences.length === 1 ? '' : 's'}`,
    skills.length && `${skills.length} skill tag${skills.length === 1 ? '' : 's'}`,
    path && progressAfter !== progressBefore && 'path progress',
    certificationId && 'skill evidence',
    nextAction && 'next action',
  ].filter((value): value is string => Boolean(value))

  const capturedSession: ExternalSession = {
    ...session,
    learningPathId,
    status: 'captured',
    capturedAt,
    notes: notesText,
    summary: summaryText,
    sourceLinks,
    fileReferences,
    skillsPracticed: skills,
    nextAction,
    progressBefore,
    progressAfter,
    certificationId,
    captureArtifacts,
  }

  return {
    ...data,
    learningPaths,
    sources: [...createdSources, ...data.sources],
    notes: [...createdNotes, ...data.notes],
    certifications,
    externalSessions: data.externalSessions.map((item) => item.id === session.id ? capturedSession : item),
  }
}

export function buildExternalWorkBundle(data: AppData, exportedAt: string): ExternalWorkBundle {
  return {
    schema: 'chiron-external-work',
    version: 1,
    exportedAt,
    sites: data.externalSites,
    sessions: data.externalSessions.map((session) => ({
      ...session,
      fileReferences: session.fileReferences.map((file) => ({ name: file.name, path: '', size: file.size })),
    })),
  }
}

export function mergeExternalWorkBundle(data: AppData, bundle: ExternalWorkBundle) {
  const siteIds = new Set(data.externalSites.map((site) => site.id))
  const sessionIds = new Set(data.externalSessions.map((session) => session.id))
  return {
    ...data,
    externalSites: [...data.externalSites, ...bundle.sites.filter((site) => !siteIds.has(site.id))],
    externalSessions: [...data.externalSessions, ...bundle.sessions.filter((session) => !sessionIds.has(session.id))],
  }
}
