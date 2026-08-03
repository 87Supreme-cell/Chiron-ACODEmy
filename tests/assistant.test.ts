import { describe, expect, it } from 'vitest'
import { mockAssistantProvider } from '../src/assistant'
import { createEmptyData } from '../src/data'

describe('mock assistant provider', () => {
  it('uses local learning context for next-action guidance', async () => {
    const data = createEmptyData()
    data.learningPaths.push({ id: 'p1', title: 'Secure Electron', goal: 'Ship safely', status: 'active', progress: 40, nextAction: 'Review IPC channels', targetDate: '', createdAt: new Date().toISOString() })
    const response = await mockAssistantProvider.respond('What should I do next?', data)
    expect(response).toContain('Review IPC channels')
    expect(response).toContain('local mock guidance')
  })

  it('never requires a network provider', () => {
    expect(mockAssistantProvider.mode).toBe('mock')
  })
})
