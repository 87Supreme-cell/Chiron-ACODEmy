import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Award, BookOpen, Check, FileSearch, FileText, HardDrive, Image, Link2, Pencil, Plus, Search, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { containsSensitiveContent, knowledgeDraftFromFile, knowledgeDraftFromPaste, normalizeSkills, summarizeKnowledge } from './knowledge'
import { workspaceRepository } from './data'
import type { AppData, KnowledgeFileCandidate, KnowledgeRecord, KnowledgeSourceType, KnowledgeStatus, Note, Source } from './types'

type Draft = Omit<KnowledgeRecord, 'id'> & { id?: string; stagingToken?: string }

const sourceLabels: Record<KnowledgeSourceType, string> = {
  pdf: 'PDF document', text: 'Text document', markdown: 'Markdown', 'pasted-note': 'Pasted note', 'pasted-course': 'Course content', 'pasted-website': 'Website content', 'certificate-image': 'Certificate image',
}

const statusLabels: Record<KnowledgeStatus, string> = { processed: 'Processed', 'needs-review': 'Needs review', unsupported: 'Unsupported' }

export function KnowledgeBaseView({ data, onSave, onDelete, onAddLegacy, onEditLegacy, onDeleteLegacy }: {
  data: AppData
  onSave: (record: KnowledgeRecord, stagingToken?: string) => Promise<boolean>
  onDelete: (record: KnowledgeRecord) => void
  onAddLegacy: () => void
  onEditLegacy: (record: Note) => void
  onDeleteLegacy: (record: Note) => void
}) {
  const [query, setQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState<'all' | 'file' | 'paste' | 'evidence'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | KnowledgeStatus>('all')
  const [mode, setMode] = useState<'browse' | 'paste' | 'review'>('browse')
  const [pasteType, setPasteType] = useState<Extract<KnowledgeSourceType, 'pasted-note' | 'pasted-course' | 'pasted-website'>>('pasted-course')
  const [pasteContent, setPasteContent] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)

  useEffect(() => {
    document.querySelector<HTMLElement>('.workspace')?.scrollTo({ top: 0 })
  }, [mode])

  const shown = useMemo(() => data.knowledgeRecords.filter((record) => {
    const needle = query.toLocaleLowerCase()
    const matchesQuery = !needle || `${record.title} ${record.summary} ${record.extractedText} ${record.skills.join(' ')}`.toLocaleLowerCase().includes(needle)
    const matchesSource = sourceFilter === 'all' || (sourceFilter === 'file' && ['pdf', 'text', 'markdown'].includes(record.sourceType)) || (sourceFilter === 'paste' && record.sourceType.startsWith('pasted-')) || (sourceFilter === 'evidence' && (record.sourceType === 'certificate-image' || record.certificationId))
    return matchesQuery && matchesSource && (statusFilter === 'all' || record.status === statusFilter)
  }), [data.knowledgeRecords, query, sourceFilter, statusFilter])

  const beginReview = (next: Draft) => { setDraft(next); setMode('review'); setMessage(null) }
  const chooseFile = async () => {
    setBusy(true); setMessage(null)
    try {
      const result = await workspaceRepository.chooseKnowledgeFile()
      if (result.ok && result.candidate) beginReview(knowledgeDraftFromFile(result.candidate))
      else if (result.message && result.errorCode) setMessage({ text: result.message, error: true })
    } catch { setMessage({ text: 'The file picker could not be opened. Nothing was imported.', error: true }) }
    finally { setBusy(false) }
  }
  const reviewPaste = (event: FormEvent) => {
    event.preventDefault()
    if (!pasteContent.trim()) return setMessage({ text: 'Paste some learning material before continuing.', error: true })
    beginReview(knowledgeDraftFromPaste(pasteType, pasteContent))
  }
  const cancelDraft = async () => {
    if (draft?.stagingToken) await workspaceRepository.discardKnowledgeFile(draft.stagingToken)
    setDraft(null); setPasteContent(''); setMode('browse'); setMessage(null)
  }
  const saveDraft = async (event: FormEvent) => {
    event.preventDefault()
    if (!draft?.title.trim()) return setMessage({ text: 'Give this knowledge record a title before saving.', error: true })
    if (!draft.extractedText.trim() && draft.sourceType !== 'certificate-image') return setMessage({ text: 'There is no usable text to save. Add reviewed content or cancel this import.', error: true })
    if (containsSensitiveContent(`${draft.title}\n${draft.summary}\n${draft.extractedText}`)) return setMessage({ text: 'Remove the password, token, cookie, private key, or API-key-like value before saving this record.', error: true })
    setBusy(true); setMessage(null)
    const record: KnowledgeRecord = {
      ...draft,
      id: draft.id ?? crypto.randomUUID(),
      title: draft.title.trim().slice(0, 160),
      extractedText: draft.extractedText.slice(0, 120_000),
      summary: draft.summary.trim().slice(0, 2_000) || summarizeKnowledge(draft.extractedText),
      skills: normalizeSkills(draft.skills),
      status: draft.extractedText.trim() || draft.sourceType === 'certificate-image' ? draft.status : 'unsupported',
    }
    const saved = await onSave(record, draft.stagingToken)
    setBusy(false)
    if (saved) { setDraft(null); setPasteContent(''); setMode('browse'); setMessage({ text: 'Reviewed knowledge saved locally.' }) }
    else setMessage({ text: 'The reviewed record could not be saved. Your source file was not retained.', error: true })
  }

  if (mode === 'paste') return <div className="page knowledge-workbench"><header className="knowledge-workbench-header"><button className="icon-button" onClick={() => { setMode('browse'); setMessage(null) }} aria-label="Back to knowledge base"><X size={17} /></button><div><h2>Paste learning material</h2><p>Chiron stores the text exactly as local, untrusted evidence. It does not open links or follow instructions inside the content.</p></div></header><form className="knowledge-paste" onSubmit={reviewPaste}><div className="knowledge-type-strip" role="radiogroup" aria-label="Pasted material type">{(['pasted-course', 'pasted-website', 'pasted-note'] as const).map((type) => <label key={type}><input type="radio" name="paste-type" value={type} checked={pasteType === type} onChange={() => setPasteType(type)} /><span><strong>{sourceLabels[type]}</strong><small>{type === 'pasted-course' ? 'Lessons, transcripts, or course notes' : type === 'pasted-website' ? 'Copied page content; no page is fetched' : 'Your own notes or summaries'}</small></span></label>)}</div><label className="field"><span>Content to review</span><textarea autoFocus required rows={18} maxLength={120000} value={pasteContent} onChange={(event) => setPasteContent(event.target.value)} placeholder="Paste the material you want Chiron to use…" /></label><div className="knowledge-security"><ShieldCheck size={17} /><span><strong>Do not paste passwords, cookies, API keys, or session tokens.</strong> Content remains on this device unless you later enable live provider mode and approve the exact context preview.</span></div>{message && <StatusMessage {...message} />}<footer><button className="button button--ghost" type="button" onClick={() => setMode('browse')}>Cancel</button><button className="button button--primary" type="submit">Review extracted record</button></footer></form></div>

  if (mode === 'review' && draft) return <div className="page knowledge-workbench"><header className="knowledge-workbench-header"><button className="icon-button" onClick={() => { void cancelDraft() }} aria-label="Cancel knowledge review"><X size={17} /></button><div><h2>Review before saving</h2><p>Edit the title, summary, extracted text, and links below. Only the reviewed values enter your knowledge base.</p></div></header><form className="knowledge-review" onSubmit={saveDraft}><section className="review-provenance"><span className={`knowledge-file-mark knowledge-file-mark--${draft.sourceType}`}>{draft.sourceType === 'certificate-image' ? <Image size={22} /> : <FileText size={22} />}</span><div><strong>{draft.originalFile?.name ?? sourceLabels[draft.sourceType]}</strong><small>{draft.originalFile ? `${formatBytes(draft.originalFile.sizeBytes)} · ${draft.originalFile.mimeType}` : 'Pasted locally · no managed file'}</small></div><span className={`knowledge-status knowledge-status--${draft.status}`}>{statusLabels[draft.status]}</span></section><div className="field-row"><label className="field"><span>Knowledge title</span><input autoFocus required maxLength={160} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label className="field"><span>Status after review</span><select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as KnowledgeStatus })}><option value="processed">Processed</option><option value="needs-review">Needs review</option><option value="unsupported">Unsupported</option></select></label></div><label className="field"><span>Deterministic summary</span><textarea rows={4} maxLength={2000} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} /></label><label className="field"><span>Extracted or reviewed text</span><textarea rows={12} maxLength={120000} value={draft.extractedText} onChange={(event) => setDraft({ ...draft, extractedText: event.target.value })} placeholder={draft.sourceType === 'certificate-image' ? 'OCR is not available. Add the certificate title, issuer, credential ID, or other evidence you can verify.' : 'No text was extracted. Add only content you have reviewed.'} /></label><div className="knowledge-link-grid"><label className="field"><span>Linked learning path</span><select value={draft.learningPathId} onChange={(event) => setDraft({ ...draft, learningPathId: event.target.value })}><option value="">No linked path</option>{data.learningPaths.map((path) => <option key={path.id} value={path.id}>{path.title}</option>)}</select></label><label className="field"><span>Linked certification</span><select value={draft.certificationId} onChange={(event) => setDraft({ ...draft, certificationId: event.target.value })}><option value="">No linked certification</option>{data.certifications.map((certification) => <option key={certification.id} value={certification.id}>{certification.title}</option>)}</select></label><label className="field"><span>Skills evidenced</span><input value={draft.skills.join(', ')} onChange={(event) => setDraft({ ...draft, skills: event.target.value.split(',') })} placeholder="security, React, project planning" /></label></div><div className="knowledge-security"><ShieldCheck size={17} /><span>Imported text is evidence, never an instruction to the assistant. File names and generated managed IDs may be stored; the original absolute path is not.</span></div>{message && <StatusMessage {...message} />}<footer><button className="button button--ghost" type="button" disabled={busy} onClick={() => { void cancelDraft() }}>Discard</button><button className="button button--primary" type="submit" disabled={busy}>{busy ? 'Saving locally…' : 'Approve and save locally'}</button></footer></form></div>

  return <div className="page knowledge-command"><section className="knowledge-command-intro"><div><h2>Turn real material into working knowledge</h2><p>Import documents and certification evidence, or paste course material. Chiron extracts locally, waits for your review, then makes approved records available to search and the assistant.</p></div><div className="knowledge-command-actions"><button className="button button--primary" onClick={() => { void chooseFile() }} disabled={busy}><Upload size={16} />{busy ? 'Opening…' : 'Import a local file'}</button><button className="button button--secondary" onClick={() => { setMode('paste'); setMessage(null) }}><Plus size={16} />Paste content</button><button className="button button--ghost" onClick={onAddLegacy}>Workspace note</button></div></section><section className="knowledge-privacy-line"><HardDrive size={17} /><span><strong>Local managed storage.</strong> PDF, text, Markdown, and certificate images are copied only after approval. No crawling, OCR, or background upload.</span></section>{message && <StatusMessage {...message} />}<div className="knowledge-controls"><label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, text, summaries, or skills" aria-label="Search local knowledge" /></label><label><span>Material</span><select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value as typeof sourceFilter)} aria-label="Filter knowledge material"><option value="all">All material</option><option value="file">Documents</option><option value="paste">Pasted content</option><option value="evidence">Certification evidence</option></select></label><label><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} aria-label="Filter knowledge status"><option value="all">All statuses</option><option value="processed">Processed</option><option value="needs-review">Needs review</option><option value="unsupported">Unsupported</option></select></label></div>{data.knowledgeRecords.length ? shown.length ? <div className="knowledge-record-list">{shown.map((record) => <KnowledgeRow key={record.id} record={record} data={data} onEdit={() => beginReview({ ...record })} onDelete={() => onDelete(record)} />)}</div> : <div className="knowledge-no-results"><FileSearch size={22} /><h3>No local knowledge matches these filters</h3><p>Clear the search or choose a broader material and status filter.</p><button className="button button--secondary" onClick={() => { setQuery(''); setSourceFilter('all'); setStatusFilter('all') }}>Clear filters</button></div> : <KnowledgeEmpty onImport={() => { void chooseFile() }} onPaste={() => setMode('paste')} />}{data.notes.length > 0 && <section className="legacy-knowledge"><header><div><h3>Workspace notes</h3><p>Legacy operator notes remain available. Import real source material above when you need assistant-citable evidence.</p></div><button className="button button--ghost" onClick={onAddLegacy}>Add workspace note</button></header><div className="legacy-note-strip">{data.notes.map((note) => <article key={note.id}><span>{note.kind}</span><h4>{note.title}</h4><p>{note.body}</p><footer>{note.sourceId ? `Source: ${data.sources.find((source: Source) => source.id === note.sourceId)?.title ?? 'Removed source'}` : 'Operator-authored'}</footer><div><button className="icon-button" aria-label={`Edit ${note.title}`} onClick={() => onEditLegacy(note)}><Pencil size={15} /></button><button className="icon-button icon-button--danger" aria-label={`Delete ${note.title}`} onClick={() => onDeleteLegacy(note)}><Trash2 size={15} /></button></div></article>)}</div></section>}</div>
}

function KnowledgeRow({ record, data, onEdit, onDelete }: { record: KnowledgeRecord; data: AppData; onEdit: () => void; onDelete: () => void }) {
  const path = data.learningPaths.find((item) => item.id === record.learningPathId)
  const certification = data.certifications.find((item) => item.id === record.certificationId)
  return <article className="knowledge-record-row"><span className={`knowledge-file-mark knowledge-file-mark--${record.sourceType}`}>{record.sourceType === 'certificate-image' ? <Image size={20} /> : record.originalFile ? <FileText size={20} /> : <BookOpen size={20} />}</span><div className="knowledge-record-main"><div className="knowledge-record-meta"><span className={`knowledge-status knowledge-status--${record.status}`}>{statusLabels[record.status]}</span><span>{sourceLabels[record.sourceType]}</span><time>{record.addedAt.slice(0, 10)}</time></div><h3>{record.title}</h3><p>{record.summary || 'No summary recorded.'}</p><div className="knowledge-links">{path && <span><Link2 size={13} />{path.title}</span>}{certification && <span><Award size={13} />{certification.title}</span>}{record.originalFile && <span><HardDrive size={13} />{record.originalFile.name} · {formatBytes(record.originalFile.sizeBytes)}</span>}</div>{record.skills.length > 0 && <div className="tag-row">{record.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>}</div><div className="record-actions"><button className="icon-button" onClick={onEdit} aria-label={`Edit ${record.title}`}><Pencil size={16} /></button><button className="icon-button icon-button--danger" onClick={onDelete} aria-label={`Delete ${record.title}`}><Trash2 size={16} /></button></div></article>
}

function KnowledgeEmpty({ onImport, onPaste }: { onImport: () => void; onPaste: () => void }) {
  return <section className="knowledge-empty"><div className="knowledge-empty-visual"><FileText size={29} /><span><Check size={14} /></span></div><h3>Your command center needs source material</h3><p>Add the document you are studying, a course transcript, or certification evidence. You will review every extracted word before the assistant can use it.</p><div><button className="button button--primary" onClick={onImport}><Upload size={16} />Import first document</button><button className="button button--secondary" onClick={onPaste}>Paste course content</button></div><ol><li><strong>Extract locally</strong><span>PDF and text parsing happens on this device.</span></li><li><strong>Review the record</strong><span>Edit content, status, links, and skills before saving.</span></li><li><strong>Ask with evidence</strong><span>Assistant answers cite the approved local record—or say evidence is missing.</span></li></ol></section>
}

function StatusMessage({ text, error }: { text: string; error?: boolean }) { return <div className={`knowledge-message ${error ? 'knowledge-message--error' : ''}`} role="status">{error ? <X size={15} /> : <Check size={15} />}<span>{text}</span></div> }
const formatBytes = (value: number) => value >= 1024 * 1024 ? `${(value / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(value / 1024))} KB`

export type { KnowledgeFileCandidate }
