const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('chiron', Object.freeze({
  loadWorkspace: () => ipcRenderer.invoke('workspace:load'),
  saveWorkspace: (data) => ipcRenderer.invoke('workspace:save', data),
  resetWorkspace: () => ipcRenderer.invoke('workspace:reset'),
  getAppMeta: () => ipcRenderer.invoke('app:meta'),
  copyDiagnosticSummary: () => ipcRenderer.invoke('diagnostics:copy'),
  getProviderStatus: () => ipcRenderer.invoke('provider:status'),
  saveProviderKey: (key) => ipcRenderer.invoke('provider:save-key', key),
  deleteProviderKey: () => ipcRenderer.invoke('provider:delete-key'),
  completeWithProvider: (request) => ipcRenderer.invoke('provider:complete', request),
  openExternalSite: (url) => ipcRenderer.invoke('external:open', url),
  chooseExternalFiles: () => ipcRenderer.invoke('external:choose-files'),
  exportExternalWork: (bundle) => ipcRenderer.invoke('external:export', bundle),
  importExternalWork: () => ipcRenderer.invoke('external:import'),
  chooseIntakeFile: () => ipcRenderer.invoke('intake:choose-file'),
  chooseKnowledgeFile: () => ipcRenderer.invoke('knowledge:choose-file'),
  finalizeKnowledgeFile: (stagingToken) => ipcRenderer.invoke('knowledge:finalize-file', stagingToken),
  discardKnowledgeFile: (stagingToken) => ipcRenderer.invoke('knowledge:discard-file', stagingToken),
  deleteKnowledgeFile: (managedId) => ipcRenderer.invoke('knowledge:delete-file', managedId),
}))
