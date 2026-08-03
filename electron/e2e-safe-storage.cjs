const crypto = require('node:crypto')

const PREFIX = Buffer.from('chiron-e2e-safe-storage-v1\0')

function createE2ESafeStorage() {
  const key = crypto.randomBytes(32)

  return {
    async isAsyncEncryptionAvailable() {
      return true
    },

    async encryptStringAsync(value) {
      const nonce = crypto.randomBytes(12)
      const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce)
      const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
      return Buffer.concat([PREFIX, nonce, cipher.getAuthTag(), ciphertext])
    },

    async decryptStringAsync(value) {
      const encrypted = Buffer.from(value)
      if (encrypted.length <= PREFIX.length + 28 || !encrypted.subarray(0, PREFIX.length).equals(PREFIX)) {
        throw new Error('invalid_e2e_ciphertext')
      }
      const nonceStart = PREFIX.length
      const tagStart = nonceStart + 12
      const ciphertextStart = tagStart + 16
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, encrypted.subarray(nonceStart, tagStart))
      decipher.setAuthTag(encrypted.subarray(tagStart, ciphertextStart))
      return {
        shouldReEncrypt: false,
        result: Buffer.concat([decipher.update(encrypted.subarray(ciphertextStart)), decipher.final()]).toString('utf8'),
      }
    },
  }
}

module.exports = { createE2ESafeStorage }
