/// <reference types="vite/client" />

import type { AppData, AppMeta, ProviderCompletionRequest, ProviderCompletionResult, ProviderStatus } from './types'

declare global {
  interface Window {
    chiron?: {
      loadWorkspace: () => Promise<AppData>
      saveWorkspace: (data: AppData) => Promise<AppData>
      getAppMeta: () => Promise<AppMeta>
      getProviderStatus: () => Promise<ProviderStatus>
      saveProviderKey: (key: string) => Promise<ProviderCompletionResult>
      deleteProviderKey: () => Promise<ProviderCompletionResult>
      completeWithProvider: (request: ProviderCompletionRequest) => Promise<ProviderCompletionResult>
    }
  }
}

export {}
