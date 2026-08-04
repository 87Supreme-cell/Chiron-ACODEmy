export type ViewId = 'home' | 'paths' | 'external' | 'sources' | 'knowledge' | 'certifications' | 'assistant' | 'settings'
export type RecordKind = 'path' | 'source' | 'note' | 'certification'
export type ExternalSiteCategory = 'course' | 'ai' | 'code' | 'video' | 'documentation' | 'community' | 'other'

export interface Profile { id: string; name: string; focus: string; createdAt: string }
export interface LearningPath { id: string; title: string; goal: string; status: 'active' | 'paused' | 'complete'; progress: number; nextAction: string; targetDate: string; createdAt: string }
export interface Source { id: string; title: string; sourceType: 'website' | 'document'; location: string; trust: 'verified' | 'review' | 'unverified'; summary: string; createdAt: string }
export interface Note { id: string; title: string; kind: 'note' | 'summary'; body: string; tags: string[]; sourceId: string; createdAt: string }
export type KnowledgeSourceType = 'pdf' | 'text' | 'markdown' | 'pasted-note' | 'pasted-course' | 'pasted-website' | 'certificate-image'
export type KnowledgeStatus = 'processed' | 'needs-review' | 'unsupported'
export interface ManagedKnowledgeFile { managedId: string; name: string; extension: string; sizeBytes: number; mimeType: string }
export interface KnowledgeRecord {
  id: string
  title: string
  sourceType: KnowledgeSourceType
  originalFile: ManagedKnowledgeFile | null
  extractedText: string
  summary: string
  learningPathId: string
  certificationId: string
  skills: string[]
  addedAt: string
  status: KnowledgeStatus
}
export interface Certification { id: string; title: string; issuer: string; status: 'planned' | 'in-progress' | 'earned'; skill: string; evidence: string; earnedDate: string; createdAt: string }
export interface ExternalFileReference { name: string; path: string; size: number }
export interface ExternalSite {
  id: string
  name: string
  url: string
  category: ExternalSiteCategory
  learningPathId: string
  loginRequired: boolean
  notes: string
  lastOpenedAt: string
  createdAt: string
  updatedAt: string
}
export interface ExternalSession {
  id: string
  siteId: string
  siteName: string
  learningPathId: string
  openedAt: string
  status: 'uncaptured' | 'captured'
  capturedAt: string
  notes: string
  summary: string
  sourceLinks: string[]
  fileReferences: ExternalFileReference[]
  skillsPracticed: string[]
  nextAction: string
  progressBefore: number
  progressAfter: number
  certificationId: string
  captureArtifacts: string[]
}
export interface AssistantMessage { id: string; role: 'user' | 'assistant'; content: string; createdAt: string }
export interface AppSettings {
  providerMode: 'local' | 'live'
  localOnly: boolean
  providerBaseUrl: string
  providerModel: string
  providerContextConsentVersion: number
  showAssistant: boolean
}
export interface AppData {
  version: number
  workspaceMode: 'personal' | 'demo'
  onboardingCompleted: boolean
  walkthroughDismissed: boolean
  profile: Profile | null
  learningPaths: LearningPath[]
  sources: Source[]
  notes: Note[]
  knowledgeRecords: KnowledgeRecord[]
  certifications: Certification[]
  externalSites: ExternalSite[]
  externalSessions: ExternalSession[]
  assistantMessages: AssistantMessage[]
  settings: AppSettings
  updatedAt: string
}
export interface AppMeta { version: string; buildId: string; releaseTag: string; sourceCommit: string; workingTreeDirty: boolean; architecture: string; dataPath: string; platform: string }

export interface DiagnosticSummaryResult {
  ok: boolean
  summary?: string
  message?: string
  errorCode?: string
}

export interface ProviderStatus {
  state: 'unconfigured' | 'ready' | 'error'
  hasKey: boolean
  secureStorageAvailable: boolean
  errorCode?: string
  message: string
}

export interface ProviderCompletionRequest {
  baseUrl: string
  model: string
  prompt: string
  context: ProviderContext
}

export interface ProviderCompletionResult {
  ok: boolean
  content?: string
  errorCode?: string
  message?: string
}

export interface ExternalOperationResult {
  ok: boolean
  message?: string
  errorCode?: string
  openedAt?: string
  files?: ExternalFileReference[]
  bundle?: ExternalWorkBundle
}

export interface IntakeFileResult {
  ok: boolean
  file?: { name: string; format: 'text' | 'markdown' | 'json' | 'csv'; content: string }
  message?: string
  errorCode?: string
}

export interface KnowledgeFileCandidate {
  stagingToken: string
  name: string
  extension: string
  sizeBytes: number
  mimeType: string
  sourceType: 'pdf' | 'text' | 'markdown' | 'certificate-image'
  extractedText: string
  pageCount: number
  status: KnowledgeStatus
}
export interface KnowledgeFileResult {
  ok: boolean
  candidate?: KnowledgeFileCandidate
  managedId?: string
  message?: string
  errorCode?: string
}

export interface WorkspaceResetResult {
  ok: boolean
  data?: AppData
  message?: string
  errorCode?: string
}

export interface ExternalWorkBundle {
  schema: 'chiron-external-work'
  version: 1
  exportedAt: string
  sites: ExternalSite[]
  sessions: ExternalSession[]
}

export interface ProviderContextRecord {
  type: 'learning_path' | 'source' | 'knowledge' | 'skill_evidence' | 'external_session'
  title: string
  provenance: string
  content: string
}

export interface ProviderContext {
  schemaVersion: 1
  notice: string
  records: ProviderContextRecord[]
  omittedCounts: {
    learningPaths: number
    sources: number
    notes: number
    knowledgeRecords: number
    certifications: number
    externalSessions: number
  }
}
