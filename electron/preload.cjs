const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('chiron', Object.freeze({
  loadWorkspace: () => ipcRenderer.invoke('workspace:load'),
  saveWorkspace: (data) => ipcRenderer.invoke('workspace:save', data),
  getAppMeta: () => ipcRenderer.invoke('app:meta'),
  getProviderStatus: () => ipcRenderer.invoke('provider:status'),
  saveProviderKey: (key) => ipcRenderer.invoke('provider:save-key', key),
  deleteProviderKey: () => ipcRenderer.invoke('provider:delete-key'),
  completeWithProvider: (request) => ipcRenderer.invoke('provider:complete', request),
}))
