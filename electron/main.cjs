const { app, BrowserWindow, clipboard, dialog, ipcMain, safeStorage, session, shell } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { createProviderService } = require('./provider.cjs')
const { createE2ESafeStorage } = require('./e2e-safe-storage.cjs')
const { createExternalService } = require('./external.cjs')
const { createIntakeFileService } = require('./intake.cjs')
const { createKnowledgeFileService } = require('./knowledge-files.cjs')
const { createJsonStore } = require('./store.cjs')
const { buildDiagnosticSummary } = require('./diagnostics.cjs')
const { buildId, readReleaseIdentity } = require('./release-identity.cjs')

const isE2E = process.env.CHIRON_E2E === '1'
const hasIsolatedE2EData = isE2E && Boolean(process.env.CHIRON_USER_DATA_DIR)
const isDevelopment = !app.isPackaged && !isE2E
let store
let provider
let external
let intakeFiles
let knowledgeFiles

if (hasIsolatedE2EData) {
  app.setPath('userData', path.resolve(process.env.CHIRON_USER_DATA_DIR))
}

function isTrustedSender(event) {
  const url = event.senderFrame?.url || event.sender?.getURL?.() || ''
  const productionUrl = pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).toString()
  return isDevelopment
    ? url === 'http://127.0.0.1:5173/' || url.startsWith('http://127.0.0.1:5173/#')
    : url === productionUrl || url.startsWith(`${productionUrl}#`)
}

function trustedHandler(handler) {
  return (event, ...args) => {
    if (!isTrustedSender(event)) throw new Error('Untrusted IPC sender.')
    return handler(...args)
  }
}

function registerIpc() {
  const releaseIdentity = readReleaseIdentity({
    isPackaged: app.isPackaged,
    resourcesPath: process.resourcesPath,
    version: app.getVersion(),
    architecture: process.arch,
  })
  const visibleBuildId = buildId({ ...releaseIdentity, architecture: process.arch })
  ipcMain.handle('workspace:load', trustedHandler(() => store.load()))
  ipcMain.handle('workspace:save', trustedHandler((data) => store.save(data)))
  ipcMain.handle('workspace:reset', trustedHandler(async () => {
    const removed = await provider.deleteKey()
    if (!removed.ok) return { ok: false, errorCode: removed.errorCode || 'key_delete_failed', message: 'Reset stopped because the encrypted provider key could not be removed.' }
    const filesRemoved = knowledgeFiles.reset()
    if (!filesRemoved.ok) return filesRemoved
    return { ok: true, data: store.reset(), message: 'Local workspace, managed knowledge files, and provider key were reset.' }
  }))
  ipcMain.handle('app:meta', trustedHandler(() => ({
    version: app.getVersion(),
    buildId: visibleBuildId,
    releaseTag: releaseIdentity.releaseTag,
    sourceCommit: releaseIdentity.commit,
    workingTreeDirty: releaseIdentity.workingTreeDirty,
    architecture: process.arch,
    dataPath: path.join(app.getPath('userData'), 'workspace.json'),
    platform: process.platform,
  })))
  ipcMain.handle('diagnostics:copy', trustedHandler(async () => {
    try {
      const version = app.getVersion()
      const summary = buildDiagnosticSummary({
        appVersion: version,
        buildId: visibleBuildId,
        releaseTag: releaseIdentity.releaseTag,
        sourceCommit: releaseIdentity.commit,
        architecture: process.arch,
        platform: process.platform,
        data: store.load(),
        providerStatus: await provider.status(),
      })
      clipboard.writeText(summary)
      return { ok: true, summary, message: 'Diagnostic summary copied. Paste it into your internal issue report.' }
    } catch {
      return { ok: false, errorCode: 'diagnostics_unavailable', message: 'The diagnostic summary could not be copied. No data was sent.' }
    }
  }))
  ipcMain.handle('provider:status', trustedHandler(() => provider.status()))
  ipcMain.handle('provider:save-key', trustedHandler((key) => provider.saveKey(key)))
  ipcMain.handle('provider:delete-key', trustedHandler(() => provider.deleteKey()))
  ipcMain.handle('provider:complete', trustedHandler((request) => provider.complete(request)))
  ipcMain.handle('external:open', trustedHandler((url) => external.open(url)))
  ipcMain.handle('external:choose-files', trustedHandler(() => external.chooseFiles()))
  ipcMain.handle('external:export', trustedHandler((bundle) => external.exportBundle(bundle)))
  ipcMain.handle('external:import', trustedHandler(() => external.importBundle()))
  ipcMain.handle('intake:choose-file', trustedHandler(() => intakeFiles.chooseFile()))
  ipcMain.handle('knowledge:choose-file', trustedHandler(() => knowledgeFiles.chooseFile()))
  ipcMain.handle('knowledge:finalize-file', trustedHandler((stagingToken) => knowledgeFiles.finalize(stagingToken)))
  ipcMain.handle('knowledge:discard-file', trustedHandler((stagingToken) => knowledgeFiles.discard(stagingToken)))
  ipcMain.handle('knowledge:delete-file', trustedHandler((managedId) => knowledgeFiles.remove(managedId)))
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1040,
    minHeight: 680,
    title: 'Chiron-ACODEmy',
    backgroundColor: '#0a0a0c',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  })

  window.once('ready-to-show', () => window.show())
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, url) => {
    const productionUrl = pathToFileURL(path.join(__dirname, '..', 'dist', 'index.html')).toString()
    const allowed = isDevelopment
      ? url === 'http://127.0.0.1:5173/' || url.startsWith('http://127.0.0.1:5173/#')
      : url === productionUrl || url.startsWith(`${productionUrl}#`)
    if (!allowed) event.preventDefault()
  })

  if (isDevelopment) window.loadURL('http://127.0.0.1:5173')
  else window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

app.whenReady().then(() => {
  store = createJsonStore(path.join(app.getPath('userData'), 'workspace.json'))
  provider = createProviderService({
    secretPath: path.join(app.getPath('userData'), 'provider-secret.bin'),
    safeStorage: hasIsolatedE2EData ? createE2ESafeStorage() : safeStorage,
  })
  external = createExternalService({
    shell: isE2E ? { openExternal: async () => undefined } : shell,
    dialog,
  })
  intakeFiles = createIntakeFileService({ dialog })
  knowledgeFiles = createKnowledgeFileService({ dialog, userDataPath: app.getPath('userData') })
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const allowed = details.url.startsWith('file://') || details.url.startsWith('devtools://') ||
      (isDevelopment && details.url.startsWith('http://127.0.0.1:5173')) ||
      (isDevelopment && details.url.startsWith('ws://127.0.0.1:5173'))
    callback({ cancel: !allowed })
  })
  registerIpc()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
