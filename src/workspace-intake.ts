import { createEmptyData } from './data'
import type { AppData, Certification, ExternalSite, LearningPath, Note, Profile, Source } from './types'

export type IntakeSaveMode = 'keep' | 'merge' | 'replace'
export type IntakeFormat = 'text' | 'markdown' | 'json' | 'csv'
export type IntakeRecord =
  | { kind: 'path'; id: string; origin: string; title: string; goal: string; status: LearningPath['status']; progress: number; nextAction: string; targetDate: string }
  | { kind: 'source'; id: string; origin: string; title: string; sourceType: Source['sourceType']; location: string; trust: Source['trust']; summary: string }
  | { kind: 'note'; id: string; origin: string; title: string; noteKind: Note['kind']; body: string; tags: string[] }
  | { kind: 'certification'; id: string; origin: string; title: string; issuer: string; status: Certification['status']; skill: string; evidence: string; earnedDate: string }
  | { kind: 'site'; id: string; origin: string; name: string; url: string; category: ExternalSite['category']; notes: string }

export interface GuidedIntake {
  goals: string
  courses: string
  resources: string
  tasks: string
  certifications: string
  skills: string
  deadlines: string
  notes: string
}

export interface IntakeParseResult {
  records: IntakeRecord[]
  duplicates: string[]
  rejected: string[]
  warnings: string[]
}

type ParsedItem = { category: keyof GuidedIntake; value: string; detail?: string }
type IdFactory = () => string

const MAX_RECORDS = 250
const MAX_LINE = 2_000
const categoryAliases: Record<string, keyof GuidedIntake> = {
  goal: 'goals', goals: 'goals', learning: 'goals',
  course: 'courses', courses: 'courses', platform: 'courses', platforms: 'courses',
  resource: 'resources', resources: 'resources', website: 'resources', websites: 'resources', link: 'resources', links: 'resources', source: 'resources', sources: 'resources',
  task: 'tasks', tasks: 'tasks', project: 'tasks', projects: 'tasks',
  certification: 'certifications', certifications: 'certifications', certificate: 'certifications', credentials: 'certifications',
  skill: 'skills', skills: 'skills',
  deadline: 'deadlines', deadlines: 'deadlines', due: 'deadlines',
  note: 'notes', notes: 'notes', summary: 'notes', summaries: 'notes',
}

const clean = (value: unknown, max = MAX_LINE) => typeof value === 'string'
  ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, max)
  : ''

const normalizedName = (value: string) => value.toLocaleLowerCase().normalize('NFKD').replace(/^course:\s*/i, '').replace(/^build\s+/i, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const secretPattern = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bauthorization\s*:\s*bearer\s+\S+|\b(?:api[_ -]?key|access[_ -]?token|refresh[_ -]?token|session[_ -]?token|password|passwd|cookie)\s*[:=]\s*\S+|\b(?:sk-[a-z0-9_-]{12,}|gh[pousr]_[a-z0-9]{12,}|AKIA[0-9A-Z]{12,})/i

export function containsRecognizableSecret(value: string) {
  return secretPattern.test(value)
}

export function canonicalHttpsUrl(value: string) {
  const candidate = clean(value, 2_048)
  if (!candidate) throw new Error('invalid_url')
  let parsed: URL
  try { parsed = new URL(candidate) } catch { throw new Error('invalid_url') }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !parsed.hostname) throw new Error('invalid_url')
  parsed.hash = ''
  if (parsed.pathname === '/') parsed.pathname = ''
  return parsed.toString()
}

function lines(value: string) {
  return value.split(/\r?\n/).map((line) => clean(line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))).filter(Boolean)
}

function parseDateAndTitle(value: string) {
  const match = value.match(/(?:^|\s)(\d{4}-\d{2}-\d{2})(?:\s*[|,:—-]\s*|\s+)(.+)$/) ?? value.match(/^(.+?)\s*[|,:—-]\s*(\d{4}-\d{2}-\d{2})$/)
  if (!match) return null
  const date = /^\d{4}/.test(match[1]) ? match[1] : match[2]
  const title = clean(/^\d{4}/.test(match[1]) ? match[2] : match[1], 160)
  if (!title || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) return null
  return { title, date }
}

function parseDelimited(value: string, delimiter: string) {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    if (char === '"' && quoted && value[index + 1] === '"') { field += '"'; index += 1 }
    else if (char === '"') quoted = !quoted
    else if (char === delimiter && !quoted) { row.push(clean(field)); field = '' }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && value[index + 1] === '\n') index += 1
      row.push(clean(field)); field = ''
      if (row.some(Boolean)) rows.push(row)
      row = []
    } else field += char
  }
  row.push(clean(field))
  if (row.some(Boolean)) rows.push(row)
  return rows
}

function itemsFromCsv(value: string): ParsedItem[] {
  const rows = parseDelimited(value, ',')
  if (!rows.length) return []
  const headers = rows[0].map((header) => normalizedName(header))
  const typeIndex = headers.findIndex((header) => ['type', 'category', 'kind'].includes(header))
  const valueIndex = headers.findIndex((header) => ['value', 'title', 'name', 'content', 'url'].includes(header))
  const detailIndex = headers.findIndex((header) => ['detail', 'description', 'goal', 'notes', 'status', 'issuer'].includes(header))
  if (typeIndex < 0 || valueIndex < 0) return rows.map((row) => ({ category: 'notes', value: row.join(' · ') }))
  return rows.slice(1).flatMap((row) => {
    const category = categoryAliases[normalizedName(row[typeIndex] ?? '')]
    const itemValue = clean(row[valueIndex])
    return category && itemValue ? [{ category, value: itemValue, detail: clean(row[detailIndex]) }] : []
  })
}

function itemsFromJson(value: string): ParsedItem[] {
  let candidate: unknown
  try { candidate = JSON.parse(value) } catch { return [] }
  if (!candidate || typeof candidate !== 'object') return []
  const object = Array.isArray(candidate) ? { notes: candidate } : candidate as Record<string, unknown>
  const items: ParsedItem[] = []
  for (const [key, raw] of Object.entries(object)) {
    const category = categoryAliases[normalizedName(key)]
    if (!category || !Array.isArray(raw)) continue
    for (const entry of raw) {
      if (typeof entry === 'string') items.push({ category, value: clean(entry) })
      else if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const record = entry as Record<string, unknown>
        const title = clean(record.title ?? record.name)
        const url = clean(record.url)
        const itemValue = category === 'resources' && url ? `${url}${title ? ` | ${title}` : ''}` : clean(record.value ?? record.title ?? record.name ?? record.url ?? record.content)
        const detail = clean(record.detail ?? record.description ?? record.goal ?? record.notes ?? record.issuer)
        if (itemValue) items.push({ category, value: itemValue, detail })
      }
    }
  }
  return items
}

function itemsFromText(value: string): ParsedItem[] {
  const items: ParsedItem[] = []
  let heading: keyof GuidedIntake | null = null
  for (const rawLine of value.split(/\r?\n/)) {
    const raw = clean(rawLine)
    if (!raw) continue
    const headingMatch = raw.match(/^#{1,6}\s+(.+)$/)
    if (headingMatch) { heading = categoryAliases[normalizedName(headingMatch[1])] ?? null; continue }
    const stripped = clean(raw.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))
    const prefix = stripped.match(/^([\p{L} ]{2,24}):\s*(.+)$/u)
    const prefixedCategory = prefix ? categoryAliases[normalizedName(prefix[1])] : undefined
    if (prefixedCategory) items.push({ category: prefixedCategory, value: clean(prefix![2]) })
    else if (heading) items.push({ category: heading, value: stripped })
    else if (/^https?:\/\//i.test(stripped)) items.push({ category: 'resources', value: stripped })
    else items.push({ category: 'notes', value: stripped })
  }
  return items
}

function toItems(guided: GuidedIntake, bulkText: string, format: IntakeFormat): ParsedItem[] {
  const guidedItems = (Object.keys(guided) as (keyof GuidedIntake)[]).reduce<ParsedItem[]>((items, category) => {
    const next = category === 'notes'
      ? guided[category].split(/\n\s*\n/).map((value): ParsedItem => ({ category, value: clean(value, 10_000) })).filter((item) => item.value)
      : lines(guided[category]).map((value): ParsedItem => ({ category, value }))
    return [...items, ...next]
  }, [])
  const imported = format === 'json' ? itemsFromJson(bulkText) : format === 'csv' ? itemsFromCsv(bulkText) : itemsFromText(bulkText)
  return [...guidedItems, ...imported].slice(0, MAX_RECORDS)
}

export function parseWorkspaceIntake({ guided, bulkText = '', format = 'text', current, id = () => crypto.randomUUID() }: { guided: GuidedIntake; bulkText?: string; format?: IntakeFormat; current: AppData; id?: IdFactory }): IntakeParseResult {
  const records: IntakeRecord[] = []
  const duplicates: string[] = []
  const rejected: string[] = []
  const warnings: string[] = []
  const seenPaths = new Set(current.learningPaths.map((item) => normalizedName(item.title)))
  const seenSources = new Set(current.sources.flatMap((item) => {
    try { return [canonicalHttpsUrl(item.location)] } catch { return [] }
  }))
  const seenSites = new Set(current.externalSites.map((item) => canonicalHttpsUrl(item.url)))
  const seenCertifications = new Set(current.certifications.map((item) => normalizedName(item.title)))
  const seenSkills = new Set(current.certifications.map((item) => normalizedName(item.skill)).filter(Boolean))
  const pendingDeadlines: { title: string; date: string }[] = []

  for (const item of toItems(guided, bulkText, format)) {
    if (!item.value) continue
    if (containsRecognizableSecret(`${item.value}\n${item.detail ?? ''}`)) { rejected.push(`Sensitive-looking ${item.category.replace(/s$/, '')} was not staged.`); continue }
    if (item.category === 'deadlines') {
      const deadline = parseDateAndTitle(item.value)
      if (deadline) pendingDeadlines.push(deadline)
      else rejected.push(`Deadline needs YYYY-MM-DD and a title: “${clean(item.value, 90)}”`)
      continue
    }
    if (item.category === 'resources') {
      const parts = item.value.split(/\s*[|—]\s*/)
      const urlCandidate = parts.find((part) => /^https?:\/\//i.test(part)) ?? item.value
      let url: string
      try { url = canonicalHttpsUrl(urlCandidate) } catch { rejected.push(`Only credential-free HTTPS resources are accepted: “${clean(item.value, 90)}”`); continue }
      if (seenSources.has(url) || seenSites.has(url)) { duplicates.push(`Resource already exists: ${url}`); continue }
      seenSources.add(url)
      const host = new URL(url).hostname.replace(/^www\./, '')
      const title = clean(parts.find((part) => part !== urlCandidate) || item.detail || host, 160)
      records.push({ kind: 'source', id: id(), origin: 'resource', title, sourceType: 'website', location: url, trust: 'unverified', summary: clean(item.detail || `Imported local reference from ${host}. Review provenance before relying on it.`, 1_000) })
      continue
    }
    if (item.category === 'certifications') {
      const parts = item.value.split(/\s*[|—]\s*/)
      const title = clean(parts[0], 160)
      const key = normalizedName(title)
      if (!key) continue
      if (seenCertifications.has(key)) { duplicates.push(`Certification already exists: ${title}`); continue }
      seenCertifications.add(key)
      const statusText = `${parts[1] ?? ''} ${item.detail ?? ''}`.toLowerCase()
      const status: Certification['status'] = /earned|held|complete/.test(statusText) ? 'earned' : /progress|current|active/.test(statusText) ? 'in-progress' : 'planned'
      records.push({ kind: 'certification', id: id(), origin: 'certification', title, issuer: clean(parts[2] || item.detail, 160), status, skill: '', evidence: '', earnedDate: '' })
      continue
    }
    if (item.category === 'skills') {
      const skill = clean(item.value, 240)
      const key = normalizedName(skill)
      if (!key) continue
      if (seenSkills.has(key)) { duplicates.push(`Skill already exists: ${skill}`); continue }
      seenSkills.add(key)
      records.push({ kind: 'certification', id: id(), origin: 'skill', title: `Build ${skill}`.slice(0, 160), issuer: 'Personal development goal', status: 'planned', skill, evidence: '', earnedDate: '' })
      continue
    }
    if (item.category === 'notes') {
      const body = clean(item.value, 10_000)
      const [first, ...rest] = body.split(/\r?\n/)
      const title = clean(rest.length ? first.replace(/^#+\s*/, '') : `Imported note ${records.filter((record) => record.kind === 'note').length + 1}`, 160)
      records.push({ kind: 'note', id: id(), origin: 'note', title, noteKind: /summary/i.test(item.detail ?? '') ? 'summary' : 'note', body: rest.length ? clean(rest.join('\n'), 10_000) : body, tags: ['intake'] })
      continue
    }

    const title = clean(item.value, 120)
    const key = normalizedName(title)
    if (!key) continue
    if (seenPaths.has(key)) { duplicates.push(`${item.category === 'courses' ? 'Course' : 'Learning path'} already exists: ${title}`); continue }
    seenPaths.add(key)
    const isTask = item.category === 'tasks'
    const isCourse = item.category === 'courses'
    records.push({
      kind: 'path', id: id(), origin: isTask ? 'task/project' : isCourse ? 'course/platform' : 'learning goal', title,
      goal: clean(item.detail || (isTask ? `Complete ${title}.` : isCourse ? `Make measurable progress in ${title}.` : title), 500),
      status: 'active', progress: 0,
      nextAction: isTask ? title : isCourse ? `Continue ${title}`.slice(0, 240) : `Define the first concrete step for ${title}`.slice(0, 240),
      targetDate: '',
    })
  }

  for (const deadline of pendingDeadlines) {
    const match = records.find((record): record is Extract<IntakeRecord, { kind: 'path' }> => record.kind === 'path' && (normalizedName(record.title).includes(normalizedName(deadline.title)) || normalizedName(deadline.title).includes(normalizedName(record.title))))
      ?? current.learningPaths.find((path) => normalizedName(path.title) === normalizedName(deadline.title))
    if (match && 'kind' in match) match.targetDate = deadline.date
    else if (match) warnings.push(`Existing path “${match.title}” already exists; set its deadline manually after merging.`)
    else {
      const key = normalizedName(deadline.title)
      if (!seenPaths.has(key)) {
        seenPaths.add(key)
        records.push({ kind: 'path', id: id(), origin: 'deadline', title: deadline.title, goal: `Complete ${deadline.title} by ${deadline.date}.`, status: 'active', progress: 0, nextAction: `Define the first step for ${deadline.title}`.slice(0, 240), targetDate: deadline.date })
      }
    }
  }

  if (toItems(guided, bulkText, format).length >= MAX_RECORDS) warnings.push(`Only the first ${MAX_RECORDS} intake items were staged.`)
  if (records.some((record) => record.kind === 'note')) warnings.push('Imported text is stored as untrusted operator data. Review it before any live-provider request.')
  return { records, duplicates: [...new Set(duplicates)], rejected: [...new Set(rejected)], warnings: [...new Set(warnings)] }
}

export function materializeWorkspaceIntake({ current, profile, records, mode, timestamp = new Date() }: { current: AppData; profile: Profile; records: IntakeRecord[]; mode: IntakeSaveMode; timestamp?: Date }): AppData {
  if (mode === 'keep') return current
  const base = mode === 'merge' ? current : {
    ...createEmptyData(),
    settings: {
      ...createEmptyData().settings,
      providerBaseUrl: current.settings.providerBaseUrl,
      providerModel: current.settings.providerModel,
      showAssistant: current.settings.showAssistant,
    },
  }
  const createdAt = timestamp.toISOString()
  const additions = {
    learningPaths: records.filter((record): record is Extract<IntakeRecord, { kind: 'path' }> => record.kind === 'path').map(({ id, title, goal, status, progress, nextAction, targetDate }) => ({ id, title, goal, status, progress, nextAction, targetDate, createdAt })),
    sources: records.filter((record): record is Extract<IntakeRecord, { kind: 'source' }> => record.kind === 'source').map(({ id, title, sourceType, location, trust, summary }) => ({ id, title, sourceType, location, trust, summary, createdAt })),
    notes: records.filter((record): record is Extract<IntakeRecord, { kind: 'note' }> => record.kind === 'note').map(({ id, title, noteKind, body, tags }) => ({ id, title, kind: noteKind, body, tags, sourceId: '', createdAt })),
    certifications: records.filter((record): record is Extract<IntakeRecord, { kind: 'certification' }> => record.kind === 'certification').map(({ id, title, issuer, status, skill, evidence, earnedDate }) => ({ id, title, issuer, status, skill, evidence, earnedDate, createdAt })),
    externalSites: records.filter((record): record is Extract<IntakeRecord, { kind: 'site' }> => record.kind === 'site').map(({ id, name, url, category, notes }) => ({ id, name, url, category, learningPathId: '', loginRequired: false, notes, lastOpenedAt: '', createdAt, updatedAt: createdAt })),
  }
  return {
    ...base,
    version: 4,
    workspaceMode: mode === 'merge' ? current.workspaceMode : 'personal',
    onboardingCompleted: true,
    walkthroughDismissed: false,
    profile,
    learningPaths: [...additions.learningPaths, ...base.learningPaths],
    sources: [...additions.sources, ...base.sources],
    notes: [...additions.notes, ...base.notes],
    certifications: [...additions.certifications, ...base.certifications],
    externalSites: [...additions.externalSites, ...base.externalSites],
    settings: mode === 'replace' ? { ...base.settings, providerMode: 'local', localOnly: true, providerContextConsentVersion: 0 } : base.settings,
    updatedAt: createdAt,
  }
}

export const emptyGuidedIntake = (): GuidedIntake => ({ goals: '', courses: '', resources: '', tasks: '', certifications: '', skills: '', deadlines: '', notes: '' })

export function validateReviewedIntake(records: IntakeRecord[], current: AppData, mode: IntakeSaveMode) {
  const errors: string[] = []
  const seenPaths = new Set((mode === 'merge' ? current.learningPaths : []).map((item) => normalizedName(item.title)))
  const seenUrls = new Set((mode === 'merge' ? [...current.sources.map((item) => item.location), ...current.externalSites.map((item) => item.url)] : []).flatMap((value) => { try { return [canonicalHttpsUrl(value)] } catch { return [] } }))
  const seenCertifications = new Set((mode === 'merge' ? current.certifications : []).map((item) => normalizedName(item.title)))
  const seenSkills = new Set((mode === 'merge' ? current.certifications : []).map((item) => normalizedName(item.skill)).filter(Boolean))
  for (const record of records) {
    const values = Object.values(record).flat().map(String).join('\n')
    if (containsRecognizableSecret(values)) { errors.push(`“${record.kind === 'site' ? record.name : record.title}” contains sensitive-looking content.`); continue }
    if (record.kind === 'path') {
      const key = normalizedName(record.title)
      if (!key) errors.push('Every learning path needs a title.')
      else if (seenPaths.has(key)) errors.push(`Duplicate learning path: ${record.title}`)
      else seenPaths.add(key)
    } else if (record.kind === 'source' || record.kind === 'site') {
      let url = ''
      try { url = canonicalHttpsUrl(record.kind === 'source' ? record.location : record.url) } catch { errors.push(`“${record.kind === 'source' ? record.title : record.name}” needs a credential-free HTTPS URL.`) }
      if (url && seenUrls.has(url)) errors.push(`Duplicate resource: ${url}`)
      else if (url) seenUrls.add(url)
    } else if (record.kind === 'certification') {
      const title = normalizedName(record.title)
      const skill = normalizedName(record.skill)
      if (!title) errors.push('Every skill or certification needs a title.')
      else if (seenCertifications.has(title)) errors.push(`Duplicate certification: ${record.title}`)
      else seenCertifications.add(title)
      if (skill && seenSkills.has(skill)) errors.push(`Duplicate skill: ${record.skill}`)
      else if (skill) seenSkills.add(skill)
    } else if (!record.title.trim() || !record.body.trim()) errors.push('Every knowledge record needs a title and content.')
  }
  return [...new Set(errors)]
}
