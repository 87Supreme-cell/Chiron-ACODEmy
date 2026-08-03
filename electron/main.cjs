const { app, BrowserWindow, ipcMain, session } = require('electron')
const path = require('node:path')
const { createJsonStore } = require('./store.cjs')

const isE2E = process.env.CHIRON_E2E === '1'
const isDevelopment = !app.isPackaged && !isE2E
let store

if (isE2E && process.env.CHIRON_USER_DATA_DIR) {
  app.setPath('userData', path.resolve(process.env.CHIRON_USER_DATA_DIR))
}

function registerIpc() {
  ipcMain.handle('workspace:load', () => store.load())
  ipcMain.handle('workspace:save', (_event, data) => store.save(data))
  ipcMain.handle('app:meta', () => ({
    version: app.getVersion(),
    dataPath: path.join(app.getPath('userData'), 'workspace.json'),
    platform: process.platform,
  }))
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
    const allowed = isDevelopment ? url.startsWith('http://127.0.0.1:5173') : url.startsWith('file://')
    if (!allowed) event.preventDefault()
  })

  if (isDevelopment) window.loadURL('http://127.0.0.1:5173')
  else window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
}

app.whenReady().then(() => {
  store = createJsonStore(path.join(app.getPath('userData'), 'workspace.json'))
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
