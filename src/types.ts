export type ViewId = 'home' | 'paths' | 'sources' | 'knowledge' | 'certifications' | 'assistant' | 'settings'
export type RecordKind = 'path' | 'source' | 'note' | 'certification'

export interface Profile { id: string; name: string; focus: string; createdAt: string }
export interface LearningPath { id: string; title: string; goal: string; status: 'active' | 'paused' | 'complete'; progress: number; nextAction: string; targetDate: string; createdAt: string }
export interface Source { id: string; title: string; sourceType: 'website' | 'document'; location: string; trust: 'verified' | 'review' | 'unverified'; summary: string; createdAt: string }
export interface Note { id: string; title: string; kind: 'note' | 'summary'; body: string; tags: string[]; sourceId: string; createdAt: string }
export interface Certification { id: string; title: string; issuer: string; status: 'planned' | 'in-progress' | 'earned'; skill: string; evidence: string; earnedDate: string; createdAt: string }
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
  profile: Profile | null
  learningPaths: LearningPath[]
  sources: Source[]
  notes: Note[]
  certifications: Certification[]
  assistantMessages: AssistantMessage[]
  settings: AppSettings
  updatedAt: string
}
export interface AppMeta { version: string; dataPath: string; platform: string }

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

export interface ProviderContextRecord {
  type: 'learning_path' | 'source' | 'knowledge' | 'skill_evidence'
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
    certifications: number
  }
}
