import { _electron as electron, expect, test } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function minimalPdf(text: string) {
  const escaped = text.replace(/[()\\]/g, '\\$&')
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`]
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${index + 1} 0 obj\n${object}\nendobj\n` })
  const xref = Buffer.byteLength(pdf)
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n `).join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf)
}

test('local knowledge files and pasted content are reviewed, cited, persisted, and deleted', async () => {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-knowledge-e2e-'))
  const sourceDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-knowledge-source-'))
  const sourcePath = path.join(sourceDirectory, 'electron-security-notes.pdf')
  fs.writeFileSync(sourcePath, minimalPdf('Electron IPC validation requires checking the sender frame and validating every payload. Context isolation keeps renderer content away from privileged APIs.'), { mode: 0o600 })
  const workspacePath = path.join(userData, 'workspace.json')
  const packagedExecutable = process.env.CHIRON_EXECUTABLE
  const launch = () => electron.launch({
    ...(packagedExecutable ? { executablePath: packagedExecutable, args: [] } : { args: ['.'] }),
    cwd: process.cwd(),
    env: { ...process.env, CHIRON_E2E: '1', CHIRON_USER_DATA_DIR: userData },
  })

  let app = await launch()
  let page = await app.firstWindow()
  const remoteRequests: string[] = []
  page.on('request', (request) => { if (!request.url().startsWith('file://')) remoteRequests.push(request.url()) })
  await page.getByRole('button', { name: 'Load demo workspace' }).click()
  await page.getByRole('button', { name: 'Enter workspace' }).click()
  await page.getByRole('button', { name: 'Knowledge base' }).click()
  await expect(page.getByRole('heading', { name: 'Turn real material into working knowledge' })).toBeVisible()
  await expect(page.getByText('Your command center needs source material')).toBeVisible()

  await app.evaluate(({ dialog }, selectedPath) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [selectedPath] }) as never
  }, sourcePath)
  await page.getByRole('button', { name: 'Import a local file' }).click()
  await expect(page.getByRole('heading', { name: 'Review before saving' })).toBeVisible()
  await expect(page.getByText('electron-security-notes.pdf', { exact: true })).toBeVisible()
  await page.getByLabel('Knowledge title').fill('Validated Electron IPC boundary')
  await page.getByLabel('Linked learning path').selectOption({ label: 'Build a trustworthy study copilot' })
  await page.getByLabel('Linked certification').selectOption({ label: 'AI Security Foundations' })
  await page.getByLabel('Skills evidenced').fill('Electron security, IPC validation')
  await page.getByRole('button', { name: 'Approve and save locally' }).click()
  await expect(page.getByRole('heading', { name: 'Validated Electron IPC boundary' })).toBeVisible()

  const stored = () => JSON.parse(fs.readFileSync(workspacePath, 'utf8'))
  await expect.poll(() => stored().knowledgeRecords.length).toBe(1)
  const fileRecord = stored().knowledgeRecords[0]
  expect(fileRecord.originalFile.name).toBe('electron-security-notes.pdf')
  expect(fileRecord.originalFile.managedId).toMatch(/^[0-9a-f-]{36}\.pdf$/)
  expect(JSON.stringify(fileRecord)).not.toContain(sourceDirectory)
  const managedPath = path.join(userData, 'knowledge-files', fileRecord.originalFile.managedId)
  expect(fs.readFileSync(managedPath).subarray(0, 5).toString('ascii')).toBe('%PDF-')

  await page.getByRole('button', { name: 'Paste content' }).click()
  await page.getByLabel('Pasted material type').getByText('Website content').click()
  await page.getByLabel('Content to review').fill('Course authorization notes\nLeast privilege requires limiting each process to only the permissions needed for its task.')
  await page.getByRole('button', { name: 'Review extracted record' }).click()
  await page.getByLabel('Knowledge title').fill('Least privilege course excerpt')
  await page.getByRole('button', { name: 'Approve and save locally' }).click()
  await expect.poll(() => stored().knowledgeRecords.length).toBe(2)
  await page.getByLabel('Search local knowledge').fill('least privilege')
  await expect(page.getByRole('heading', { name: 'Least privilege course excerpt' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Validated Electron IPC boundary' })).not.toBeVisible()
  await page.getByLabel('Search local knowledge').fill('')
  await page.waitForTimeout(320)
  fs.mkdirSync('screenshots', { recursive: true })
  await page.screenshot({ path: 'screenshots/wo-0011-knowledge-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 1040, height: 680 })
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('button', { name: 'Knowledge base' }).click()
  await page.waitForTimeout(320)
  await page.screenshot({ path: 'screenshots/wo-0011-knowledge-compact.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.getByRole('button', { name: 'Assistant Local', exact: true }).click()
  await page.locator('#assistant-full').fill('Why must Electron IPC validate every payload?')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(/Answer from local knowledge/).last()).toBeVisible()
  await expect(page.getByText(/\[1\] Validated Electron IPC boundary/).last()).toBeVisible()
  await page.locator('#assistant-full').fill('Explain watercolor glazing')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(/Insufficient local evidence/).last()).toBeVisible()

  await app.close()
  app = await launch()
  page = await app.firstWindow()
  await expect(page.getByText('Welcome back, Jordan.')).toBeVisible()
  await page.getByRole('button', { name: 'Enter workspace' }).click()
  await page.getByRole('button', { name: 'Knowledge base' }).click()
  await expect(page.getByRole('heading', { name: 'Validated Electron IPC boundary' })).toBeVisible()
  await page.getByRole('button', { name: 'Delete Validated Electron IPC boundary' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await expect(page.getByRole('heading', { name: 'Validated Electron IPC boundary' })).not.toBeVisible()
  await expect.poll(() => stored().knowledgeRecords.some((record: { title: string }) => record.title === 'Validated Electron IPC boundary')).toBe(false)
  expect(fs.existsSync(managedPath)).toBe(false)
  expect(stored().knowledgeRecords.some((record: { title: string }) => record.title === 'Least privilege course excerpt')).toBe(true)
  expect(stored().settings).toEqual(expect.objectContaining({ providerMode: 'local', localOnly: true }))
  expect(remoteRequests).toEqual([])
  await app.close()
})
