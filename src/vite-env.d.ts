/// <reference types="vite/client" />

import type { AppData, AppMeta, DiagnosticSummaryResult, ExternalOperationResult, ExternalWorkBundle, IntakeFileResult, KnowledgeFileResult, ProviderCompletionRequest, ProviderCompletionResult, ProviderStatus, WorkspaceResetResult } from './types'

declare global {
  interface Window {
    chiron?: {
      loadWorkspace: () => Promise<AppData>
      saveWorkspace: (data: AppData) => Promise<AppData>
      resetWorkspace: () => Promise<WorkspaceResetResult>
      getAppMeta: () => Promise<AppMeta>
      copyDiagnosticSummary: () => Promise<DiagnosticSummaryResult>
      getProviderStatus: () => Promise<ProviderStatus>
      saveProviderKey: (key: string) => Promise<ProviderCompletionResult>
      deleteProviderKey: () => Promise<ProviderCompletionResult>
      completeWithProvider: (request: ProviderCompletionRequest) => Promise<ProviderCompletionResult>
      openExternalSite: (url: string) => Promise<ExternalOperationResult>
      chooseExternalFiles: () => Promise<ExternalOperationResult>
      exportExternalWork: (bundle: ExternalWorkBundle) => Promise<ExternalOperationResult>
      importExternalWork: () => Promise<ExternalOperationResult>
      chooseIntakeFile: () => Promise<IntakeFileResult>
      chooseKnowledgeFile: () => Promise<KnowledgeFileResult>
      finalizeKnowledgeFile: (stagingToken: string) => Promise<KnowledgeFileResult>
      discardKnowledgeFile: (stagingToken: string) => Promise<KnowledgeFileResult>
      deleteKnowledgeFile: (managedId: string) => Promise<KnowledgeFileResult>
    }
  }
}

export {}
