import type { AppData, KnowledgeFileCandidate, KnowledgeRecord, KnowledgeSourceType, KnowledgeStatus } from './types'

const STOP_WORDS = new Set(['about', 'after', 'also', 'and', 'are', 'course', 'document', 'for', 'from', 'have', 'into', 'learning', 'note', 'should', 'that', 'the', 'this', 'what', 'when', 'where', 'which', 'with', 'your'])
const SENSITIVE_PATTERNS = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i,
  /\b(?:api[_ -]?key|access[_ -]?token|refresh[_ -]?token|session[_ -]?(?:token|cookie)|password|passwd)\b\s*[:=]\s*\S+/i,
  /\bbearer\s+[a-z0-9._~+\/-]{12,}/i,
  /\bsk-[a-z0-9_-]{16,}/i,
]

const clean = (value: string, limit: number) => {
  const normalized = value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return normalized.length > limit ? `${normalized.slice(0, limit - 1).trimEnd()}…` : normalized
}

const tokens = (value: string) => Array.from(new Set(value.toLocaleLowerCase().normalize('NFKD').match(/[\p{L}\p{N}]{3,}/gu)?.filter((token) => !STOP_WORDS.has(token)) ?? []))

export function summarizeKnowledge(value: string, limit = 360) {
  const normalized = clean(value, 4_000)
  if (!normalized) return ''
  const sentences = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [normalized]
  const chosen: string[] = []
  for (const sentence of sentences) {
    const candidate = [...chosen, sentence.trim()].join(' ')
    if (candidate.length > limit && chosen.length) break
    chosen.push(sentence.trim())
    if (chosen.length === 2) break
  }
  return clean(chosen.join(' '), limit)
}

export function titleFromKnowledge(value: string, fallback: string) {
  const firstLine = value.split(/\r?\n/).map((line) => line.replace(/^#{1,6}\s*/, '').trim()).find(Boolean)
  return clean(firstLine || fallback, 160)
}

export function normalizeSkills(value: string | string[]) {
  const items = Array.isArray(value) ? value : value.split(',')
  return Array.from(new Map(items.map((item) => clean(item, 100)).filter(Boolean).map((item) => [item.toLocaleLowerCase(), item])).values()).slice(0, 30)
}

export function containsSensitiveContent(value: string) {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(value))
}

export function knowledgeDraftFromFile(candidate: KnowledgeFileCandidate, timestamp = new Date().toISOString()): Omit<KnowledgeRecord, 'id'> & { stagingToken: string } {
  const fallback = candidate.name.replace(/\.[^.]+$/, '')
  return {
    stagingToken: candidate.stagingToken,
    title: titleFromKnowledge(candidate.extractedText, fallback),
    sourceType: candidate.sourceType,
    originalFile: { managedId: '', name: candidate.name, extension: candidate.extension, sizeBytes: candidate.sizeBytes, mimeType: candidate.mimeType },
    extractedText: candidate.extractedText,
    summary: candidate.extractedText ? summarizeKnowledge(candidate.extractedText) : candidate.sourceType === 'certificate-image' ? `Certificate image ${candidate.name}; text extraction is not available.` : '',
    learningPathId: '',
    certificationId: '',
    skills: [],
    addedAt: timestamp,
    status: candidate.status,
  }
}

export function knowledgeDraftFromPaste(sourceType: Extract<KnowledgeSourceType, 'pasted-note' | 'pasted-course' | 'pasted-website'>, content: string, timestamp = new Date().toISOString()): Omit<KnowledgeRecord, 'id'> {
  const text = content.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').slice(0, 120_000).trim()
  return {
    title: titleFromKnowledge(text, 'Pasted learning material'),
    sourceType,
    originalFile: null,
    extractedText: text,
    summary: summarizeKnowledge(text),
    learningPathId: '',
    certificationId: '',
    skills: [],
    addedAt: timestamp,
    status: text ? 'processed' : 'unsupported',
  }
}

function recordScore(record: KnowledgeRecord, queryTokens: string[], data: AppData) {
  const path = data.learningPaths.find((item) => item.id === record.learningPathId)
  const certification = data.certifications.find((item) => item.id === record.certificationId)
  const fields = tokens(`${record.title} ${record.summary} ${record.extractedText.slice(0, 20_000)} ${record.skills.join(' ')} ${path?.title ?? ''} ${certification?.title ?? ''} ${certification?.skill ?? ''}`)
  const overlap = queryTokens.filter((token) => fields.some((candidate) => candidate.includes(token) || token.includes(candidate))).length
  return overlap * 10 + (record.status === 'processed' ? 2 : 0) + (record.certificationId ? 1 : 0)
}

export function retrieveKnowledge(data: AppData, query: string, limit = 3) {
  const queryTokens = tokens(query)
  if (!queryTokens.length) return []
  return data.knowledgeRecords
    .filter((record) => record.status !== 'unsupported' && (record.extractedText.trim() || record.summary.trim()) && !containsSensitiveContent(`${record.title}\n${record.summary}\n${record.extractedText}`))
    .map((record) => ({ record, score: recordScore(record, queryTokens, data) }))
    .filter((entry) => entry.score >= 10)
    .sort((a, b) => b.score - a.score || b.record.addedAt.localeCompare(a.record.addedAt))
    .slice(0, limit)
}

export function evidenceCitation(record: KnowledgeRecord, data: AppData, index: number) {
  const path = data.learningPaths.find((item) => item.id === record.learningPathId)?.title
  const certification = data.certifications.find((item) => item.id === record.certificationId)?.title
  const links = [path && `path: ${path}`, certification && `certification: ${certification}`].filter(Boolean).join('; ')
  return `[${index + 1}] ${clean(record.title, 100)} — ${record.sourceType}${links ? `; ${links}` : ''}; added ${record.addedAt.slice(0, 10)}`
}

export function knowledgeStatusForContent(sourceType: KnowledgeSourceType, text: string): KnowledgeStatus {
  if (sourceType === 'certificate-image') return 'needs-review'
  return text.trim() ? 'processed' : 'unsupported'
}
