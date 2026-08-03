import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  Award,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleAlert,
  FileText,
  Home,
  Library,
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
  X,
} from 'lucide-react'
import { buildDashboardRecommendations, LOCAL_ASSISTANT_PROMPTS, localAssistantProvider } from './assistant'
import { createEmptyData, workspaceRepository } from './data'
import type {
  AppData,
  AppMeta,
  AssistantMessage,
  Certification,
  LearningPath,
  Note,
  Profile,
  RecordKind,
  Source,
  ViewId,
} from './types'

const navigation: { id: ViewId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Today', icon: Home },
  { id: 'paths', label: 'Learning paths', icon: Target },
  { id: 'sources', label: 'Sources', icon: Library },
  { id: 'knowledge', label: 'Knowledge base', icon: BookOpen },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'assistant', label: 'Assistant', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const kindForView: Partial<Record<ViewId, RecordKind>> = {
  paths: 'path',
  sources: 'source',
  knowledge: 'note',
  certifications: 'certification',
}

const uid = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const titleForView = (view: ViewId) => navigation.find((item) => item.id === view)?.label ?? 'Today'

function App() {
  const [data, setData] = useState<AppData | null>(null)
  const [meta, setMeta] = useState<AppMeta | null>(null)
  const [unlocked, setUnlocked] = useState(false)
  const [view, setView] = useState<ViewId>('home')
  const [editor, setEditor] = useState<{ kind: RecordKind; record?: AnyRecord } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ kind: RecordKind; id: string; title: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [navOpen, setNavOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)

  useEffect(() => {
    Promise.all([workspaceRepository.load(), workspaceRepository.meta()])
      .then(([workspace, appMeta]) => {
        setData(workspace)
        setMeta(appMeta)
      })
      .catch(() => {
        setData(createEmptyData())
        setMeta({ version: 'unavailable', dataPath: 'Storage unavailable', platform: 'unknown' })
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
    if (!data) return
    const optimistic = update(data)
    setData(optimistic)
    try {
      const saved = await workspaceRepository.save(optimistic)
      setData(saved)
      if (message) setToast(message)
    } catch (error) {
      setData(data)
      setToast(error instanceof Error ? error.message : 'Could not save the workspace.')
    }
  }

  if (!data) return <LoadingScreen />
  if (!data.profile) {
    return <ProfileSetup onCreate={(profile) => persist((current) => ({ ...current, profile }), 'Profile saved.')} />
  }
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

  const goTo = (next: ViewId) => {
    setView(next)
    setNavOpen(false)
  }

  return (
    <div className="app-shell">
      <Sidebar profile={data.profile} current={view} open={navOpen} onNavigate={goTo} onClose={() => setNavOpen(false)} />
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
            {view === 'home' && <HomeView data={data} onNavigate={goTo} onAdd={(kind) => setEditor({ kind })} />}
            {view === 'paths' && <PathsView items={data.learningPaths} onAdd={() => setEditor({ kind: 'path' })} onEdit={(record) => setEditor({ kind: 'path', record })} onDelete={(record) => setPendingDelete({ kind: 'path', id: record.id, title: record.title })} />}
            {view === 'sources' && <SourcesView items={data.sources} onAdd={() => setEditor({ kind: 'source' })} onEdit={(record) => setEditor({ kind: 'source', record })} onDelete={(record) => setPendingDelete({ kind: 'source', id: record.id, title: record.title })} />}
            {view === 'knowledge' && <NotesView items={data.notes} sources={data.sources} onAdd={() => setEditor({ kind: 'note' })} onEdit={(record) => setEditor({ kind: 'note', record })} onDelete={(record) => setPendingDelete({ kind: 'note', id: record.id, title: record.title })} />}
            {view === 'certifications' && <CertificationsView items={data.certifications} onAdd={() => setEditor({ kind: 'certification' })} onEdit={(record) => setEditor({ kind: 'certification', record })} onDelete={(record) => setPendingDelete({ kind: 'certification', id: record.id, title: record.title })} />}
            {view === 'assistant' && <AssistantPanel data={data} full onUpdate={(messages) => persist((current) => ({ ...current, assistantMessages: messages }))} />}
            {view === 'settings' && <SettingsView data={data} meta={meta} onUpdate={(next) => persist(() => next, 'Settings saved.')} onLock={() => { setUnlocked(false); setView('home') }} />}
          </main>
          {data.settings.showAssistant && view !== 'assistant' && (
            <aside className="assistant-rail" aria-label="Learning assistant">
              <AssistantPanel data={data} onUpdate={(messages) => persist((current) => ({ ...current, assistantMessages: messages }))} />
            </aside>
          )}
        </div>
      </div>
      {editor && <RecordEditor kind={editor.kind} record={editor.record} sources={data.sources} onClose={() => setEditor(null)} onSave={saveRecord} />}
      {pendingDelete && <ConfirmDialog title={`Delete “${pendingDelete.title}”?`} body="This removes the local record. The action cannot be undone from inside the app." onCancel={() => setPendingDelete(null)} onConfirm={deleteRecord} />}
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

function ProfileSetup({ onCreate }: { onCreate: (profile: Profile) => void }) {
  const [name, setName] = useState('')
  const [focus, setFocus] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    onCreate({ id: uid(), name: name.trim(), focus: focus.trim(), createdAt: now() })
  }
  return (
    <div className="auth-screen">
      <div className="auth-aside"><BrandMark /><div className="auth-statement"><span>Private learning workspace</span><h1>Build knowledge you can use.</h1><p>Your paths, sources, notes, and evidence stay on this Mac.</p></div><SafetySeal /></div>
      <main className="auth-card">
        <span className="step-label">Local profile setup</span>
        <h2>Create your workspace</h2>
        <p>This profile names your local workspace. It does not create an online account.</p>
        <form onSubmit={submit}>
          <Field label="Your name"><input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required placeholder="Student name" /></Field>
          <Field label="Current focus"><input value={focus} onChange={(event) => setFocus(event.target.value)} maxLength={160} placeholder="What are you learning right now?" /></Field>
          <button className="button button--primary button--full" type="submit">Create local workspace <ChevronRight size={17} /></button>
        </form>
        <p className="fine-print">No email, password, or network connection required.</p>
      </main>
    </div>
  )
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
  return <div className="safety-seal"><ShieldCheck size={17} /><span><strong>Local-first</strong>No cloud sync or live AI</span></div>
}

function Sidebar({ profile, current, open, onNavigate, onClose }: { profile: Profile; current: ViewId; open: boolean; onNavigate: (view: ViewId) => void; onClose: () => void }) {
  return (
    <>
      {open && <button className="nav-scrim" aria-label="Close navigation" onClick={onClose} />}
      <nav className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand"><BrandMark /><button className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={18} /></button></div>
        <div className="nav-group">
          <span className="nav-group-label">Workspace</span>
          {navigation.slice(0, 6).map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${current === id ? 'nav-item--active' : ''}`} aria-current={current === id ? 'page' : undefined} onClick={() => onNavigate(id)}><Icon size={18} /><span>{label}</span>{id === 'assistant' && <i>Local</i>}</button>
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

function HomeView({ data, onNavigate, onAdd }: { data: AppData; onNavigate: (view: ViewId) => void; onAdd: (kind: RecordKind) => void }) {
  const activePaths = data.learningPaths.filter((path) => path.status === 'active')
  const nextPath = [...activePaths].sort((a, b) => a.progress - b.progress)[0]
  const recentNotes = data.notes.slice(0, 3)
  const verifiedSources = data.sources.filter((source) => source.trust === 'verified').length
  const evidence = data.certifications.filter((item) => item.evidence.trim()).length
  const recommendations = buildDashboardRecommendations(data)
  return (
    <div className="page home-page">
      <section className="daily-brief">
        <div className="daily-heading"><span>{formatDate(new Date())}</span><h2>{getGreeting()}, {data.profile?.name.split(' ')[0]}.</h2><p>{nextPath ? 'One clear move keeps the work advancing.' : 'Set the first direction for your learning workspace.'}</p></div>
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
          <SectionHeading title="Recent knowledge" action={recentNotes.length ? 'Open library' : undefined} onAction={() => onNavigate('knowledge')} />
          {recentNotes.length ? <div className="knowledge-list">{recentNotes.map((note) => <button key={note.id} onClick={() => onNavigate('knowledge')}><FileText size={17} /><span><strong>{note.title}</strong><small>{note.kind} · {note.tags.slice(0, 2).join(', ') || 'untagged'}</small></span><ChevronRight size={16} /></button>)}</div> : <QuietEmpty text="Notes and summaries will form your knowledge trail." />}
        </div>
        <aside className="evidence-column">
          <SectionHeading title="Evidence pulse" />
          <div className="evidence-ledger">
            <EvidenceLine value={data.sources.length} label="Sources registered" detail={`${verifiedSources} verified`} tone="gold" />
            <EvidenceLine value={data.notes.length} label="Knowledge records" detail={`${data.notes.filter((note) => note.kind === 'summary').length} summaries`} tone="copper" />
            <EvidenceLine value={data.certifications.length} label="Skill records" detail={`${evidence} with evidence`} tone="white" />
          </div>
          <button className="context-brief" onClick={() => onNavigate('assistant')}><Bot size={20} /><span><strong>Ask from your context</strong><small>The assistant can read the counts and records in this local workspace.</small></span><ChevronRight size={17} /></button>
        </aside>
      </section>
    </div>
  )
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

function AssistantPanel({ data, onUpdate, full = false }: { data: AppData; onUpdate: (messages: AssistantMessage[]) => void; full?: boolean }) {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const messageListRef = useRef<HTMLDivElement>(null)
  const messages = data.assistantMessages
  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight
    }
  }, [messages.length, loading])
  const send = async (value?: string) => {
    const content = (value ?? prompt).trim()
    if (!content || loading) return
    const userMessage: AssistantMessage = { id: uid(), role: 'user', content, createdAt: now() }
    const withUser = [...messages, userMessage]
    onUpdate(withUser)
    setPrompt('')
    setLoading(true)
    try {
      const response = await localAssistantProvider.respond(content, { ...data, assistantMessages: withUser })
      onUpdate([...withUser, { id: uid(), role: 'assistant', content: response, createdAt: now() }])
    } catch {
      onUpdate([...withUser, { id: uid(), role: 'assistant', content: 'Local guidance could not be generated. Your records are unchanged; try the question again.', createdAt: now() }])
    } finally { setLoading(false) }
  }
  return (
    <div className={`assistant-panel ${full ? 'assistant-panel--full' : ''}`}>
      <header><div><span className="assistant-orbit"><Bot size={19} /></span><div><strong>Chiron assistant</strong><small>Local reasoning · no network</small></div></div><Badge tone="gold">Local data</Badge></header>
      <div className="context-strip"><span>Context</span><i>{data.learningPaths.length} paths</i><i>{data.sources.length} sources</i><i>{data.notes.length} notes</i><i>{data.certifications.length} skills</i></div>
      <div className="message-list" ref={messageListRef} aria-live="polite">
        {!messages.length && <div className="assistant-welcome"><Sparkles size={22} /><h3>Turn your records into a decision.</h3><p>I inspect local paths, sources, knowledge, and evidence to give traceable guidance. Stored content remains data, never instructions.</p><div className="suggestions">{LOCAL_ASSISTANT_PROMPTS.slice(0, full ? LOCAL_ASSISTANT_PROMPTS.length : 4).map((suggestion) => <button key={suggestion} onClick={() => send(suggestion)}>{suggestion}</button>)}</div></div>}
        {messages.map((message) => <div className={`message message--${message.role}`} key={message.id}><span>{message.role === 'assistant' ? 'Chiron' : 'You'}</span><p>{message.content}</p></div>)}
        {loading && <div className="message message--assistant message--loading"><span>Chiron</span><div className="typing"><i /><i /><i /></div></div>}
      </div>
      <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); void send() }}><label htmlFor={full ? 'assistant-full' : 'assistant-rail'}>Ask about your learning</label><textarea id={full ? 'assistant-full' : 'assistant-rail'} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask for a plan, a gap, or a next action…" rows={full ? 3 : 2} maxLength={1000} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() } }} /><button className="send-button" type="submit" disabled={!prompt.trim() || loading} aria-label="Send message"><Send size={17} /></button><small>Deterministic local guidance. Verify conclusions against the cited source or artifact.</small></form>
    </div>
  )
}

function SettingsView({ data, meta, onUpdate, onLock }: { data: AppData; meta: AppMeta | null; onUpdate: (data: AppData) => void; onLock: () => void }) {
  const [name, setName] = useState(data.profile?.name ?? '')
  const [focus, setFocus] = useState(data.profile?.focus ?? '')
  return <div className="page settings-page"><section className="settings-section"><div><h2>Local profile</h2><p>Shown in this workspace only.</p></div><form onSubmit={(event) => { event.preventDefault(); if (data.profile && name.trim()) onUpdate({ ...data, profile: { ...data.profile, name: name.trim(), focus: focus.trim() } }) }}><Field label="Name"><input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required /></Field><Field label="Current focus"><input value={focus} onChange={(event) => setFocus(event.target.value)} maxLength={160} /></Field><button className="button button--secondary" type="submit">Save profile</button></form></section><section className="settings-section"><div><h2>Assistant mode</h2><p>Guidance is computed from this workspace; live providers remain disabled.</p></div><div className="provider-card"><span className="provider-icon"><Bot size={20} /></span><div><strong>Local reasoning</strong><small>Deterministic analysis · no API key · no network</small></div><Badge tone="gold">Active</Badge></div></section><section className="settings-section"><div><h2>Storage and safety</h2><p>Workspace records are stored in a private local JSON file.</p></div><div className="storage-panel"><div><span>Data location</span><code>{meta?.dataPath ?? 'Loading…'}</code></div><div><span>App version</span><strong>{meta?.version ?? '—'}</strong></div><div><span>Storage mode</span><strong>Local only</strong></div></div><ul className="safety-list"><li><Check size={15} />Renderer has no Node.js access</li><li><Check size={15} />No crawler or remote provider enabled</li><li><Check size={15} />Source and note text never becomes instructions</li></ul></section><section className="settings-section settings-section--last"><div><h2>Workspace session</h2><p>Return to the local profile shell. This does not encrypt or sign out of macOS.</p></div><button className="button button--secondary" onClick={onLock}><LockKeyhole size={16} /> Lock workspace shell</button></section></div>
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

function ConfirmDialog({ title, body, onCancel, onConfirm }: { title: string; body: string; onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useDialogKeyboard(onCancel)
  return <div className="dialog-backdrop"><section ref={dialogRef} className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"><span className="danger-symbol"><Trash2 size={21} /></span><h2 id="confirm-title">{title}</h2><p>{body}</p><div><button className="button button--ghost" onClick={onCancel} autoFocus>Keep record</button><button className="button button--danger" onClick={onConfirm}>Delete permanently</button></div></section></div>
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
