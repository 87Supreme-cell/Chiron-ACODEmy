const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('chiron', Object.freeze({
  loadWorkspace: () => ipcRenderer.invoke('workspace:load'),
  saveWorkspace: (data) => ipcRenderer.invoke('workspace:save', data),
  getAppMeta: () => ipcRenderer.invoke('app:meta'),
}))
