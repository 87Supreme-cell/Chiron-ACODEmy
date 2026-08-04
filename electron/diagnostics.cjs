const COUNT_FIELDS = Object.freeze([
  ['learning paths', 'learningPaths'],
  ['sources', 'sources'],
  ['knowledge records', 'notes'],
  ['ingested knowledge records', 'knowledgeRecords'],
  ['certifications', 'certifications'],
  ['external sites', 'externalSites'],
  ['external sessions', 'externalSessions'],
  ['assistant messages', 'assistantMessages'],
])

function enumValue(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}

function buildDiagnosticSummary({ appVersion, buildId, releaseTag, sourceCommit, architecture, platform, data, providerStatus }) {
  const workspaceMode = enumValue(data?.workspaceMode, ['personal', 'demo'], 'unknown')
  const providerState = enumValue(providerStatus?.state, ['unconfigured', 'ready', 'error'], 'unknown')
  const assistantMode = data?.settings?.providerMode === 'live' && data?.settings?.localOnly === false ? 'live opt-in' : 'offline local'
  const lines = [
    'Chiron-ACODEmy diagnostic summary',
    `Release: ${String(appVersion || 'unknown')}`,
    `Build: ${String(buildId || 'unknown')}`,
    `Release tag: ${String(releaseTag || 'unknown')}`,
    `Source commit: ${String(sourceCommit || 'unknown')}`,
    `Runtime: ${enumValue(platform, ['darwin', 'win32', 'linux'], 'unknown')} / ${enumValue(architecture, ['arm64', 'x64'], 'unknown')}`,
    `Workspace schema: ${Number.isSafeInteger(data?.version) ? data.version : 'unknown'}`,
    `Workspace mode: ${workspaceMode}`,
    `Onboarding complete: ${data?.onboardingCompleted === true ? 'yes' : 'no'}`,
    `Assistant mode: ${assistantMode}`,
    `Provider status: ${providerState}`,
    `Provider key stored: ${providerStatus?.hasKey === true ? 'yes' : 'no'}`,
    `Secure credential storage available: ${providerStatus?.secureStorageAvailable === true ? 'yes' : 'no'}`,
    'Record counts:',
    ...COUNT_FIELDS.map(([label, key]) => `- ${label}: ${Array.isArray(data?.[key]) ? data[key].length : 0}`),
    'Privacy: metadata and counts only; no names, content, URLs, file paths, provider configuration, credentials, or telemetry.',
  ]
  return lines.join('\n')
}

module.exports = { buildDiagnosticSummary }
