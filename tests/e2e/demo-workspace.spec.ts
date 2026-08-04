import { _electron as electron, expect, test } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

test('demo onboarding, persistence, clear, and reset stay local and explicit', async () => {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-demo-e2e-'))
  const workspacePath = path.join(userData, 'workspace.json')
  const packagedExecutable = process.env.CHIRON_EXECUTABLE
  const launch = () => electron.launch({
    ...(packagedExecutable ? { executablePath: packagedExecutable, args: [] } : { args: ['.'] }),
    cwd: process.cwd(),
    env: { ...process.env, CHIRON_E2E: '1', CHIRON_USER_DATA_DIR: userData },
  })

  let app = await launch()
  let page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: 'Turn learning into evidence you can use.' })).toBeVisible()
  await expect(page.getByText('No account, network, or live AI is required.')).toBeVisible()
  fs.mkdirSync('screenshots', { recursive: true })
  await page.screenshot({ path: 'screenshots/wo-0005-onboarding.png' })
  await page.setViewportSize({ width: 1040, height: 680 })
  await page.screenshot({ path: 'screenshots/wo-0005-onboarding-compact.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Load demo workspace' }).click()
  await expect(page.getByText('Welcome back, Jordan.')).toBeVisible()
  await expect.poll(() => JSON.parse(fs.readFileSync(workspacePath, 'utf8')).workspaceMode).toBe('demo')
  const persisted = JSON.parse(fs.readFileSync(workspacePath, 'utf8'))
  expect(persisted.settings).toEqual(expect.objectContaining({ providerMode: 'local', localOnly: true, providerContextConsentVersion: 0 }))
  expect(JSON.stringify(persisted)).not.toMatch(/api[_-]?key|password|bearer\s+[a-z0-9]/i)

  await app.close()
  app = await launch()
  page = await app.firstWindow()
  await expect(page.getByText('Welcome back, Jordan.')).toBeVisible()
  await page.getByRole('button', { name: 'Enter workspace' }).click()
  await expect(page.getByText('Demo Mode').first()).toBeVisible()
  await expect(page.getByText('Build a trustworthy study copilot').first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Follow one learning loop' })).toBeVisible()
  await expect(page.getByText('YouTube learning queue').first()).toBeVisible()
  await page.waitForTimeout(320)
  await page.screenshot({ path: 'screenshots/wo-0005-demo-dashboard.png' })
  await page.setViewportSize({ width: 1040, height: 680 })
  await page.waitForTimeout(320)
  expect(await page.locator('.sidebar').evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return Math.round(rect.right)
  })).toBeLessThanOrEqual(1)
  await page.screenshot({ path: 'screenshots/wo-0005-demo-dashboard-compact.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Assistant Local', exact: true }).click()
  await page.locator('#assistant-full').fill('Summarize my current progress')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(/2 active paths averaging 51% complete/).last()).toBeVisible()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const expectedReleaseTag = packagedExecutable ? (process.env.CHIRON_EXPECTED_RELEASE_TAG || 'v0.1.0-internal.3') : 'development'
  const expectedSourceCommit = packagedExecutable ? process.env.CHIRON_EXPECTED_COMMIT : 'uncommitted'
  await expect(page.getByText(expectedReleaseTag, { exact: true })).toBeVisible()
  if (expectedSourceCommit) await expect(page.getByText(expectedSourceCommit, { exact: true })).toBeVisible()
  await expect(page.getByText('arm64', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Copy diagnostic summary' }).click()
  await expect(page.getByText('Diagnostic summary copied. Paste it into your internal issue report.')).toBeVisible()
  const diagnostics = await page.evaluate(() => window.chiron?.copyDiagnosticSummary())
  expect(diagnostics).toEqual(expect.objectContaining({ ok: true }))
  expect(diagnostics?.summary).toContain(`Release tag: ${expectedReleaseTag}`)
  if (expectedSourceCommit) expect(diagnostics?.summary).toContain(`Source commit: ${expectedSourceCommit}`)
  expect(diagnostics?.summary).toContain('Workspace mode: demo')
  expect(diagnostics?.summary).toContain('- learning paths: 2')
  expect(diagnostics?.summary).not.toMatch(/Jordan|Build a trustworthy study copilot|api\.openai\.com|workspace\.json|\/Users\//)
  await page.getByRole('button', { name: 'Clear demo workspace' }).click()
  const clearDialog = page.getByRole('alertdialog')
  await expect(clearDialog.getByRole('button', { name: 'Clear demo' })).toBeDisabled()
  await clearDialog.getByLabel(/Type CLEAR DEMO/).fill('CLEAR DEMO')
  await clearDialog.getByRole('button', { name: 'Clear demo' }).click()
  await expect(page.getByRole('heading', { name: 'Turn learning into evidence you can use.' })).toBeVisible()
  await expect.poll(() => JSON.parse(fs.readFileSync(workspacePath, 'utf8')).profile).toBeNull()

  await page.getByRole('button', { name: 'Load demo workspace' }).click()
  await page.getByRole('button', { name: 'Enter workspace' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Reset local workspace' }).click()
  const resetDialog = page.getByRole('alertdialog')
  await resetDialog.getByLabel(/Type RESET/).fill('RESET')
  await resetDialog.getByRole('button', { name: 'Reset workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Turn learning into evidence you can use.' })).toBeVisible()
  const reset = JSON.parse(fs.readFileSync(workspacePath, 'utf8'))
  expect(reset).toEqual(expect.objectContaining({ version: 4, profile: null, onboardingCompleted: false, workspaceMode: 'personal' }))
  await app.close()
})
