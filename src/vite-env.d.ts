/// <reference types="vite/client" />

import type { AppData, AppMeta } from './types'

declare global {
  interface Window {
    chiron?: {
      loadWorkspace: () => Promise<AppData>
      saveWorkspace: (data: AppData) => Promise<AppData>
      getAppMeta: () => Promise<AppMeta>
    }
  }
}

export {}
