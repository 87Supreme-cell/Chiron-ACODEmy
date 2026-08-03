import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { afterEach, describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { createIntakeFileService, MAX_INTAKE_FILE_BYTES } = require('../electron/intake.cjs')
const directories: string[] = []

afterEach(() => {
  for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true })
})

function picker(filePath: string) {
  return createIntakeFileService({ dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: [filePath] }) } })
}

describe('local intake file service', () => {
  it('returns bounded UTF-8 content without exposing the absolute path', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-intake-'))
    directories.push(directory)
    const file = path.join(directory, 'workspace.md')
    fs.writeFileSync(file, '# Goals\n- Learn secure IPC')
    const result = await picker(file).chooseFile()
    expect(result).toEqual(expect.objectContaining({ ok: true, file: { name: 'workspace.md', format: 'markdown', content: '# Goals\n- Learn secure IPC' } }))
    expect(JSON.stringify(result)).not.toContain(directory)
  })

  it('rejects unsupported extensions, symbolic links, oversized files, and invalid UTF-8', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-intake-'))
    directories.push(directory)
    const unsupported = path.join(directory, 'payload.html')
    fs.writeFileSync(unsupported, '<script>unsafe()</script>')
    expect(await picker(unsupported).chooseFile()).toEqual(expect.objectContaining({ ok: false, errorCode: 'unsupported_file' }))

    const target = path.join(directory, 'target.txt')
    const link = path.join(directory, 'linked.txt')
    fs.writeFileSync(target, 'safe')
    fs.symlinkSync(target, link)
    expect(await picker(link).chooseFile()).toEqual(expect.objectContaining({ ok: false, errorCode: 'unsupported_file' }))

    const large = path.join(directory, 'large.txt')
    fs.writeFileSync(large, Buffer.alloc(MAX_INTAKE_FILE_BYTES + 1))
    expect(await picker(large).chooseFile()).toEqual(expect.objectContaining({ ok: false, errorCode: 'file_too_large' }))

    const invalid = path.join(directory, 'invalid.csv')
    fs.writeFileSync(invalid, Buffer.from([0xc3, 0x28]))
    expect(await picker(invalid).chooseFile()).toEqual(expect.objectContaining({ ok: false, errorCode: 'invalid_encoding' }))
  })

  it('handles picker cancellation without reading a file', async () => {
    const service = createIntakeFileService({ dialog: { showOpenDialog: async () => ({ canceled: true, filePaths: [] }) } })
    expect(await service.chooseFile()).toEqual(expect.objectContaining({ ok: true, message: 'File import canceled.' }))
  })
})
