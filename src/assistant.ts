import type { AppData } from './types'

export interface AssistantProvider {
  readonly mode: 'mock'
  respond(prompt: string, context: AppData): Promise<string>
}

export const mockAssistantProvider: AssistantProvider = {
  mode: 'mock',
  async respond(prompt, context) {
    await new Promise((resolve) => setTimeout(resolve, 450))
    const active = context.learningPaths.filter((path) => path.status === 'active')
    const topPath = [...active].sort((a, b) => a.progress - b.progress)[0]
    const evidenceCount = context.certifications.filter((item) => item.evidence.trim()).length
    const normalized = prompt.toLowerCase()

    if (normalized.includes('next') || normalized.includes('today') || normalized.includes('plan')) {
      if (!topPath) return 'Create an active learning path first. Once it has a next action, I can turn it into a focused study block. This response is local mock guidance.'
      return `Start with “${topPath.nextAction || `advance ${topPath.title}`}.” Your ${topPath.title} path is ${topPath.progress}% complete. Use one trusted source, capture one note, then record the evidence you produced. This response is local mock guidance.`
    }
    if (normalized.includes('source') || normalized.includes('trust')) {
      return `You have ${context.sources.length} source record${context.sources.length === 1 ? '' : 's'} and ${context.sources.filter((source) => source.trust === 'verified').length} marked verified. Review provenance before relying on summaries; source content is treated as untrusted data. This response is local mock guidance.`
    }
    if (normalized.includes('skill') || normalized.includes('evidence') || normalized.includes('cert')) {
      return `Your workspace currently holds ${evidenceCount} evidence-backed certification record${evidenceCount === 1 ? '' : 's'}. Strong evidence names what you produced, where it can be checked, and which skill it demonstrates. This response is local mock guidance.`
    }
    return `I can help reason across ${active.length} active path${active.length === 1 ? '' : 's'}, ${context.sources.length} sources, ${context.notes.length} knowledge records, and ${context.certifications.length} certification records. Try asking “What should I study next?” This is an offline mock; no prompt left this device.`
  },
}
