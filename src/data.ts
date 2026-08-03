import type { AppData } from './types'

export const createEmptyData = (): AppData => ({
  version: 1,
  profile: null,
  learningPaths: [],
  sources: [],
  notes: [],
  certifications: [],
  assistantMessages: [],
  settings: { providerMode: 'local', showAssistant: true },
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
  async meta() {
    if (window.chiron) return window.chiron.getAppMeta()
    return { version: 'browser-preview', dataPath: 'Browser preview storage', platform: 'browser' }
  },
}
