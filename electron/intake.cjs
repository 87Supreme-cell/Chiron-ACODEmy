const fs = require('node:fs')
const path = require('node:path')

const MAX_INTAKE_FILE_BYTES = 512 * 1024
const SUPPORTED_INTAKE_EXTENSIONS = new Map([
  ['.txt', 'text'],
  ['.md', 'markdown'],
  ['.markdown', 'markdown'],
  ['.json', 'json'],
  ['.csv', 'csv'],
])

function safeError(errorCode, message) {
  return { ok: false, errorCode, message }
}

function createIntakeFileService({ dialog }) {
  return {
    async chooseFile() {
      try {
        const result = await dialog.showOpenDialog({
          title: 'Import workspace intake',
          buttonLabel: 'Stage file for review',
          filters: [
            { name: 'Supported intake files', extensions: ['md', 'markdown', 'txt', 'json', 'csv'] },
            { name: 'Markdown and text', extensions: ['md', 'markdown', 'txt'] },
            { name: 'Structured data', extensions: ['json', 'csv'] },
          ],
          properties: ['openFile', 'dontAddToRecent'],
        })
        if (result.canceled || !result.filePaths[0]) return { ok: true, message: 'File import canceled.' }
        const selectedPath = result.filePaths[0]
        const extension = path.extname(selectedPath).toLowerCase()
        const format = SUPPORTED_INTAKE_EXTENSIONS.get(extension)
        if (!format) return safeError('unsupported_file', 'Choose a Markdown, TXT, JSON, or CSV file.')
        const metadata = fs.lstatSync(selectedPath)
        if (!metadata.isFile() || metadata.isSymbolicLink()) return safeError('unsupported_file', 'Choose a regular local file, not a folder or symbolic link.')
        if (metadata.size > MAX_INTAKE_FILE_BYTES) return safeError('file_too_large', 'Choose an intake file smaller than 512 KB.')
        const content = new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(selectedPath))
        return { ok: true, file: { name: path.basename(selectedPath).slice(0, 240), format, content }, message: 'File loaded locally and is ready to review.' }
      } catch (error) {
        if (error instanceof TypeError) return safeError('invalid_encoding', 'The selected file must use UTF-8 text encoding.')
        return safeError('file_read_failed', 'The selected file could not be read. Nothing was imported.')
      }
    },
  }
}

module.exports = { MAX_INTAKE_FILE_BYTES, SUPPORTED_INTAKE_EXTENSIONS, createIntakeFileService }
