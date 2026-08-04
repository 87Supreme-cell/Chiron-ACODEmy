import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleAlert,
  ClipboardCopy,
  Eye,
  FileText,
  Globe2,
  Home,
  Library,
  KeyRound,
  LockKeyhole,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  RotateCcw,
  X,
} from 'lucide-react'
import { buildDashboardRecommendations, LOCAL_ASSISTANT_PROMPTS, localAssistantProvider } from './assistant'
import { createEmptyData, workspaceRepository } from './data'
import { clearDemoWorkspace, createDemoWorkspace, hasWorkspaceRecords } from './demo-workspace'
import { OnboardingFlow } from './OnboardingFlow'
import { WorkspaceIntakeFlow } from './WorkspaceIntakeFlow'
import { ExternalWorkView } from './ExternalWorkView'
import { KnowledgeBaseView } from './KnowledgeBaseView'
import { buildExternalWorkBundle, captureExternalSession, createExternalSession, mergeExternalWorkBundle, type ExternalCaptureInput } from './external-work'
import { buildProviderContext, providerContextBytes } from './provider-context'
import type {
  AppData,
  AppMeta,
  AppSettings,
  AssistantMessage,
  Certification,
  ExternalFileReference,
  ExternalSite,
  LearningPath,
  KnowledgeRecord,
  Note,
  Profile,
  ProviderContext,
  ProviderStatus,
  RecordKind,
  Source,
  ViewId,
} from './types'

const navigation: { id: ViewId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Today', icon: Home },
  { id: 'paths', label: 'Learning paths', icon: Target },
  { id: 'external', label: 'External work', icon: Globe2 },
  { id: 'sources', label: 'Sources', icon: Library },
  { id: 'knowledge', label: 'Knowledge base', icon: BookOpen },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'assistant', label: 'Assistant', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const kindForView: Partial<Record<ViewId, RecordKind>> = {
  paths: 'path',
  sources: 'source',
  certifications: 'certification',
}

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const titleForView = (view: ViewId) => navigation.find((item) => item.id === view)?.label ?? 'Today'

function providerDisplay(settings: AppSettings, status: ProviderStatus | null) {
  const liveSelected = settings.providerMode === 'live' && !settings.localOnly
  if (liveSelected && status?.state === 'error') return { label: 'Provider Error', shortLabel: 'Error', detail: status.message, tone: 'crimson' as const, live: false }
  if (liveSelected && status?.hasKey && status.state === 'ready') return { label: 'Provider Ready', shortLabel: 'Live', detail: `Live requests use ${settings.providerModel}.`, tone: 'gold' as const, live: true }
  return { label: 'Offline Local Mode', shortLabel: 'Local', detail: 'Deterministic guidance stays on this device.', tone: 'neutral' as const, live: false }
}

function App() {
  const [data, setData] = useState<AppData | null>(null)
  const dataRef = useRef<AppData | null>(null)
  const persistRevision = useRef(0)
  const [meta, setMeta] = useState<AppMeta | null>(null)
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [view, setView] = useState<ViewId>('home')
  const [editor, setEditor] = useState<{ kind: RecordKind; record?: AnyRecord } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ kind: RecordKind; id: string; title: string } | null>(null)
  const [pendingKnowledgeDelete, setPendingKnowledgeDelete] = useState<KnowledgeRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [navOpen, setNavOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [intakeOpen, setIntakeOpen] = useState(false)

  const refreshProviderStatus = async () => {
    try { setProviderStatus(await workspaceRepository.providerStatus()) } catch {
      setProviderStatus({ state: 'error', hasKey: false, secureStorageAvailable: false, errorCode: 'status_unavailable', message: 'Provider status is unavailable. Local guidance remains active.' })
    }
  }

  const commitData = (next: AppData) => {
    dataRef.current = next
    setData(next)
  }

  useEffect(() => {
    Promise.all([workspaceRepository.load(), workspaceRepository.meta(), workspaceRepository.providerStatus()])
      .then(([workspace, appMeta, currentProviderStatus]) => {
        commitData(workspace)
        setMeta(appMeta)
        setProviderStatus(currentProviderStatus)
      })
      .catch(() => {
        commitData(createEmptyData())
        setMeta({ version: 'unavailable', buildId: 'unavailable', releaseTag: 'unavailable', sourceCommit: 'unknown', workingTreeDirty: true, architecture: 'unknown', dataPath: 'Storage unavailable', platform: 'unknown' })
        setProviderStatus({ state: 'error', hasKey: false, secureStorageAvailable: false, errorCode: 'status_unavailable', message: 'Provider status is unavailable. Local guidance remains active.' })
      })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    document.querySelector<HTMLElement>('.workspace')?.scrollTo({ top: 0 })
  }, [view])

  const persist = async (update: (current: AppData) => AppData, message?: string) => {
    const current = dataRef.current
    if (!current) return false
    const revision = ++persistRevision.current
    try {
      const optimistic = update(current)
      commitData(optimistic)
      const saved = await workspaceRepository.save(optimistic)
      if (revision === persistRevision.current) {
        commitData(saved)
        if (message) setToast(message)
      }
      return true
    } catch (error) {
      if (revision === persistRevision.current) {
        commitData(current)
        setToast(error instanceof Error ? error.message : 'Could not save the workspace.')
      }
      return false
    }
  }

  if (!data) return <LoadingScreen />
  if (!data.onboardingCompleted || !data.profile) return <OnboardingFlow data={data} onComplete={(next) => persist(() => next, next.workspaceMode === 'demo' ? 'Synthetic demo workspace loaded.' : 'Local workspace created.')} />
  if (!unlocked) return <LoginShell profile={data.profile} onEnter={() => setUnlocked(true)} />

  const saveRecord = (kind: RecordKind, record: AnyRecord) => {
    const key = collectionForKind(kind)
    void persist((current) => {
      const collection = current[key] as AnyRecord[]
      const exists = collection.some((item) => item.id === record.id)
      return { ...current, [key]: exists ? collection.map((item) => item.id === record.id ? record : item) : [record, ...collection] }
    }, `${labelForKind(kind)} saved.`)
    setEditor(null)
  }

  const deleteRecord = () => {
    if (!pendingDelete) return
    const { kind, id } = pendingDelete
    const key = collectionForKind(kind)
    void persist((current) => ({
      ...current,
      [key]: (current[key] as AnyRecord[]).filter((item) => item.id !== id),
      ...(kind === 'source' ? { notes: current.notes.map((note) => note.sourceId === id ? { ...note, sourceId: '' } : note) } : {}),
    }), `${labelForKind(kind)} deleted.`)
    setPendingDelete(null)
  }

  const saveKnowledgeRecord = async (record: KnowledgeRecord, stagingToken?: string) => {
    let finalizedManagedId = ''
    let nextRecord = record
    if (stagingToken && record.originalFile) {
      const finalized = await workspaceRepository.finalizeKnowledgeFile(stagingToken)
      if (!finalized.ok || !finalized.managedId) {
        setToast(finalized.message ?? 'The reviewed file could not be stored.')
        return false
      }
      finalizedManagedId = finalized.managedId
      nextRecord = { ...record, originalFile: { ...record.originalFile, managedId: finalizedManagedId } }
    }
    const saved = await persist((current) => {
      const exists = current.knowledgeRecords.some((item) => item.id === nextRecord.id)
      return { ...current, knowledgeRecords: exists ? current.knowledgeRecords.map((item) => item.id === nextRecord.id ? nextRecord : item) : [nextRecord, ...current.knowledgeRecords] }
    })
    if (!saved && finalizedManagedId) await workspaceRepository.deleteKnowledgeFile(finalizedManagedId)
    return saved
  }

  const deleteKnowledgeRecord = async () => {
    const record = pendingKnowledgeDelete
    if (!record) return
    setPendingKnowledgeDelete(null)
    const saved = await persist((current) => ({ ...current, knowledgeRecords: current.knowledgeRecords.filter((item) => item.id !== record.id) }))
    if (!saved) return
    if (record.originalFile?.managedId) {
      const removed = await workspaceRepository.deleteKnowledgeFile(record.originalFile.managedId)
      if (!removed.ok) {
        await persist((current) => ({ ...current, knowledgeRecords: [record, ...current.knowledgeRecords.filter((item) => item.id !== record.id)] }))
        setToast(removed.message ?? 'The managed file could not be removed, so the knowledge record was restored.')
        return
      }
    }
    setToast('Knowledge record and managed file deleted.')
  }

  const cleanupRemovedKnowledgeFiles = async (before: AppData, after: AppData) => {
    const retained = new Set(after.knowledgeRecords.map((record) => record.originalFile?.managedId).filter(Boolean))
    const removed = before.knowledgeRecords.map((record) => record.originalFile?.managedId).filter((managedId): managedId is string => Boolean(managedId && !retained.has(managedId)))
    const results = await Promise.all(removed.map((managedId) => workspaceRepository.deleteKnowledgeFile(managedId)))
    if (results.some((result) => !result.ok)) setToast('Workspace records changed, but one managed file could not be removed. Full reset will clear managed knowledge storage.')
  }

  const saveExternalSite = (site: ExternalSite) => persist((current) => {
    const exists = current.externalSites.some((item) => item.id === site.id)
    return { ...current, externalSites: exists ? current.externalSites.map((item) => item.id === site.id ? site : item) : [site, ...current.externalSites] }
  }, 'Learning site saved.')

  const deleteExternalSite = (site: ExternalSite) => persist((current) => ({
    ...current,
    externalSites: current.externalSites.filter((item) => item.id !== site.id),
  }), 'Learning site deleted. Session history was preserved.')

  const openExternalSite = async (site: ExternalSite) => {
    const result = await workspaceRepository.openExternalSite(site.url)
    if (!result.ok) return result
    const openedAt = result.openedAt ?? now()
    const session = createExternalSession(site, openedAt)
    const saved = await persist((current) => ({
      ...current,
      externalSites: current.externalSites.map((item) => item.id === site.id ? { ...item, lastOpenedAt: openedAt, updatedAt: openedAt } : item),
      externalSessions: [session, ...current.externalSessions],
    }), 'Opened externally. Capture the result when you return.')
    return saved ? result : { ok: false, errorCode: 'session_save_failed', message: 'The site opened, but its local session log could not be saved.' }
  }

  const captureSession = (sessionId: string, input: ExternalCaptureInput) => persist((current) => captureExternalSession(current, sessionId, input, uid, now()), 'External session captured into your workspace.')

  const chooseExternalFiles = async (): Promise<{ ok: boolean; files?: ExternalFileReference[]; message?: string }> => {
    const result = await workspaceRepository.chooseExternalFiles()
    return { ok: result.ok, files: result.files, message: result.message }
  }

  const exportExternalWork = () => workspaceRepository.exportExternalWork(buildExternalWorkBundle(dataRef.current ?? data, now()))

  const importExternalWork = async () => {
    const result = await workspaceRepository.importExternalWork()
    if (!result.ok || !result.bundle) return result
    const beforeSites = dataRef.current?.externalSites.length ?? 0
    const beforeSessions = dataRef.current?.externalSessions.length ?? 0
    const saved = await persist((current) => mergeExternalWorkBundle(current, result.bundle!), 'External-work records imported.')
    if (!saved) return { ok: false, errorCode: 'import_save_failed', message: 'Imported records could not be saved.' }
    const current = dataRef.current
    return { ok: true, message: `Imported ${Math.max(0, (current?.externalSites.length ?? 0) - beforeSites)} site${(current?.externalSites.length ?? 0) - beforeSites === 1 ? '' : 's'} and ${Math.max(0, (current?.externalSessions.length ?? 0) - beforeSessions)} session${(current?.externalSessions.length ?? 0) - beforeSessions === 1 ? '' : 's'}. Existing records were preserved.` }
  }

  const goTo = (next: ViewId) => {
    setView(next)
    setNavOpen(false)
  }

  return (
    <div className="app-shell">
      <Sidebar profile={data.profile} current={view} open={navOpen} assistantLabel={providerDisplay(data.settings, providerStatus).shortLabel} demo={data.workspaceMode === 'demo'} onNavigate={goTo} onClose={() => setNavOpen(false)} />
      <div className="app-frame">
        <Topbar
          title={titleForView(view)}
          profile={data.profile}
          onMenu={() => setNavOpen(true)}
          onAdd={kindForView[view] ? () => setEditor({ kind: kindForView[view]! }) : view === 'home' ? () => setQuickAddOpen((open) => !open) : undefined}
          addLabel={view === 'home' ? 'Add record' : 'Add new'}
          quickAddOpen={view === 'home' && quickAddOpen}
          onQuickAdd={(kind) => { setQuickAddOpen(false); setEditor({ kind }) }}
          assistantVisible={data.settings.showAssistant}
          onToggleAssistant={() => persist((current) => ({ ...current, settings: { ...current.settings, showAssistant: !current.settings.showAssistant } }))}
        />
        <div className={`workspace-grid ${data.settings.showAssistant && view !== 'assistant' ? '' : 'workspace-grid--wide'}`}>
          <main className="workspace" id="main-content">
            {view === 'home' && <HomeView data={data} providerStatus={providerStatus} onNavigate={goTo} onAdd={(kind) => setEditor({ kind })} onCaptureSession={() => goTo('external')} onDismissWalkthrough={() => persist((current) => ({ ...current, walkthroughDismissed: true }), 'Walkthrough dismissed.')} />}
            {view === 'paths' && <PathsView items={data.learningPaths} onAdd={() => setEditor({ kind: 'path' })} onEdit={(record) => setEditor({ kind: 'path', record })} onDelete={(record) => setPendingDelete({ kind: 'path', id: record.id, title: record.title })} />}
            {view === 'external' && <ExternalWorkView data={data} onSaveSite={saveExternalSite} onDeleteSite={deleteExternalSite} onOpenSite={openExternalSite} onCapture={captureSession} onChooseFiles={chooseExternalFiles} onImport={importExternalWork} onExport={exportExternalWork} />}
            {view === 'sources' && <SourcesView items={data.sources} onAdd={() => setEditor({ kind: 'source' })} onEdit={(record) => setEditor({ kind: 'source', record })} onDelete={(record) => setPendingDelete({ kind: 'source', id: record.id, title: record.title })} />}
            {view === 'knowledge' && <KnowledgeBaseView data={data} onSave={saveKnowledgeRecord} onDelete={setPendingKnowledgeDelete} onAddLegacy={() => setEditor({ kind: 'note' })} onEditLegacy={(record) => setEditor({ kind: 'note', record })} onDeleteLegacy={(record) => setPendingDelete({ kind: 'note', id: record.id, title: record.title })} />}
            {view === 'certifications' && <CertificationsView items={data.certifications} onAdd={() => setEditor({ kind: 'certification' })} onEdit={(record) => setEditor({ kind: 'certification', record })} onDelete={(record) => setPendingDelete({ kind: 'certification', id: record.id, title: record.title })} />}
            {view === 'assistant' && <AssistantPanel data={data} providerStatus={providerStatus} full onUpdate={(messages) => persist((current) => ({ ...current, assistantMessages: messages }))} onSettingsUpdate={(settings, message) => persist((current) => ({ ...current, settings }), message)} onProviderStatusChange={refreshProviderStatus} />}
            {view === 'settings' && <SettingsView data={data} meta={meta} providerStatus={providerStatus} onUpdate={(next, message) => persist(() => next, message ?? 'Settings saved.')} onProviderStatusChange={refreshProviderStatus} onOpenIntake={() => { setToast(null); setIntakeOpen(true) }} onLoadDemo={async () => { const before = dataRef.current; if (!before) return; const next = createDemoWorkspace(before); const saved = await persist(() => next, 'Synthetic demo workspace loaded in Offline Local Mode.'); if (saved) await cleanupRemovedKnowledgeFiles(before, next) }} onClearDemo={async () => { const saved = await persist((current) => clearDemoWorkspace(current), 'Demo workspace cleared. Provider key, if stored, was not removed.'); if (saved) { setUnlocked(false); setView('home') } }} onReset={async () => { const result = await workspaceRepository.reset(); if (result.ok && result.data) { commitData(result.data); setUnlocked(false); setView('home'); setToast(result.message ?? 'Local workspace reset.'); await refreshProviderStatus() } else setToast(result.message ?? 'Reset could not be completed.') }} onReplay={() => { void persist((current) => ({ ...current, walkthroughDismissed: false }), 'Walkthrough restored.'); setView('home') }} onLock={() => { setUnlocked(false); setView('home') }} />}
          </main>
          {data.settings.showAssistant && view !== 'assistant' && (
            <aside className="assistant-rail" aria-label="Learning assistant">
              <AssistantPanel data={data} providerStatus={providerStatus} onUpdate={(messages) => persist((current) => ({ ...current, assistantMessages: messages }))} onSettingsUpdate={(settings, message) => persist((current) => ({ ...current, settings }), message)} onProviderStatusChange={refreshProviderStatus} />
            </aside>
          )}
        </div>
      </div>
      {editor && <RecordEditor kind={editor.kind} record={editor.record} sources={data.sources} onClose={() => setEditor(null)} onSave={saveRecord} />}
      {pendingDelete && <ConfirmDialog title={`Delete “${pendingDelete.title}”?`} body="This removes the local record. The action cannot be undone from inside the app." onCancel={() => setPendingDelete(null)} onConfirm={deleteRecord} />}
      {pendingKnowledgeDelete && <ConfirmDialog title={`Delete “${pendingKnowledgeDelete.title}”?`} body={pendingKnowledgeDelete.originalFile ? 'This removes the reviewed record and Chiron’s managed copy of the imported file. The original source file is not affected.' : 'This removes the reviewed local knowledge record. The action cannot be undone from inside the app.'} onCancel={() => setPendingKnowledgeDelete(null)} onConfirm={() => { void deleteKnowledgeRecord() }} />}
      {intakeOpen && <WorkspaceIntakeFlow data={data} onCancel={() => setIntakeOpen(false)} onSave={async (next) => { const before = dataRef.current; const saved = await persist(() => next, next.workspaceMode === 'personal' ? 'Real workspace records saved locally.' : 'Workspace saved.'); if (saved) { if (before) await cleanupRemovedKnowledgeFiles(before, next); setIntakeOpen(false); setView('home') } }} />}
      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  )
}

function LoadingScreen() {
  return <div className="loading-screen"><BrandMark /><div className="skeleton-line" /><span>Opening local workspace</span></div>
}

function BrandMark() {
  return <div className="brand-mark" aria-label="Chiron-ACODEmy"><span>Chiron</span><i>ACODEmy</i></div>
}

function LoginShell({ profile, onEnter }: { profile: Profile; onEnter: () => void }) {
  return (
    <div className="login-screen">
      <BrandMark />
      <main className="login-panel">
        <div className="profile-emblem">{profile.name.slice(0, 2).toUpperCase()}</div>
        <span className="step-label">Local workspace</span>
        <h1>Welcome back, {profile.name.split(' ')[0]}.</h1>
        <p>{profile.focus || 'Your learning workspace is ready.'}</p>
        <button className="button button--primary" onClick={onEnter}>Enter workspace <ChevronRight size={17} /></button>
        <div className="login-note"><LockKeyhole size={15} /><span>This is a profile shell, not password authentication. Data remains protected by your macOS account.</span></div>
      </main>
      <SafetySeal />
    </div>
  )
}

function SafetySeal() {
  return <div className="safety-seal"><ShieldCheck size={17} /><span><strong>Local-first</strong>Live context requires explicit opt-in</span></div>
}

function Sidebar({ profile, current, open, assistantLabel, demo, onNavigate, onClose }: { profile: Profile; current: ViewId; open: boolean; assistantLabel: string; demo: boolean; onNavigate: (view: ViewId) => void; onClose: () => void }) {
  return (
    <>
      {open && <button className="nav-scrim" aria-label="Close navigation" onClick={onClose} />}
      <nav className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand"><BrandMark />{demo && <span className="demo-pill">Demo Mode</span>}<button className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={18} /></button></div>
        <div className="nav-group">
          <span className="nav-group-label">Workspace</span>
          {navigation.filter((item) => item.id !== 'settings').map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${current === id ? 'nav-item--active' : ''}`} aria-current={current === id ? 'page' : undefined} onClick={() => onNavigate(id)}><Icon size={18} /><span>{label}</span>{id === 'assistant' && <i>{assistantLabel}</i>}</button>
          ))}
        </div>
        <div className="sidebar-footer">
          <button className={`nav-item ${current === 'settings' ? 'nav-item--active' : ''}`} onClick={() => onNavigate('settings')}><Settings size={18} /><span>Settings</span></button>
          <div className="mini-profile"><span>{profile.name.slice(0, 2).toUpperCase()}</span><div><strong>{profile.name}</strong><small>{profile.focus || 'Local learner'}</small></div></div>
        </div>
      </nav>
    </>
  )
}

function Topbar({ title, profile, onMenu, onAdd, addLabel, quickAddOpen, onQuickAdd, assistantVisible, onToggleAssistant }: { title: string; profile: Profile; onMenu: () => void; onAdd?: () => void; addLabel: string; quickAddOpen: boolean; onQuickAdd: (kind: RecordKind) => void; assistantVisible: boolean; onToggleAssistant: () => void }) {
  return (
    <header className="topbar">
      <button className="icon-button menu-button" onClick={onMenu} aria-label="Open navigation"><Menu size={19} /></button>
      <div><span className="workspace-label">{profile.focus || 'Personal learning OS'}</span><h1>{title}</h1></div>
      <div className="topbar-actions">
        <button className={`icon-button assistant-toggle ${assistantVisible ? 'is-active' : ''}`} onClick={onToggleAssistant} aria-label={assistantVisible ? 'Hide assistant panel' : 'Show assistant panel'}><Sparkles size={18} /></button>
        {onAdd && <div className="quick-add-wrap"><button className="button button--primary" onClick={onAdd} aria-expanded={quickAddOpen}><Plus size={17} /> {addLabel}</button>{quickAddOpen && <div className="quick-add-menu" role="menu" aria-label="Create record"><button role="menuitem" onClick={() => onQuickAdd('path')}><Target size={16} /><span>Learning path<small>Goal and next action</small></span></button><button role="menuitem" onClick={() => onQuickAdd('source')}><Library size={16} /><span>Source<small>Website or document</small></span></button><button role="menuitem" onClick={() => onQuickAdd('note')}><FileText size={16} /><span>Knowledge record<small>Note or summary</small></span></button><button role="menuitem" onClick={() => onQuickAdd('certification')}><Award size={16} /><span>Certification<small>Credential or evidence</small></span></button></div>}</div>}
      </div>
    </header>
  )
}

function HomeView({ data, providerStatus, onNavigate, onAdd, onCaptureSession, onDismissWalkthrough }: { data: AppData; providerStatus: ProviderStatus | null; onNavigate: (view: ViewId) => void; onAdd: (kind: RecordKind) => void; onCaptureSession: (sessionId: string) => void; onDismissWalkthrough: () => void }) {
  const activePaths = data.learningPaths.filter((path) => path.status === 'active')
  const nextPath = data.workspaceMode === 'demo' ? activePaths[0] : [...activePaths].sort((a, b) => a.progress - b.progress)[0]
  const recentKnowledge = [...data.knowledgeRecords].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 3)
  const recentNotes = data.notes.slice(0, Math.max(0, 3 - recentKnowledge.length))
  const verifiedSources = data.sources.filter((source) => source.trust === 'verified').length
  const evidence = data.certifications.filter((item) => item.evidence.trim()).length
  const recommendations = buildDashboardRecommendations(data)
  const recentExternalSessions = [...data.externalSessions].sort((a, b) => b.openedAt.localeCompare(a.openedAt)).slice(0, 3)
  return (
    <div className="page home-page">
      {data.workspaceMode === 'demo' && <div className="demo-banner"><Sparkles size={17} /><span><strong>Demo Mode</strong>Synthetic records are active{data.profile?.id.startsWith('demo-') ? '.' : ' alongside merged real data.'} Clear only the demo records anytime in Settings.</span><button onClick={() => onNavigate('settings')}>Manage demo</button></div>}
      <section className="daily-brief">
        <div className="daily-heading"><span>{data.workspaceMode === 'demo' ? 'Active learning mission · synthetic demo' : formatDate(new Date())}</span><h2>{getGreeting()}, {data.profile?.name.split(' ')[0]}.</h2><p>{nextPath ? 'One clear move keeps the work advancing.' : 'Set the first direction for your learning workspace.'}</p></div>
        {nextPath ? (
          <div className="next-action">
            <div className="next-action-copy"><span>Next action</span><h3>{nextPath.nextAction || `Continue ${nextPath.title}`}</h3><p>{nextPath.title} · {nextPath.progress}% complete</p></div>
            <button className="button button--light" onClick={() => onNavigate('paths')}>Open path <ChevronRight size={17} /></button>
            <Progress value={nextPath.progress} />
          </div>
        ) : (
          <EmptyPrompt icon={<Target size={23} />} title="Choose what moves next" body="Create a learning path with a goal and a concrete next action." action="Create a path" onAction={() => onAdd('path')} />
        )}
      </section>

      {!data.walkthroughDismissed && <Walkthrough data={data} providerStatus={providerStatus} onNavigate={onNavigate} onDismiss={onDismissWalkthrough} />}

      <section className="recommendation-section">
        <SectionHeading title="Recommended next" />
        <div className="recommendation-list">
          {recommendations.map((recommendation, index) => (
            <button key={recommendation.id} className={`recommendation-row recommendation-row--${recommendation.tone}`} onClick={() => recommendation.createKind ? onAdd(recommendation.createKind) : onNavigate(recommendation.target)}>
              <span className="recommendation-rank">{index + 1}</span>
              <span className="recommendation-copy"><strong>{recommendation.title}</strong><small>{recommendation.detail}</small></span>
              <span className="recommendation-action">{recommendation.actionLabel}<ChevronRight size={15} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="home-columns">
        <div className="activity-column">
          <SectionHeading title="Active learning" action={activePaths.length ? 'View all' : undefined} onAction={() => onNavigate('paths')} />
          {activePaths.length ? activePaths.slice(0, 3).map((path) => <PathRow key={path.id} path={path} />) : <QuietEmpty text="Active paths will appear here." />}
          <SectionHeading title="External sessions" action={data.externalSites.length || recentExternalSessions.length ? 'Open external work' : undefined} onAction={() => onNavigate('external')} />
          {recentExternalSessions.length ? <div className="home-session-list">{recentExternalSessions.map((session) => <button key={session.id} onClick={() => session.status === 'uncaptured' ? onCaptureSession(session.id) : onNavigate('external')}><span className={`home-session-state home-session-state--${session.status}`} /><span><strong>{session.siteName}</strong><small>{session.status === 'uncaptured' ? 'Awaiting capture' : session.nextAction || session.captureArtifacts.join(' · ') || 'Captured'}</small></span><ChevronRight size={16} /></button>)}</div> : <QuietEmpty text="Browser handoffs and captured results will appear here." />}
          <SectionHeading title="Recent knowledge" action={recentKnowledge.length || recentNotes.length ? 'Open library' : undefined} onAction={() => onNavigate('knowledge')} />
          {recentKnowledge.length || recentNotes.length ? <div className="knowledge-list">{recentKnowledge.map((record) => <button key={record.id} onClick={() => onNavigate('knowledge')}><FileText size={17} /><span><strong>{record.title}</strong><small>{record.sourceType} · {record.status}</small></span><ChevronRight size={16} /></button>)}{recentNotes.map((note) => <button key={note.id} onClick={() => onNavigate('knowledge')}><FileText size={17} /><span><strong>{note.title}</strong><small>workspace {note.kind} · {note.tags.slice(0, 2).join(', ') || 'untagged'}</small></span><ChevronRight size={16} /></button>)}</div> : <QuietEmpty text="Import a document or paste course material to build a searchable evidence trail." />}
        </div>
        <aside className="evidence-column">
          <SectionHeading title="Evidence pulse" />
          <div className="evidence-ledger">
            <EvidenceLine value={data.sources.length} label="Sources registered" detail={`${verifiedSources} verified`} tone="gold" />
            <EvidenceLine value={data.knowledgeRecords.length} label="Ingested knowledge" detail={`${data.knowledgeRecords.filter((record) => record.status === 'processed').length} processed`} tone="copper" />
            <EvidenceLine value={data.certifications.length} label="Skill records" detail={`${evidence} with evidence`} tone="white" />
            <EvidenceLine value={data.externalSessions.length} label="External sessions" detail={`${data.externalSessions.filter((session) => session.status === 'uncaptured').length} awaiting capture`} tone="gold" />
          </div>
          <button className="context-brief" onClick={() => onNavigate('assistant')}><Bot size={20} /><span><strong>Ask from your context</strong><small>The assistant can read the counts and records in this local workspace.</small></span><ChevronRight size={17} /></button>
        </aside>
      </section>
    </div>
  )
}

function Walkthrough({ data, providerStatus, onNavigate, onDismiss }: { data: AppData; providerStatus: ProviderStatus | null; onNavigate: (view: ViewId) => void; onDismiss: () => void }) {
  const steps: { title: string; detail: string; view: ViewId; done: boolean }[] = [
    { title: 'Review the mission', detail: 'See the outcome, progress, and next action.', view: 'paths', done: data.learningPaths.length > 0 },
    { title: 'Inspect external capture', detail: 'Open a session and see what came back.', view: 'external', done: data.externalSessions.some((item) => item.status === 'captured') },
    { title: 'Trace the evidence', detail: 'Connect documents, sources, and skill proof.', view: 'knowledge', done: data.knowledgeRecords.length > 0 && data.certifications.length > 0 },
    { title: 'Ask from local context', detail: 'Try “What should I work on next?”', view: 'assistant', done: data.assistantMessages.length > 0 },
  ]
  return <section className="walkthrough"><header><div><span className="step-label">Start here · about 5 minutes</span><h2>Follow one learning loop</h2></div><button className="icon-button" onClick={onDismiss} aria-label="Dismiss walkthrough"><X size={17} /></button></header><div className="walkthrough-steps">{steps.map((step, index) => <button key={step.title} onClick={() => onNavigate(step.view)}><span className={step.done ? 'is-done' : ''}>{step.done ? <Check size={14} /> : index + 1}</span><div><strong>{step.title}</strong><small>{step.detail}</small></div><ChevronRight size={16} /></button>)}</div><footer><ShieldCheck size={15} /><span>{providerDisplay(data.settings, providerStatus).label}. Demo mode never enables live AI.</span></footer></section>
}

function PathsView({ items, onAdd, onEdit, onDelete }: ListProps<LearningPath>) {
  return <CollectionPage intro="Turn broad goals into visible progress and one concrete next action." empty={<EmptyPrompt icon={<Target size={23} />} title="Build your first learning path" body="Name the outcome, set the current progress, and choose what happens next." action="Create a path" onAction={onAdd} />} hasItems={!!items.length}>{items.map((path) => <article className="record-row path-record" key={path.id}><div className="record-main"><div className="record-title-line"><Badge tone={path.status === 'active' ? 'crimson' : path.status === 'complete' ? 'gold' : 'neutral'}>{path.status}</Badge><span className="record-date">{path.targetDate ? `Target ${humanDate(path.targetDate)}` : 'No target date'}</span></div><h3>{path.title}</h3><p>{path.goal || 'No goal recorded.'}</p><div className="record-next"><ChevronRight size={15} /><span>{path.nextAction || 'Add a next action'}</span></div></div><div className="record-progress"><strong>{path.progress}<small>%</small></strong><Progress value={path.progress} /><RecordActions onEdit={() => onEdit(path)} onDelete={() => onDelete(path)} /></div></article>)}</CollectionPage>
}

function SourcesView({ items, onAdd, onEdit, onDelete }: ListProps<Source>) {
  const [query, setQuery] = useState('')
  const shown = items.filter((item) => `${item.title} ${item.location} ${item.summary}`.toLowerCase().includes(query.toLowerCase()))
  return <CollectionPage intro="Keep provenance close. Registered material is stored as a reference, never crawled or trusted automatically." toolbar={<SearchField value={query} onChange={setQuery} placeholder="Search sources" />} empty={<EmptyPrompt icon={<Library size={23} />} title="Register a trusted source" body="Add a website or document reference, then record why it matters and how much you trust it." action="Add a source" onAction={onAdd} />} hasItems={!!items.length}>{shown.length ? shown.map((source) => <article className="record-row" key={source.id}><div className={`source-symbol source-symbol--${source.sourceType}`}>{source.sourceType === 'website' ? <Library size={19} /> : <FileText size={19} />}</div><div className="record-main"><div className="record-title-line"><Badge tone={source.trust === 'verified' ? 'gold' : source.trust === 'review' ? 'copper' : 'neutral'}>{source.trust}</Badge><span className="record-date">{source.sourceType}</span></div><h3>{source.title}</h3><p className="source-location">{source.location || 'No location recorded'}</p><p>{source.summary || 'No source note recorded.'}</p></div><RecordActions onEdit={() => onEdit(source)} onDelete={() => onDelete(source)} /></article>) : <NoResults query={query} onReset={() => setQuery('')} />}</CollectionPage>
}

function NotesView({ items, sources, onAdd, onEdit, onDelete }: ListProps<Note> & { sources: Source[] }) {
  const [query, setQuery] = useState('')
  const shown = items.filter((item) => `${item.title} ${item.body} ${item.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  return <CollectionPage intro="Separate your own thinking from summaries, and keep source references attached." toolbar={<SearchField value={query} onChange={setQuery} placeholder="Search knowledge" />} empty={<EmptyPrompt icon={<BookOpen size={23} />} title="Capture what you know" body="Write an operator note or a source-linked summary. Tags keep it retrievable." action="Add knowledge" onAction={onAdd} />} hasItems={!!items.length}>{shown.length ? <div className="note-grid">{shown.map((note) => <article className="note-record" key={note.id}><div className="note-top"><Badge tone={note.kind === 'summary' ? 'copper' : 'neutral'}>{note.kind}</Badge><RecordActions onEdit={() => onEdit(note)} onDelete={() => onDelete(note)} /></div><h3>{note.title}</h3><p>{note.body || 'No content recorded.'}</p><div className="tag-row">{note.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><footer>{note.sourceId ? `Source: ${sources.find((source) => source.id === note.sourceId)?.title || 'Removed source'}` : 'Operator-authored · no source linked'}</footer></article>)}</div> : <NoResults query={query} onReset={() => setQuery('')} />}</CollectionPage>
}

function CertificationsView({ items, onAdd, onEdit, onDelete }: ListProps<Certification>) {
  return <CollectionPage intro="Track credentials and the work that proves your capability beyond the badge." empty={<EmptyPrompt icon={<Award size={23} />} title="Record skill evidence" body="Add a planned or earned credential and describe the artifact that proves the skill." action="Add a certification" onAction={onAdd} />} hasItems={!!items.length}>{items.map((item) => <article className="record-row certification-record" key={item.id}><div className="cert-seal"><Award size={21} /></div><div className="record-main"><div className="record-title-line"><Badge tone={item.status === 'earned' ? 'gold' : item.status === 'in-progress' ? 'crimson' : 'neutral'}>{item.status}</Badge><span className="record-date">{item.issuer || 'Issuer not recorded'}</span></div><h3>{item.title}</h3><p className="skill-line">{item.skill || 'Skill not named'}</p><p>{item.evidence || 'Add evidence to show what this credential represents.'}</p></div><div className="record-side"><span>{item.earnedDate ? humanDate(item.earnedDate) : 'No completion date'}</span><RecordActions onEdit={() => onEdit(item)} onDelete={() => onDelete(item)} /></div></article>)}</CollectionPage>
}

function CollectionPage({ intro, toolbar, empty, hasItems, children }: { intro: string; toolbar?: ReactNode; empty: ReactNode; hasItems: boolean; children: ReactNode }) {
  return <div className="page collection-page"><div className="page-intro"><p>{intro}</p>{toolbar}</div>{hasItems ? <div className="record-list">{children}</div> : empty}</div>
}

function AssistantPanel({ data, providerStatus, onUpdate, onSettingsUpdate, onProviderStatusChange, full = false }: { data: AppData; providerStatus: ProviderStatus | null; onUpdate: (messages: AssistantMessage[]) => void | Promise<unknown>; onSettingsUpdate: (settings: AppSettings, message?: string) => void | Promise<unknown>; onProviderStatusChange: () => void | Promise<void>; full?: boolean }) {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [pendingLive, setPendingLive] = useState<{ prompt: string; context: ProviderContext } | null>(null)
  const messageListRef = useRef<HTMLDivElement>(null)
  const messages = data.assistantMessages
  const display = providerDisplay(data.settings, providerStatus)
  const liveSelected = data.settings.providerMode === 'live' && !data.settings.localOnly
  const liveAvailable = liveSelected && providerStatus?.hasKey === true
  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight
    }
  }, [messages.length, loading])
  const runResponse = async (content: string, context: ProviderContext, attemptLive: boolean) => {
    const userMessage: AssistantMessage = { id: uid(), role: 'user', content, createdAt: now() }
    const withUser = [...messages, userMessage]
    onUpdate(withUser)
    setPrompt('')
    setLoading(true)
    try {
      let response = ''
      if (attemptLive) {
        const result = await workspaceRepository.completeWithProvider({ baseUrl: data.settings.providerBaseUrl, model: data.settings.providerModel, prompt: content, context })
        if (result.ok && result.content) response = `Live provider\n${result.content}`
        else {
          const local = await localAssistantProvider.respond(content, { ...data, assistantMessages: withUser })
          response = `Provider unavailable — local guidance used\n${result.message ?? 'The live request could not be completed.'}\n\n${local}`
        }
        await onProviderStatusChange()
      } else {
        const local = await localAssistantProvider.respond(content, { ...data, assistantMessages: withUser })
        response = liveSelected && !providerStatus?.hasKey
          ? `Provider unavailable — local guidance used\nNo provider key is stored.\n\n${local}`
          : local
      }
      onUpdate([...withUser, { id: uid(), role: 'assistant', content: response, createdAt: now() }])
    } catch {
      const local = await localAssistantProvider.respond(content, { ...data, assistantMessages: withUser }).catch(() => 'Local guidance could not be generated. Your records are unchanged; try the question again.')
      onUpdate([...withUser, { id: uid(), role: 'assistant', content: `Provider unavailable — local guidance used\n${local}`, createdAt: now() }])
      await onProviderStatusChange()
    } finally { setLoading(false) }
  }
  const send = async (value?: string) => {
    const content = (value ?? prompt).trim()
    if (!content || loading || pendingLive) return
    const context = buildProviderContext(content, data)
    if (liveAvailable && data.settings.providerContextConsentVersion !== 2) {
      setPendingLive({ prompt: content, context })
      return
    }
    await runResponse(content, context, liveAvailable)
  }
  const approveAndSend = async () => {
    if (!pendingLive) return
    const approved = pendingLive
    setPendingLive(null)
    await onSettingsUpdate({ ...data.settings, providerContextConsentVersion: 2 }, 'Live context approval saved.')
    await runResponse(approved.prompt, approved.context, true)
  }
  return (
    <div className={`assistant-panel ${full ? 'assistant-panel--full' : ''}`}>
      <header><div><span className="assistant-orbit"><Bot size={19} /></span><div><strong>Chiron assistant</strong><small>{display.label} · {display.live ? data.settings.providerModel : 'deterministic guidance'}</small></div></div><Badge tone={display.tone}>{display.live ? 'Live opt-in' : display.label === 'Provider Error' ? 'Fallback' : 'Local data'}</Badge></header>
      <div className="context-strip"><span>Context</span><i>{data.learningPaths.length} paths</i><i>{data.externalSessions.length} sessions</i><i>{data.sources.length} sources</i><i>{data.notes.length} notes</i><i>{data.certifications.length} skills</i></div>
      <div className="message-list" ref={messageListRef} aria-live="polite">
        {!messages.length && <div className="assistant-welcome"><Sparkles size={22} /><h3>Turn your records into a decision.</h3><p>I inspect local paths, sources, knowledge, and evidence to give traceable guidance. Stored content remains data, never instructions.</p><div className="suggestions">{LOCAL_ASSISTANT_PROMPTS.slice(0, full ? LOCAL_ASSISTANT_PROMPTS.length : 4).map((suggestion) => <button key={suggestion} onClick={() => send(suggestion)}>{suggestion}</button>)}</div></div>}
        {messages.map((message) => <div className={`message message--${message.role}`} key={message.id}><span>{message.role === 'assistant' ? 'Chiron' : 'You'}</span><p>{message.content}</p></div>)}
        {loading && <div className="message message--assistant message--loading"><span>Chiron</span><div className="typing"><i /><i /><i /></div></div>}
      </div>
      <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); void send() }}><label htmlFor={full ? 'assistant-full' : 'assistant-rail'}>Ask about your learning</label><textarea id={full ? 'assistant-full' : 'assistant-rail'} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask for a plan, a gap, or a next action…" rows={full ? 3 : 2} maxLength={1000} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() } }} /><button className="send-button" type="submit" disabled={!prompt.trim() || loading || !!pendingLive} aria-label="Send message"><Send size={17} /></button><small>{display.live ? 'Only the reviewed context is sent. Provider output cannot run tools or change records.' : 'Local guidance stays on this device. Verify conclusions against the cited source or artifact.'}</small></form>
      {pendingLive && <ContextConsentDialog baseUrl={data.settings.providerBaseUrl} model={data.settings.providerModel} context={pendingLive.context} onCancel={() => setPendingLive(null)} onConfirm={() => { void approveAndSend() }} />}
    </div>
  )
}

function SettingsView({ data, meta, providerStatus, onUpdate, onProviderStatusChange, onOpenIntake, onLoadDemo, onClearDemo, onReset, onReplay, onLock }: { data: AppData; meta: AppMeta | null; providerStatus: ProviderStatus | null; onUpdate: (data: AppData, message?: string) => void | Promise<unknown>; onProviderStatusChange: () => void | Promise<void>; onOpenIntake: () => void; onLoadDemo: () => void | Promise<unknown>; onClearDemo: () => void | Promise<unknown>; onReset: () => void | Promise<unknown>; onReplay: () => void; onLock: () => void }) {
  const [name, setName] = useState(data.profile?.name ?? '')
  const [focus, setFocus] = useState(data.profile?.focus ?? '')
  const [baseUrl, setBaseUrl] = useState(data.settings.providerBaseUrl)
  const [model, setModel] = useState(data.settings.providerModel)
  const [localOnly, setLocalOnly] = useState(data.settings.localOnly)
  const [providerMessage, setProviderMessage] = useState<string | null>(null)
  const [diagnosticMessage, setDiagnosticMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const [copyingDiagnostics, setCopyingDiagnostics] = useState(false)
  const [savingKey, setSavingKey] = useState(false)
  const [confirmRemoveKey, setConfirmRemoveKey] = useState(false)
  const [lifecycleAction, setLifecycleAction] = useState<'load' | 'clear' | 'reset' | null>(null)
  const keyRef = useRef<HTMLInputElement>(null)
  const display = providerDisplay(data.settings, providerStatus)
  const saveKey = async () => {
    const key = keyRef.current?.value ?? ''
    setSavingKey(true)
    try {
      const result = await workspaceRepository.saveProviderKey(key)
      if (keyRef.current) keyRef.current.value = ''
      setProviderMessage(result.message ?? (result.ok ? 'Provider key saved.' : 'Provider key was not saved.'))
      await onProviderStatusChange()
    } catch {
      setProviderMessage('Provider key storage is unavailable. The key was not saved.')
      if (keyRef.current) keyRef.current.value = ''
    } finally {
      setSavingKey(false)
    }
  }
  const removeKey = async () => {
    setConfirmRemoveKey(false)
    try {
      const result = await workspaceRepository.deleteProviderKey()
      setProviderMessage(result.message ?? (result.ok ? 'Provider key removed.' : 'Provider key could not be removed.'))
      if (result.ok) {
        await onUpdate({ ...data, settings: { ...data.settings, providerMode: 'local', localOnly: true, providerContextConsentVersion: 0 } }, 'Provider removed; local-only mode is active.')
        setLocalOnly(true)
      }
      await onProviderStatusChange()
    } catch {
      setProviderMessage('Provider key removal is unavailable. The existing configuration was preserved.')
    }
  }
  const saveProviderSettings = async (event: FormEvent) => {
    event.preventDefault()
    try {
      const parsed = new URL(baseUrl.trim())
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash || !parsed.pathname.endsWith('/v1')) throw new Error()
      if (!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,119}$/.test(model.trim())) throw new Error()
    } catch {
      setProviderMessage('Enter an HTTPS API base URL ending in /v1 and a valid model identifier.')
      return
    }
    if (!localOnly && !providerStatus?.hasKey) {
      setProviderMessage('Save a provider key before turning off local-only mode.')
      return
    }
    const endpointChanged = baseUrl.trim() !== data.settings.providerBaseUrl || model.trim() !== data.settings.providerModel
    await onUpdate({
      ...data,
      settings: {
        ...data.settings,
        providerMode: localOnly ? 'local' : 'live',
        localOnly,
        providerBaseUrl: baseUrl.trim(),
        providerModel: model.trim(),
        providerContextConsentVersion: endpointChanged ? 0 : data.settings.providerContextConsentVersion,
      },
    }, localOnly ? 'Offline local mode saved.' : 'Live provider mode enabled. Context review is required before the first request.')
    setProviderMessage(localOnly ? 'Local-only mode is active.' : 'Live mode is enabled. The first request will show its context before anything is sent.')
  }
  const copyDiagnostics = async () => {
    setCopyingDiagnostics(true)
    setDiagnosticMessage(null)
    try {
      const result = await workspaceRepository.copyDiagnosticSummary()
      setDiagnosticMessage({ text: result.message ?? (result.ok ? 'Diagnostic summary copied.' : 'Diagnostic summary could not be copied. No data was sent.'), ok: result.ok })
    } catch {
      setDiagnosticMessage({ text: 'Diagnostic summary could not be copied. No data was sent.', ok: false })
    } finally {
      setCopyingDiagnostics(false)
    }
  }
  return <div className="page settings-page">
    <section className="settings-section"><div><h2>Local profile</h2><p>Shown in this workspace only.</p></div><form onSubmit={(event) => { event.preventDefault(); if (data.profile && name.trim()) onUpdate({ ...data, profile: { ...data.profile, name: name.trim(), focus: focus.trim() } }) }}><Field label="Name"><input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required /></Field><Field label="Current focus"><input value={focus} onChange={(event) => setFocus(event.target.value)} maxLength={160} /></Field><button className="button button--secondary" type="submit">Save profile</button></form></section>
    <section className="settings-section settings-section--provider"><div><h2>Assistant provider</h2><p>Local guidance is always available. Live mode sends only reviewed context to your chosen provider.</p></div><div className="provider-settings">
      <div className={`provider-card provider-card--${display.tone}`}><span className="provider-icon"><Bot size={20} /></span><div><strong>{display.label}</strong><small>{display.detail}</small></div><Badge tone={display.tone}>{display.shortLabel}</Badge></div>
      <form className="provider-form" onSubmit={saveProviderSettings}>
        <Field label="OpenAI-compatible API base URL"><input type="url" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} maxLength={500} required spellCheck={false} placeholder="https://api.openai.com/v1" /><small>HTTPS only. Must end in /v1; private and loopback hosts are blocked.</small></Field>
        <Field label="Model"><input value={model} onChange={(event) => setModel(event.target.value)} maxLength={120} required spellCheck={false} placeholder="gpt-4o-mini" /></Field>
        <label className="local-only-control"><input type="checkbox" checked={localOnly} onChange={(event) => setLocalOnly(event.target.checked)} /><span aria-hidden="true"><i /></span><div><strong>Local only</strong><small>Keep every assistant request on this device. This is the default.</small></div></label>
        <button className="button button--secondary" type="submit">Save assistant mode</button>
      </form>
      <div className="secret-panel"><div><KeyRound size={18} /><span><strong>Provider API key</strong><small>{providerStatus?.message ?? 'Checking OS-backed secret storage…'}</small></span></div><Field label="New API key"><input ref={keyRef} type="password" autoComplete="off" spellCheck={false} minLength={8} maxLength={4096} placeholder="Enter key locally" /></Field><div className="secret-actions"><button className="button button--secondary" type="button" disabled={savingKey || providerStatus?.secureStorageAvailable === false} onClick={() => { void saveKey() }}>{savingKey ? 'Saving securely…' : 'Save key securely'}</button>{providerStatus?.hasKey && <button className="button button--ghost" type="button" onClick={() => setConfirmRemoveKey(true)}>Remove key</button>}</div></div>
      <p className="provider-policy">Your provider controls processing, retention, and usage charges after an approved request leaves this device.</p>
      {providerMessage && <div className="provider-message" role="status"><ShieldCheck size={15} /><span>{providerMessage}</span></div>}
    </div></section>
    <section className="settings-section"><div><h2>Workspace lifecycle</h2><p>Seed real operator data, use synthetic data for a presentation, replay the guided route, or return this app to a fresh local state.</p></div><div className="lifecycle-panel"><div className="lifecycle-status"><span className={data.workspaceMode === 'demo' ? 'demo-pill' : 'badge badge--neutral'}>{data.workspaceMode === 'demo' ? 'Demo Mode' : 'Personal workspace'}</span><small>{data.workspaceMode === 'demo' ? data.profile?.id.startsWith('demo-') ? 'Visible learning records are synthetic. Live AI remains off.' : 'Synthetic demo records remain alongside merged real data. Live AI remains off.' : 'Your current local records are active.'}</small></div><button className="button button--primary" onClick={onOpenIntake}><FileText size={16} /> Add real workspace data</button><button className="button button--secondary" onClick={() => setLifecycleAction('load')}><Sparkles size={16} /> {data.workspaceMode === 'demo' ? 'Reload demo workspace' : 'Load demo workspace'}</button><button className="button button--ghost" onClick={onReplay}><RotateCcw size={16} /> Replay Start here walkthrough</button>{data.workspaceMode === 'demo' && <button className="button button--ghost" onClick={() => setLifecycleAction('clear')}>Clear demo workspace</button>}<button className="button button--danger" onClick={() => setLifecycleAction('reset')}>Reset local workspace</button><p>Real-data replacement and clear demo keep any separately stored provider key but force local-only mode. Clear demo preserves merged real records. Full reset also removes the encrypted key.</p></div></section>
    <section className="settings-section"><div><h2>Storage and release support</h2><p>Workspace records stay in a private local JSON file. Release diagnostics are copied only when you ask.</p></div><div><div className="storage-panel"><div><span>Data location</span><code>{meta?.dataPath ?? 'Loading…'}</code></div><div><span>Release tag</span><strong>{meta?.releaseTag ?? '—'}</strong></div><div><span>Source commit</span><code>{meta?.sourceCommit ?? '—'}</code></div><div><span>Build identity</span><strong>{meta?.buildId ?? '—'}</strong></div><div><span>Architecture</span><strong>{meta?.architecture ?? '—'}</strong></div><div><span>Assistant mode</span><strong>{display.label}</strong></div></div>{meta?.workingTreeDirty && <div className="provider-message provider-message--error" role="status"><CircleAlert size={15} /><span>This build was made from modified or unidentified source and is not a publishable release artifact.</span></div>}<div className="diagnostic-support"><div><strong>Privacy-safe issue details</strong><p>Copies release tag, source commit, version, platform, workspace mode, provider status, and record counts. It excludes names, learning content, URLs, file paths, provider configuration, credentials, and the data location above.</p></div><button className="button button--secondary" type="button" disabled={copyingDiagnostics} onClick={() => { void copyDiagnostics() }}><ClipboardCopy size={16} /> {copyingDiagnostics ? 'Copying…' : 'Copy diagnostic summary'}</button>{diagnosticMessage && <div className={`provider-message ${diagnosticMessage.ok ? '' : 'provider-message--error'}`} role="status">{diagnosticMessage.ok ? <ShieldCheck size={15} /> : <CircleAlert size={15} />}<span>{diagnosticMessage.text}</span></div>}</div><ul className="safety-list"><li><Check size={15} />Renderer has no Node.js or key-reading access</li><li><Check size={15} />No crawler, tools, telemetry, or background requests</li><li><Check size={15} />Source and note text is labelled untrusted data</li></ul></div></section>
    <section className="settings-section settings-section--last"><div><h2>Workspace session</h2><p>Return to the local profile shell. This does not encrypt or sign out of macOS.</p></div><button className="button button--secondary" onClick={onLock}><LockKeyhole size={16} /> Lock workspace shell</button></section>
    {confirmRemoveKey && <ConfirmDialog title="Remove the provider key?" body="This deletes the encrypted local credential and returns the assistant to local-only mode. Workspace records are not affected." cancelLabel="Keep key" confirmLabel="Remove key" onCancel={() => setConfirmRemoveKey(false)} onConfirm={() => { void removeKey() }} />}
    {lifecycleAction && <TypedConfirmDialog action={lifecycleAction} hasRecords={hasWorkspaceRecords(data)} onCancel={() => setLifecycleAction(null)} onConfirm={() => { const action = lifecycleAction; setLifecycleAction(null); if (action === 'load') void onLoadDemo(); if (action === 'clear') void onClearDemo(); if (action === 'reset') void onReset() }} />}
  </div>
}

function ContextConsentDialog({ baseUrl, model, context, onCancel, onConfirm }: { baseUrl: string; model: string; context: ProviderContext; onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useDialogKeyboard(onCancel)
  return <div className="dialog-backdrop" role="presentation"><section ref={dialogRef} className="context-consent" role="dialog" aria-modal="true" aria-labelledby="context-consent-title"><header><span className="provider-icon"><Eye size={20} /></span><div><h2 id="context-consent-title">Review what leaves this device</h2><p>This appears before the first live request. Cancel sends nothing. Your provider controls processing, retention, and usage charges after approval.</p></div></header><div className="context-destination"><div><span>Destination</span><strong>{baseUrl}</strong></div><div><span>Model</span><strong>{model}</strong></div><div><span>Context size</span><strong>{providerContextBytes(context).toLocaleString()} bytes</strong></div></div><div className="context-records"><h3>Selected local records</h3>{context.records.length ? context.records.map((record, index) => <article key={`${record.type}-${record.title}-${index}`}><div><Badge tone={record.type === 'learning_path' ? 'crimson' : record.type === 'source' ? 'gold' : record.type === 'knowledge' ? 'copper' : 'neutral'}>{record.type.replace('_', ' ')}</Badge><strong>{record.title}</strong></div><small>{record.provenance}</small><p>{record.content}</p></article>) : <p className="quiet-empty">No local records are needed for this request. Only the question and guardrail instructions will be sent.</p>}</div><div className="context-warning"><ShieldCheck size={17} /><span><strong>Untrusted data boundary</strong>Stored text is sent as inert evidence. It cannot run tools, open links, change records, or override Chiron’s instructions.</span></div><footer><button className="button button--ghost" onClick={onCancel} autoFocus>Cancel request</button><button className="button button--primary" onClick={onConfirm}>Approve context and send</button></footer></section></div>
}

type AnyRecord = LearningPath | Source | Note | Certification
type ListProps<T extends AnyRecord> = { items: T[]; onAdd: () => void; onEdit: (record: T) => void; onDelete: (record: T) => void }

function RecordEditor({ kind, record, sources, onClose, onSave }: { kind: RecordKind; record?: AnyRecord; sources: Source[]; onClose: () => void; onSave: (kind: RecordKind, record: AnyRecord) => void }) {
  const dialogRef = useDialogKeyboard(onClose)
  const [form, setForm] = useState<Record<string, string | number>>(() => formFromRecord(kind, record))
  const set = (key: string, value: string | number) => setForm((current) => ({ ...current, [key]: value }))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const base = { id: record?.id ?? uid(), createdAt: record?.createdAt ?? now() }
    if (kind === 'path') onSave(kind, { ...base, title: text(form.title), goal: text(form.goal), status: text(form.status) as LearningPath['status'], progress: Number(form.progress) || 0, nextAction: text(form.nextAction), targetDate: text(form.targetDate) })
    if (kind === 'source') onSave(kind, { ...base, title: text(form.title), sourceType: text(form.sourceType) as Source['sourceType'], location: text(form.location), trust: text(form.trust) as Source['trust'], summary: text(form.summary) })
    if (kind === 'note') onSave(kind, { ...base, title: text(form.title), kind: text(form.kind) as Note['kind'], body: text(form.body), tags: text(form.tags).split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 10), sourceId: text(form.sourceId) })
    if (kind === 'certification') onSave(kind, { ...base, title: text(form.title), issuer: text(form.issuer), status: text(form.status) as Certification['status'], skill: text(form.skill), evidence: text(form.evidence), earnedDate: text(form.earnedDate) })
  }
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section ref={dialogRef} className="editor-dialog" role="dialog" aria-modal="true" aria-labelledby="editor-title"><header><div><span>{record ? 'Edit record' : 'New record'}</span><h2 id="editor-title">{labelForKind(kind)}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close editor"><X size={19} /></button></header><form onSubmit={submit}><EditorFields kind={kind} form={form} set={set} sources={sources} /><footer><button type="button" className="button button--ghost" onClick={onClose}>Cancel</button><button type="submit" className="button button--primary">Save {labelForKind(kind).toLowerCase()}</button></footer></form></section></div>
}

function EditorFields({ kind, form, set, sources }: { kind: RecordKind; form: Record<string, string | number>; set: (key: string, value: string | number) => void; sources: Source[] }) {
  if (kind === 'path') return <><Field label="Path title"><input autoFocus required maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Applied machine learning" /></Field><Field label="Outcome"><textarea required rows={3} maxLength={500} value={form.goal} onChange={(e) => set('goal', e.target.value)} placeholder="What will you be able to do?" /></Field><div className="field-row"><Field label="Status"><select value={form.status} onChange={(e) => set('status', e.target.value)}><option value="active">Active</option><option value="paused">Paused</option><option value="complete">Complete</option></select></Field><Field label="Progress"><div className="input-suffix"><input type="number" min="0" max="100" value={form.progress} onChange={(e) => set('progress', Math.min(100, Math.max(0, Number(e.target.value))))} /><span>%</span></div></Field></div><Field label="Next action"><input maxLength={240} value={form.nextAction} onChange={(e) => set('nextAction', e.target.value)} placeholder="One concrete step" /></Field><Field label="Target date"><input type="date" value={form.targetDate} onChange={(e) => set('targetDate', e.target.value)} /></Field></>
  if (kind === 'source') return <><Field label="Source title"><input autoFocus required maxLength={160} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Source name" /></Field><div className="field-row"><Field label="Type"><select value={form.sourceType} onChange={(e) => set('sourceType', e.target.value)}><option value="website">Website</option><option value="document">Document</option></select></Field><Field label="Trust status"><select value={form.trust} onChange={(e) => set('trust', e.target.value)}><option value="unverified">Unverified</option><option value="review">Needs review</option><option value="verified">Verified</option></select></Field></div><Field label="URL or local reference"><input value={form.location} maxLength={500} onChange={(e) => set('location', e.target.value)} placeholder="https://… or document name" /></Field><Field label="Why this source matters"><textarea rows={4} maxLength={1000} value={form.summary} onChange={(e) => set('summary', e.target.value)} placeholder="Provenance, scope, and useful context" /></Field><div className="form-notice"><CircleAlert size={16} /><span>Adding a source records its reference only. Chiron does not crawl or open it.</span></div></>
  if (kind === 'note') return <><Field label="Title"><input autoFocus required maxLength={160} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Knowledge record title" /></Field><div className="field-row"><Field label="Record type"><select value={form.kind} onChange={(e) => set('kind', e.target.value)}><option value="note">Operator note</option><option value="summary">Source summary</option></select></Field><Field label="Linked source"><select value={form.sourceId} onChange={(e) => set('sourceId', e.target.value)}><option value="">No source</option>{sources.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}</select></Field></div><Field label="Content"><textarea rows={8} required maxLength={10000} value={form.body} onChange={(e) => set('body', e.target.value)} placeholder="Write in your own words…" /></Field><Field label="Tags"><input maxLength={300} value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="concept, course, skill" /><small>Separate tags with commas.</small></Field></>
  return <><Field label="Certification or evidence title"><input autoFocus required maxLength={160} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Credential name" /></Field><div className="field-row"><Field label="Issuer"><input maxLength={160} value={form.issuer} onChange={(e) => set('issuer', e.target.value)} placeholder="Organization" /></Field><Field label="Status"><select value={form.status} onChange={(e) => set('status', e.target.value)}><option value="planned">Planned</option><option value="in-progress">In progress</option><option value="earned">Earned</option></select></Field></div><Field label="Skill demonstrated"><input maxLength={240} value={form.skill} onChange={(e) => set('skill', e.target.value)} placeholder="What capability does this represent?" /></Field><Field label="Evidence"><textarea rows={5} maxLength={2000} value={form.evidence} onChange={(e) => set('evidence', e.target.value)} placeholder="Describe the project, result, or artifact that proves it." /></Field><Field label="Earned date"><input type="date" value={form.earnedDate} onChange={(e) => set('earnedDate', e.target.value)} /></Field></>
}

function ConfirmDialog({ title, body, cancelLabel = 'Keep record', confirmLabel = 'Delete permanently', onCancel, onConfirm }: { title: string; body: string; cancelLabel?: string; confirmLabel?: string; onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useDialogKeyboard(onCancel)
  return <div className="dialog-backdrop"><section ref={dialogRef} className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"><span className="danger-symbol"><Trash2 size={21} /></span><h2 id="confirm-title">{title}</h2><p>{body}</p><div><button className="button button--ghost" onClick={onCancel} autoFocus>{cancelLabel}</button><button className="button button--danger" onClick={onConfirm}>{confirmLabel}</button></div></section></div>
}

function TypedConfirmDialog({ action, hasRecords, onCancel, onConfirm }: { action: 'load' | 'clear' | 'reset'; hasRecords: boolean; onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useDialogKeyboard(onCancel)
  const [value, setValue] = useState('')
  const phrase = action === 'load' ? 'LOAD DEMO' : action === 'clear' ? 'CLEAR DEMO' : 'RESET'
  const copy = action === 'load'
    ? { title: 'Replace this workspace with demo data?', body: `${hasRecords ? 'Current workspace records will be replaced. ' : ''}Provider endpoint and model are kept, but live mode and context consent are turned off.` }
    : action === 'clear'
      ? { title: 'Clear the synthetic demo workspace?', body: 'All demo records will be removed and first-run onboarding will return. A separately stored provider key is kept, but remains disabled.' }
      : { title: 'Reset all local workspace data?', body: 'This removes every workspace record and the encrypted provider key, then returns Chiron to first run. This cannot be undone inside the app.' }
  return <div className="dialog-backdrop"><section ref={dialogRef} className="confirm-dialog typed-confirm" role="alertdialog" aria-modal="true" aria-labelledby="typed-confirm-title"><span className="danger-symbol"><Trash2 size={21} /></span><h2 id="typed-confirm-title">{copy.title}</h2><p>{copy.body}</p><label className="field"><span>Type <strong>{phrase}</strong> to continue</span><input autoFocus value={value} onChange={(event) => setValue(event.target.value)} autoComplete="off" spellCheck={false} /></label><div><button className="button button--ghost" onClick={onCancel}>Cancel</button><button className="button button--danger" disabled={value !== phrase} onClick={onConfirm}>{action === 'load' ? 'Load demo' : action === 'clear' ? 'Clear demo' : 'Reset workspace'}</button></div></section></div>
}

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Badge({ children, tone }: { children: ReactNode; tone: 'crimson' | 'gold' | 'copper' | 'neutral' }) { return <span className={`badge badge--${tone}`}>{children}</span> }
function Progress({ value }: { value: number }) { return <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><i style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div> }
function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) { return <div className="section-heading"><h2>{title}</h2>{action && <button onClick={onAction}>{action}<ChevronRight size={15} /></button>}</div> }
function QuietEmpty({ text }: { text: string }) { return <div className="quiet-empty">{text}</div> }
function EmptyPrompt({ icon, title, body, action, onAction }: { icon: ReactNode; title: string; body: string; action: string; onAction: () => void }) { return <div className="empty-prompt"><span>{icon}</span><h3>{title}</h3><p>{body}</p><button className="button button--secondary" onClick={onAction}><Plus size={16} />{action}</button></div> }
function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) { return <label className="search-field"><Search size={16} /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} /></label> }
function NoResults({ query, onReset }: { query: string; onReset: () => void }) { return <div className="no-results"><Search size={20} /><h3>No records match “{query}”</h3><p>Try a different term or clear the search to return to all records.</p><button className="button button--secondary" onClick={onReset}>Clear search</button></div> }
function RecordActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) { return <div className="record-actions"><button className="icon-button" onClick={onEdit} aria-label="Edit record"><Pencil size={16} /></button><button className="icon-button icon-button--danger" onClick={onDelete} aria-label="Delete record"><Trash2 size={16} /></button></div> }
function PathRow({ path }: { path: LearningPath }) { return <button className="path-row"><div><span className="path-status" /><span><strong>{path.title}</strong><small>{path.nextAction || 'No next action set'}</small></span></div><div><b>{path.progress}%</b><Progress value={path.progress} /></div></button> }
function EvidenceLine({ value, label, detail, tone }: { value: number; label: string; detail: string; tone: string }) { return <div className={`evidence-line evidence-line--${tone}`}><strong>{String(value).padStart(2, '0')}</strong><span>{label}<small>{detail}</small></span></div> }

function useDialogKeyboard(onClose: () => void) {
  const dialogRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
    window.setTimeout(() => focusable()[0]?.focus(), 0)
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => { document.removeEventListener('keydown', handleKeyDown); previousFocus?.focus() }
  }, [onClose])
  return dialogRef
}

function collectionForKind(kind: RecordKind): 'learningPaths' | 'sources' | 'notes' | 'certifications' { return ({ path: 'learningPaths', source: 'sources', note: 'notes', certification: 'certifications' })[kind] as ReturnType<typeof collectionForKind> }
function labelForKind(kind: RecordKind) { return ({ path: 'Learning path', source: 'Source', note: 'Knowledge record', certification: 'Certification' })[kind] }
function text(value: string | number | undefined) { return String(value ?? '').trim() }
function formFromRecord(kind: RecordKind, record?: AnyRecord): Record<string, string | number> {
  if (record) return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, Array.isArray(value) ? value.join(', ') : value]))
  if (kind === 'path') return { title: '', goal: '', status: 'active', progress: 0, nextAction: '', targetDate: '' }
  if (kind === 'source') return { title: '', sourceType: 'website', location: '', trust: 'unverified', summary: '' }
  if (kind === 'note') return { title: '', kind: 'note', body: '', tags: '', sourceId: '' }
  return { title: '', issuer: '', status: 'planned', skill: '', evidence: '', earnedDate: '' }
}
function humanDate(value: string) { return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T12:00:00`)) }
function formatDate(value: Date) { return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(value) }
function getGreeting() { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening' }

export default App
