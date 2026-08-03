/// <reference types="vite/client" />

import type { AppData, AppMeta, DiagnosticSummaryResult, ExternalOperationResult, ExternalWorkBundle, IntakeFileResult, ProviderCompletionRequest, ProviderCompletionResult, ProviderStatus, WorkspaceResetResult } from './types'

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
    }
  }
}

export {}
