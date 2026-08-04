import type { AppData, DiagnosticSummaryResult, ExternalOperationResult, ExternalWorkBundle, IntakeFileResult, KnowledgeFileResult, ProviderCompletionRequest, ProviderCompletionResult, ProviderStatus, WorkspaceResetResult } from './types'

export const createEmptyData = (): AppData => ({
  version: 4,
  workspaceMode: 'personal',
  onboardingCompleted: false,
  walkthroughDismissed: false,
  profile: null,
  learningPaths: [],
  sources: [],
  notes: [],
  knowledgeRecords: [],
  certifications: [],
  externalSites: [],
  externalSessions: [],
  assistantMessages: [],
  settings: {
    providerMode: 'local',
    localOnly: true,
    providerBaseUrl: 'https://api.openai.com/v1',
    providerModel: 'gpt-4o-mini',
    providerContextConsentVersion: 0,
    showAssistant: true,
  },
  updatedAt: new Date().toISOString(),
})

const BROWSER_STORAGE_KEY = 'chiron-acodemy-workspace-v1'

export const workspaceRepository = {
  async load(): Promise<AppData> {
    if (window.chiron) return window.chiron.loadWorkspace()
    const value = localStorage.getItem(BROWSER_STORAGE_KEY)
    return value ? JSON.parse(value) : createEmptyData()
  },
  async save(data: AppData): Promise<AppData> {
    if (window.chiron) return window.chiron.saveWorkspace(data)
    const next = { ...data, updatedAt: new Date().toISOString() }
    localStorage.setItem(BROWSER_STORAGE_KEY, JSON.stringify(next))
    return next
  },
  async reset(): Promise<WorkspaceResetResult> {
    if (window.chiron) return window.chiron.resetWorkspace()
    localStorage.removeItem(BROWSER_STORAGE_KEY)
    return { ok: true, data: createEmptyData() }
  },
  async meta() {
    if (window.chiron) return window.chiron.getAppMeta()
    return { version: 'browser-preview', buildId: 'browser-preview', releaseTag: 'browser-preview', sourceCommit: 'uncommitted', workingTreeDirty: true, architecture: 'browser', dataPath: 'Browser preview storage', platform: 'browser' }
  },
  async copyDiagnosticSummary(): Promise<DiagnosticSummaryResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Diagnostic copy is available in the desktop app.' }
    return window.chiron.copyDiagnosticSummary()
  },
  async providerStatus(): Promise<ProviderStatus> {
    if (window.chiron) return window.chiron.getProviderStatus()
    return { state: 'unconfigured' as const, hasKey: false, secureStorageAvailable: false, message: 'Secure provider storage is available in the desktop app.' }
  },
  async saveProviderKey(key: string): Promise<ProviderCompletionResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Provider keys can only be saved in the desktop app.' }
    return window.chiron.saveProviderKey(key)
  },
  async deleteProviderKey(): Promise<ProviderCompletionResult> {
    if (!window.chiron) return { ok: true }
    return window.chiron.deleteProviderKey()
  },
  async completeWithProvider(request: ProviderCompletionRequest): Promise<ProviderCompletionResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Live providers are available in the desktop app.' }
    return window.chiron.completeWithProvider(request)
  },
  async openExternalSite(url: string): Promise<ExternalOperationResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'External sites open through the desktop app.' }
    return window.chiron.openExternalSite(url)
  },
  async chooseExternalFiles(): Promise<ExternalOperationResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Local file references are available in the desktop app.' }
    return window.chiron.chooseExternalFiles()
  },
  async exportExternalWork(bundle: ExternalWorkBundle): Promise<ExternalOperationResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'External-work export is available in the desktop app.' }
    return window.chiron.exportExternalWork(bundle)
  },
  async importExternalWork(): Promise<ExternalOperationResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'External-work import is available in the desktop app.' }
    return window.chiron.importExternalWork()
  },
  async chooseIntakeFile(): Promise<IntakeFileResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Local file intake is available in the desktop app.' }
    return window.chiron.chooseIntakeFile()
  },
  async chooseKnowledgeFile(): Promise<KnowledgeFileResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Managed file import is available in the desktop app. Pasted content remains available here.' }
    return window.chiron.chooseKnowledgeFile()
  },
  async finalizeKnowledgeFile(stagingToken: string): Promise<KnowledgeFileResult> {
    if (!window.chiron) return { ok: false, errorCode: 'desktop_required', message: 'Managed file storage is available in the desktop app.' }
    return window.chiron.finalizeKnowledgeFile(stagingToken)
  },
  async discardKnowledgeFile(stagingToken: string): Promise<KnowledgeFileResult> {
    if (!window.chiron) return { ok: true }
    return window.chiron.discardKnowledgeFile(stagingToken)
  },
  async deleteKnowledgeFile(managedId: string): Promise<KnowledgeFileResult> {
    if (!window.chiron) return { ok: true }
    return window.chiron.deleteKnowledgeFile(managedId)
  },
}
