import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { createE2ESafeStorage } = require('../electron/e2e-safe-storage.cjs')

describe('E2E safe-storage substitute', () => {
  it('round-trips without plaintext and rejects unrelated ciphertext', async () => {
    const storage = createE2ESafeStorage()
    const value = 'test-provider-key-not-a-real-secret'
    const encrypted = await storage.encryptStringAsync(value)

    expect(await storage.isAsyncEncryptionAvailable()).toBe(true)
    expect(encrypted.toString()).not.toContain(value)
    await expect(storage.decryptStringAsync(encrypted)).resolves.toEqual({ shouldReEncrypt: false, result: value })
    await expect(storage.decryptStringAsync(Buffer.from('invalid-encrypted-test-fixture'))).rejects.toThrow('invalid_e2e_ciphertext')
  })

  it('does not let one test process decrypt another process key', async () => {
    const first = createE2ESafeStorage()
    const second = createE2ESafeStorage()
    const encrypted = await first.encryptStringAsync('another-test-key')

    await expect(second.decryptStringAsync(encrypted)).rejects.toThrow()
  })
})
