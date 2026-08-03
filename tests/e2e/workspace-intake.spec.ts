import { _electron as electron, expect, test } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

test('real workspace intake replaces demo data, reviews records, persists, merges, and grounds guidance', async () => {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'chiron-intake-e2e-'))
  const workspacePath = path.join(userData, 'workspace.json')
  const packagedExecutable = process.env.CHIRON_EXECUTABLE
  const launch = () => electron.launch({
    ...(packagedExecutable ? { executablePath: packagedExecutable, args: [] } : { args: ['.'] }),
    cwd: process.cwd(),
    env: { ...process.env, CHIRON_E2E: '1', CHIRON_USER_DATA_DIR: userData },
  })

  let app = await launch()
  let page = await app.firstWindow()
  await page.getByRole('button', { name: 'Load demo workspace' }).click()
  await page.getByRole('button', { name: 'Enter workspace' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  if (packagedExecutable) {
    await expect(page.getByText(process.env.CHIRON_EXPECTED_RELEASE_TAG || 'v0.1.0-internal.3', { exact: true })).toBeVisible()
    if (process.env.CHIRON_EXPECTED_COMMIT) await expect(page.getByText(process.env.CHIRON_EXPECTED_COMMIT, { exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Add real workspace data' }).click()
  await expect(page.getByRole('heading', { name: 'Build your real workspace' })).toBeVisible()
  let intake = page.locator('.intake-surface')

  await intake.getByLabel('Replace demo with real workspace').check()
  await intake.getByLabel('Local profile name').fill('Avery Chen')
  await intake.getByLabel('Current focus').fill('Kubernetes security')
  await intake.getByLabel(/Learning goals/).fill('Pass the CKA')
  await intake.getByLabel(/Active courses or platforms/).fill('Kubernetes Fundamentals')
  await intake.getByLabel(/Tasks or projects/).fill('Build a least-privilege pod')
  await intake.getByLabel(/Websites and resources/).fill('https://kubernetes.io/docs/ | Kubernetes Docs')
  await intake.getByLabel(/Skills to build/).fill('Cluster threat modeling')
  await intake.getByLabel(/Known deadlines/).fill('2026-09-15 | Build a least-privilege pod')
  await intake.getByLabel(/Notes or summaries/).fill('Admission controller notes\nPolicies should be explicit and testable.')
  await intake.getByLabel('Bulk workspace paste').fill('resource: https://kubernetes.io/docs/\ncertification: CKA | in progress | CNCF\nnote: password=do-not-save')
  await intake.getByRole('button', { name: 'Review structured records' }).click()

  await expect(page.getByRole('heading', { name: 'Review what Chiron will save' })).toBeVisible()
  await expect(page.getByText(/Duplicate skipped · Resource already exists/)).toBeVisible()
  await expect(page.getByText(/Rejected · Sensitive-looking note was not staged/)).toBeVisible()
  const taskRecord = page.locator('.intake-record').filter({ hasText: 'task/project' })
  await taskRecord.getByLabel('Title').fill('Harden a Kubernetes workload')
  await taskRecord.getByLabel('Next action').fill('Draft the pod security context')
  fs.mkdirSync('screenshots', { recursive: true })
  await page.locator('.intake-surface').evaluate((element) => element.scrollTo({ top: 0 }))
  await page.screenshot({ path: 'screenshots/wo-0009-intake-review.png' })
  await page.setViewportSize({ width: 1040, height: 680 })
  await page.screenshot({ path: 'screenshots/wo-0009-intake-review-compact.png' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Approve and replace workspace' }).click()

  const stored = () => JSON.parse(fs.readFileSync(workspacePath, 'utf8'))
  await expect.poll(() => stored().workspaceMode).toBe('personal')
  await expect(page.getByText('Demo Mode', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Draft the pod security context').first()).toBeVisible()
  expect(stored().profile.name).toBe('Avery Chen')
  expect(stored().learningPaths.map((item: { title: string }) => item.title)).not.toContain('Build a trustworthy study copilot')
  expect(JSON.stringify(stored())).not.toContain('do-not-save')
  expect(stored().settings).toEqual(expect.objectContaining({ providerMode: 'local', localOnly: true, providerContextConsentVersion: 0 }))

  await page.getByRole('button', { name: 'Assistant Local', exact: true }).click()
  await page.locator('#assistant-full').fill('What should I work on next?')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(/Draft the pod security context/).last()).toBeVisible()

  await app.close()
  app = await launch()
  page = await app.firstWindow()
  await expect(page.getByText('Welcome back, Avery.')).toBeVisible()
  await page.getByRole('button', { name: 'Enter workspace' }).click()
  await expect(page.getByText('Draft the pod security context').first()).toBeVisible()

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Add real workspace data' }).click()
  intake = page.locator('.intake-surface')
  await intake.getByLabel('Merge real data').check()
  await intake.getByLabel(/Active courses or platforms/).fill('Kubernetes Fundamentals')
  await intake.getByLabel(/Certifications/).fill('Cloud Security Practitioner | planned | Internal lab')
  await intake.getByRole('button', { name: 'Review structured records' }).click()
  await expect(page.getByText(/Duplicate skipped · Course already exists/)).toBeVisible()
  await page.getByRole('button', { name: 'Approve and merge records' }).click()
  await expect.poll(() => stored().certifications.some((item: { title: string }) => item.title === 'Cloud Security Practitioner')).toBe(true)
  expect(stored().learningPaths.filter((item: { title: string }) => item.title === 'Kubernetes Fundamentals')).toHaveLength(1)

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Add real workspace data' }).click()
  intake = page.locator('.intake-surface')
  await intake.getByLabel('Keep current workspace').check()
  await intake.getByRole('button', { name: 'Keep current workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Build your real workspace' })).toHaveCount(0)
  expect(stored().certifications.some((item: { title: string }) => item.title === 'Cloud Security Practitioner')).toBe(true)

  await app.close()
})
