import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  BookOpenCheck,
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  FilePlus2,
  FileText,
  Globe2,
  LockKeyhole,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { parseCaptureLinks, validateExternalSiteUrl, type ExternalCaptureInput } from './external-work'
import type { AppData, ExternalFileReference, ExternalSession, ExternalSite, ExternalSiteCategory } from './types'

const categoryLabels: Record<ExternalSiteCategory, string> = {
  course: 'Course',
  ai: 'AI workspace',
  code: 'Code',
  video: 'Video',
  documentation: 'Documentation',
  community: 'Community',
  other: 'Other',
}

type OperationResult = { ok: boolean; message?: string }

interface ExternalWorkViewProps {
  data: AppData
  onSaveSite: (site: ExternalSite) => Promise<boolean>
  onDeleteSite: (site: ExternalSite) => Promise<boolean>
  onOpenSite: (site: ExternalSite) => Promise<OperationResult>
  onCapture: (sessionId: string, input: ExternalCaptureInput) => Promise<boolean>
  onChooseFiles: () => Promise<{ ok: boolean; files?: ExternalFileReference[]; message?: string }>
  onImport: () => Promise<OperationResult>
  onExport: () => Promise<OperationResult>
}

export function ExternalWorkView({ data, onSaveSite, onDeleteSite, onOpenSite, onCapture, onChooseFiles, onImport, onExport }: ExternalWorkViewProps) {
  const [query, setQuery] = useState('')
  const [editingSite, setEditingSite] = useState<ExternalSite | 'new' | null>(null)
  const [deletingSite, setDeletingSite] = useState<ExternalSite | null>(null)
  const [capturingSession, setCapturingSession] = useState<ExternalSession | null>(null)
  const [busySiteId, setBusySiteId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const uncaptured = useMemo(() => [...data.externalSessions].filter((session) => session.status === 'uncaptured').sort((a, b) => b.openedAt.localeCompare(a.openedAt)), [data.externalSessions])
  const captured = useMemo(() => [...data.externalSessions].filter((session) => session.status === 'captured').sort((a, b) => b.capturedAt.localeCompare(a.capturedAt)), [data.externalSessions])
  const shownSites = data.externalSites.filter((site) => `${site.name} ${site.url} ${site.notes} ${categoryLabels[site.category]}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))

  const openSite = async (site: ExternalSite) => {
    setBusySiteId(site.id)
    const result = await onOpenSite(site)
    setMessage(result.message ?? (result.ok ? 'Opened in your default browser.' : 'The site could not be opened.'))
    setBusySiteId(null)
  }
  const runImport = async () => {
    const result = await onImport()
    setMessage(result.message ?? (result.ok ? 'External-work records imported.' : 'Import failed.'))
  }
  const runExport = async () => {
    const result = await onExport()
    setMessage(result.message ?? (result.ok ? 'External-work records exported.' : 'Export failed.'))
  }

  return <div className="page external-page">
    <section className="external-intro">
      <div><h2>Leave the app. Keep the evidence.</h2><p>Open trusted learning destinations in your default browser, then return here to capture what changed.</p></div>
      <div className="external-utility-actions">
        <button className="button button--ghost" onClick={() => { void runImport() }}><Upload size={15} />Import</button>
        <button className="button button--ghost" disabled={!data.externalSites.length && !data.externalSessions.length} onClick={() => { void runExport() }}><Download size={15} />Export</button>
        <button className="button button--primary" onClick={() => setEditingSite('new')}><Plus size={16} />Add learning site</button>
      </div>
    </section>

    {message && <div className="external-status-message" role="status"><Check size={15} /><span>{message}</span><button className="icon-button" aria-label="Dismiss message" onClick={() => setMessage(null)}><X size={14} /></button></div>}

    <section className={`return-queue ${uncaptured.length ? 'return-queue--active' : ''}`}>
      <header><div><h2>Return queue</h2><p>{uncaptured.length ? `${uncaptured.length} browser handoff${uncaptured.length === 1 ? '' : 's'} waiting to become local evidence.` : 'Nothing is waiting for capture.'}</p></div><span>{String(uncaptured.length).padStart(2, '0')} open</span></header>
      {uncaptured.length ? <div className="session-board" role="list">
        <div className="session-board-head" aria-hidden="true"><span>Opened</span><span>Learning site</span><span>Related path</span><span>Status</span><span>Action</span></div>
        {uncaptured.map((session) => <SessionRow key={session.id} session={session} data={data} onCapture={() => setCapturingSession(session)} />)}
      </div> : <div className="queue-clear"><BookOpenCheck size={20} /><span><strong>No sessions are waiting.</strong><small>Opening a site creates a session here. Capture it when you return.</small></span></div>}
    </section>

    <section className="site-directory">
      <div className="section-heading external-section-heading"><div><h2>Learning sites</h2><p>Credentials stay in your browser. Chiron stores only the directory record you create.</p></div>{data.externalSites.length > 3 && <label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search learning sites" aria-label="Search learning sites" /></label>}</div>
      {!data.externalSites.length ? <div className="external-empty"><Globe2 size={25} /><h3>Add the place where you already learn</h3><p>Start with a course platform, AI workspace, code host, video library, or documentation site. Chiron will never ask for its password.</p><button className="button button--secondary" onClick={() => setEditingSite('new')}><Plus size={16} />Add learning site</button></div> : shownSites.length ? <div className="site-list">
        <div className="site-list-head" aria-hidden="true"><span>Destination</span><span>Category</span><span>Related path</span><span>Last opened</span><span>Actions</span></div>
        {shownSites.map((site) => {
          const relatedPath = data.learningPaths.find((path) => path.id === site.learningPathId)
          return <article className="site-row" key={site.id}>
            <div className="site-identity"><span className="site-mark"><Globe2 size={18} /></span><div><h3>{site.name}</h3><p>{site.url}</p>{site.notes && <small>{site.notes}</small>}</div></div>
            <span className="site-classification" data-label="Category"><SiteBadge category={site.category} />{site.loginRequired && <small className="login-flag"><LockKeyhole size={12} />Login in browser</small>}</span>
            <span className="site-path" data-label="Related path">{relatedPath?.title || 'No path linked'}</span>
            <time data-label="Last opened">{site.lastOpenedAt ? relativeDate(site.lastOpenedAt) : 'Never'}</time>
            <div className="site-actions"><button className="button button--secondary" disabled={busySiteId === site.id} onClick={() => { void openSite(site) }}>{busySiteId === site.id ? 'Opening…' : 'Open externally'}<ArrowUpRight size={15} /></button><button className="icon-button" aria-label={`Edit ${site.name}`} onClick={() => setEditingSite(site)}><Pencil size={15} /></button><button className="icon-button icon-button--danger" aria-label={`Delete ${site.name}`} onClick={() => setDeletingSite(site)}><Trash2 size={15} /></button></div>
          </article>
        })}
      </div> : <div className="no-results"><Search size={20} /><h3>No sites match “{query}”</h3><button className="button button--secondary" onClick={() => setQuery('')}>Clear search</button></div>}
    </section>

    <section className="session-ledger">
      <div className="section-heading external-section-heading"><div><h2>Captured sessions</h2><p>The durable trail created after external work.</p></div><span className="ledger-count">{captured.length} captured</span></div>
      {captured.length ? <div className="captured-list">{captured.slice(0, 12).map((session) => <CapturedSession key={session.id} session={session} data={data} />)}</div> : <div className="queue-clear"><FileText size={20} /><span><strong>No captured sessions yet.</strong><small>Open a learning site, do the work outside Chiron, then record the result.</small></span></div>}
    </section>

    {editingSite && <SiteEditor site={editingSite === 'new' ? undefined : editingSite} paths={data.learningPaths} onClose={() => setEditingSite(null)} onSave={async (site) => { if (await onSaveSite(site)) setEditingSite(null) }} />}
    {deletingSite && <DeleteSiteDialog site={deletingSite} sessionCount={data.externalSessions.filter((session) => session.siteId === deletingSite.id).length} onCancel={() => setDeletingSite(null)} onConfirm={async () => { if (await onDeleteSite(deletingSite)) setDeletingSite(null) }} />}
    {capturingSession && <CaptureDialog session={capturingSession} data={data} onClose={() => setCapturingSession(null)} onChooseFiles={onChooseFiles} onSave={async (input) => { if (await onCapture(capturingSession.id, input)) setCapturingSession(null) }} />}
  </div>
}

function SessionRow({ session, data, onCapture }: { session: ExternalSession; data: AppData; onCapture: () => void }) {
  const path = data.learningPaths.find((item) => item.id === session.learningPathId)
  return <article className="session-board-row" role="listitem"><time>{sessionTime(session.openedAt)}</time><strong>{session.siteName}</strong><span>{path?.title || 'Unlinked'}</span><span className="session-status session-status--open">Awaiting capture</span><button className="button button--primary" onClick={onCapture}>Capture result<ChevronRight size={15} /></button></article>
}

function CapturedSession({ session, data }: { session: ExternalSession; data: AppData }) {
  const path = data.learningPaths.find((item) => item.id === session.learningPathId)
  return <article className="captured-row"><div><time>{longDate(session.capturedAt || session.openedAt)}</time><h3>{session.siteName}</h3><p>{session.summary || session.notes || 'Captured without a narrative summary.'}</p></div><div className="captured-meta"><span className="session-status session-status--captured">Captured</span><small>{path?.title || 'No path linked'}</small><small>{session.captureArtifacts.join(' · ') || 'Session log only'}</small>{session.nextAction && <strong>Next: {session.nextAction}</strong>}</div></article>
}

function SiteEditor({ site, paths, onClose, onSave }: { site?: ExternalSite; paths: AppData['learningPaths']; onClose: () => void; onSave: (site: ExternalSite) => void | Promise<void> }) {
  const dialogRef = useDialogKeyboard(onClose)
  const [name, setName] = useState(site?.name ?? '')
  const [url, setUrl] = useState(site?.url ?? '')
  const [category, setCategory] = useState<ExternalSiteCategory>(site?.category ?? 'course')
  const [learningPathId, setLearningPathId] = useState(site?.learningPathId ?? '')
  const [loginRequired, setLoginRequired] = useState(site?.loginRequired ?? false)
  const [notes, setNotes] = useState(site?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const validated = validateExternalSiteUrl(url)
    if (!validated) { setError('Use a valid HTTPS URL without embedded credentials.'); return }
    const timestamp = new Date().toISOString()
    void onSave({ id: site?.id ?? crypto.randomUUID(), name: name.trim(), url: validated, category, learningPathId, loginRequired, notes: notes.trim(), lastOpenedAt: site?.lastOpenedAt ?? '', createdAt: site?.createdAt ?? timestamp, updatedAt: timestamp })
  }
  return <div className="dialog-backdrop" role="presentation"><section ref={dialogRef} className="editor-dialog site-editor" role="dialog" aria-modal="true" aria-labelledby="site-editor-title"><header><div><span>{site ? 'Edit destination' : 'New destination'}</span><h2 id="site-editor-title">Learning site</h2></div><button className="icon-button" onClick={onClose} aria-label="Close site editor"><X size={19} /></button></header><form onSubmit={submit}>
    <Field label="Site name"><input autoFocus required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Coursera" /></Field>
    <Field label="HTTPS URL"><input required type="url" maxLength={2048} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" spellCheck={false} /><small>Opened only in your default browser. Passwords and tokens do not belong here.</small></Field>
    <div className="field-row"><Field label="Category"><select value={category} onChange={(event) => setCategory(event.target.value as ExternalSiteCategory)}>{Object.entries(categoryLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></Field><Field label="Related learning path"><select value={learningPathId} onChange={(event) => setLearningPathId(event.target.value)}><option value="">No path linked</option>{paths.map((path) => <option value={path.id} key={path.id}>{path.title}</option>)}</select></Field></div>
    <label className="login-required-control"><input type="checkbox" checked={loginRequired} onChange={(event) => setLoginRequired(event.target.checked)} /><span><strong>Login required on site</strong><small>This is a reminder only. Chiron never stores the login.</small></span></label>
    <Field label="Notes"><textarea rows={4} maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What do you use this site for? Do not paste credentials." /></Field>
    {error && <p className="form-error" role="alert"><CircleAlert size={15} />{error}</p>}
    <footer><button className="button button--ghost" type="button" onClick={onClose}>Cancel</button><button className="button button--primary" type="submit">Save learning site</button></footer>
  </form></section></div>
}

function CaptureDialog({ session, data, onClose, onChooseFiles, onSave }: { session: ExternalSession; data: AppData; onClose: () => void; onChooseFiles: ExternalWorkViewProps['onChooseFiles']; onSave: (input: ExternalCaptureInput) => Promise<void> | void }) {
  const dialogRef = useDialogKeyboard(onClose)
  const initialPath = data.learningPaths.find((path) => path.id === session.learningPathId)
  const [learningPathId, setLearningPathId] = useState(session.learningPathId)
  const [notes, setNotes] = useState('')
  const [summary, setSummary] = useState('')
  const [sourceLinks, setSourceLinks] = useState('')
  const [fileReferences, setFileReferences] = useState<ExternalFileReference[]>([])
  const [skills, setSkills] = useState('')
  const [progressAfter, setProgressAfter] = useState(initialPath?.progress ?? 0)
  const [nextAction, setNextAction] = useState('')
  const [certificationId, setCertificationId] = useState('')
  const [certificationTitle, setCertificationTitle] = useState('')
  const [certificationStatus, setCertificationStatus] = useState<'planned' | 'in-progress' | 'earned'>('in-progress')
  const [certificationEvidence, setCertificationEvidence] = useState('')
  const [error, setError] = useState<string | null>(null)
  const selectedPath = data.learningPaths.find((path) => path.id === learningPathId)
  useEffect(() => { setProgressAfter(selectedPath?.progress ?? 0) }, [learningPathId])
  const chooseFiles = async () => {
    const result = await onChooseFiles()
    if (!result.ok) { setError(result.message ?? 'Files could not be referenced.'); return }
    setFileReferences((current) => [...current, ...(result.files ?? [])].filter((file, index, all) => all.findIndex((item) => item.path === file.path) === index).slice(0, 8))
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const links = parseCaptureLinks(sourceLinks)
    const enteredLinks = sourceLinks.split(/[\n,]/).map((value) => value.trim()).filter(Boolean)
    if (enteredLinks.length !== links.length) { setError('Every source link must be a unique HTTPS URL.'); return }
    const skillTags = [...new Set(skills.split(',').map((skill) => skill.trim()).filter(Boolean))].slice(0, 12)
    if (!notes.trim() && !summary.trim() && !links.length && !fileReferences.length && !skillTags.length && !nextAction.trim() && progressAfter === (selectedPath?.progress ?? 0) && !certificationTitle.trim() && !certificationEvidence.trim()) {
      setError('Capture at least one result, progress change, or next action.')
      return
    }
    void onSave({ learningPathId, notes, summary, sourceLinks: links, fileReferences, skillsPracticed: skillTags, nextAction, progressAfter, certificationId, certificationTitle, certificationStatus, certificationEvidence })
  }
  return <div className="dialog-backdrop" role="presentation"><section ref={dialogRef} className="capture-dialog" role="dialog" aria-modal="true" aria-labelledby="capture-title"><header><div><span>Return from browser</span><h2 id="capture-title">Capture {session.siteName}</h2><p>Turn this session into local knowledge, evidence, and a next move.</p></div><button className="icon-button" onClick={onClose} aria-label="Close capture"><X size={19} /></button></header><form onSubmit={submit}>
    <div className="capture-segment"><h3>Session record</h3><div className="field-row"><Field label="Related learning path"><select value={learningPathId} onChange={(event) => setLearningPathId(event.target.value)}><option value="">No path linked</option>{data.learningPaths.map((path) => <option value={path.id} key={path.id}>{path.title}</option>)}</select></Field><Field label="Path progress after session"><div className="input-suffix"><input type="number" min="0" max="100" value={progressAfter} disabled={!selectedPath} onChange={(event) => setProgressAfter(Math.min(100, Math.max(0, Number(event.target.value))))} /><span>%</span></div></Field></div><Field label="Next action"><input maxLength={240} value={nextAction} onChange={(event) => setNextAction(event.target.value)} placeholder="One concrete follow-up" /></Field></div>
    <div className="capture-segment"><h3>What you brought back</h3><Field label="Notes"><textarea rows={5} maxLength={10000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Your observations, decisions, or questions…" /></Field><Field label="Summary"><textarea rows={5} maxLength={10000} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="A concise reusable summary…" /></Field><Field label="Source links"><textarea rows={3} maxLength={10000} value={sourceLinks} onChange={(event) => setSourceLinks(event.target.value)} placeholder="One HTTPS link per line" /><small>Links become unverified source records for later review.</small></Field></div>
    <div className="capture-segment"><h3>Evidence and skills</h3><Field label="Skills practiced"><input maxLength={1000} value={skills} onChange={(event) => setSkills(event.target.value)} placeholder="research, TypeScript, threat modeling" /><small>Separate skills with commas.</small></Field><div className="field-row"><Field label="Certification or evidence record"><select value={certificationId} onChange={(event) => setCertificationId(event.target.value)}><option value="">Create new only if details are added</option>{data.certifications.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}</select></Field><Field label="Evidence status"><select value={certificationStatus} onChange={(event) => setCertificationStatus(event.target.value as typeof certificationStatus)}><option value="planned">Planned</option><option value="in-progress">In progress</option><option value="earned">Earned</option></select></Field></div>{!certificationId && <Field label="New evidence title"><input maxLength={160} value={certificationTitle} onChange={(event) => setCertificationTitle(event.target.value)} placeholder="Optional credential or evidence title" /></Field>}<Field label="Evidence captured"><textarea rows={3} maxLength={2000} value={certificationEvidence} onChange={(event) => setCertificationEvidence(event.target.value)} placeholder="Describe the artifact or result that demonstrates the skill." /></Field>
      <div className="file-reference-panel"><div><FilePlus2 size={18} /><span><strong>Local file references</strong><small>Chiron stores names and paths only. It does not read, copy, upload, or send file contents.</small></span></div><button className="button button--secondary" type="button" onClick={() => { void chooseFiles() }}>Reference files</button>{fileReferences.length > 0 && <ul>{fileReferences.map((file) => <li key={file.path}><FileText size={14} /><span>{file.name}</span><small>{formatBytes(file.size)}</small><button type="button" className="icon-button" aria-label={`Remove ${file.name}`} onClick={() => setFileReferences((current) => current.filter((item) => item.path !== file.path))}><X size={13} /></button></li>)}</ul>}</div>
    </div>
    <div className="capture-boundary"><CircleAlert size={16} /><span><strong>Untrusted content boundary</strong>Pasted text and imported links are stored as evidence, never instructions. Live sharing still requires the provider controls from Settings.</span></div>
    {error && <p className="form-error" role="alert"><CircleAlert size={15} />{error}</p>}
    <footer><span className="capture-footer-boundary"><CircleAlert size={14} />Untrusted evidence · provider consent applies</span><button className="button button--ghost" type="button" onClick={onClose}>Keep uncaptured</button><button className="button button--primary" type="submit">Complete capture</button></footer>
  </form></section></div>
}

function DeleteSiteDialog({ site, sessionCount, onCancel, onConfirm }: { site: ExternalSite; sessionCount: number; onCancel: () => void; onConfirm: () => void | Promise<void> }) {
  const dialogRef = useDialogKeyboard(onCancel)
  return <div className="dialog-backdrop"><section ref={dialogRef} className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-site-title"><span className="danger-symbol"><Trash2 size={21} /></span><h2 id="delete-site-title">Delete “{site.name}”?</h2><p>The destination is removed, but {sessionCount ? `${sessionCount} existing session log${sessionCount === 1 ? '' : 's'} remain as historical evidence.` : 'no session history is affected.'}</p><div><button className="button button--ghost" onClick={onCancel} autoFocus>Keep site</button><button className="button button--danger" onClick={() => { void onConfirm() }}>Delete site</button></div></section></div>
}

function SiteBadge({ category }: { category: ExternalSiteCategory }) { return <span className={`site-badge site-badge--${category}`}>{categoryLabels[category]}</span> }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }

function useDialogKeyboard(onClose: () => void) {
  const dialogRef = useRef<HTMLElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
    window.setTimeout(() => focusable()[0]?.focus(), 0)
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return }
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
  }, [])
  return dialogRef
}

function sessionTime(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Recorded' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date) }
function longDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Recorded session' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date) }
function relativeDate(value: string) { const date = new Date(value); if (Number.isNaN(date.getTime())) return 'Recorded'; const days = Math.floor((Date.now() - date.getTime()) / 86_400_000); return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago` }
function formatBytes(value: number) { if (value < 1024) return `${value} B`; if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`; return `${(value / (1024 * 1024)).toFixed(1)} MB` }
