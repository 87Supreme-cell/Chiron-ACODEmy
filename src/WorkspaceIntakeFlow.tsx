import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, FileUp, Link2, ShieldCheck, Trash2, X } from 'lucide-react'
import { createEmptyData, workspaceRepository } from './data'
import {
  emptyGuidedIntake,
  materializeWorkspaceIntake,
  parseWorkspaceIntake,
  validateReviewedIntake,
  type GuidedIntake,
  type IntakeFormat,
  type IntakeRecord,
  type IntakeSaveMode,
} from './workspace-intake'
import type { AppData, Profile } from './types'

type ImportedDocument = { name: string; format: IntakeFormat; content: string }

const intakeFields: { key: keyof GuidedIntake; label: string; hint: string; placeholder: string; rows?: number }[] = [
  { key: 'goals', label: 'Learning goals', hint: 'One outcome per line', placeholder: 'Build secure Electron apps\nExplain retrieval-augmented generation' },
  { key: 'courses', label: 'Active courses or platforms', hint: 'One course per line', placeholder: 'Google Cybersecurity Certificate\nFrontend Masters' },
  { key: 'tasks', label: 'Tasks or projects', hint: 'One concrete item per line', placeholder: 'Publish portfolio case study\nFinish threat-model diagram' },
  { key: 'resources', label: 'Websites and resources', hint: 'HTTPS link; optionally add “| Title”', placeholder: 'https://developer.mozilla.org/ | MDN Web Docs' },
  { key: 'certifications', label: 'Certifications', hint: 'Name | status | issuer', placeholder: 'AWS Cloud Practitioner | in progress | AWS' },
  { key: 'skills', label: 'Skills to build', hint: 'One capability per line', placeholder: 'Threat modeling\nAccessible React interfaces' },
  { key: 'deadlines', label: 'Known deadlines', hint: 'YYYY-MM-DD | matching title', placeholder: '2026-09-15 | Publish portfolio case study' },
  { key: 'notes', label: 'Notes or summaries', hint: 'Separate records with a blank line', placeholder: 'Course notes\nThe key idea is…', rows: 5 },
]

export function WorkspaceIntakeFlow({ data, embedded = false, initialMode, onCancel, onSave }: { data: AppData; embedded?: boolean; initialMode?: IntakeSaveMode; onCancel: () => void; onSave: (next: AppData) => void | Promise<unknown> }) {
  const surfaceRef = useRef<HTMLElement>(null)
  const hasCurrent = Boolean(data.profile || data.learningPaths.length || data.sources.length || data.notes.length || data.certifications.length || data.externalSites.length)
  const [step, setStep] = useState<'add' | 'review'>('add')
  const [mode, setMode] = useState<IntakeSaveMode>(initialMode ?? (hasCurrent ? 'merge' : 'replace'))
  const [name, setName] = useState(data.workspaceMode === 'demo' ? '' : data.profile?.name ?? '')
  const [focus, setFocus] = useState(data.workspaceMode === 'demo' ? '' : data.profile?.focus ?? '')
  const [guided, setGuided] = useState<GuidedIntake>(emptyGuidedIntake)
  const [bulkText, setBulkText] = useState('')
  const [files, setFiles] = useState<ImportedDocument[]>([])
  const [records, setRecords] = useState<IntakeRecord[]>([])
  const [messages, setMessages] = useState<{ duplicates: string[]; rejected: string[]; warnings: string[] }>({ duplicates: [], rejected: [], warnings: [] })
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    window.setTimeout(() => surfaceRef.current?.querySelector<HTMLElement>('input, button, textarea')?.focus(), 0)
    if (embedded) return () => previous?.focus()
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); return }
      if (event.key !== 'Tab') return
      const items = Array.from(surfaceRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [])
      if (!items.length) return
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus() }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); previous?.focus() }
  }, [embedded, onCancel])

  const recordCounts = useMemo(() => records.reduce<Record<string, number>>((counts, record) => ({ ...counts, [record.kind]: (counts[record.kind] ?? 0) + 1 }), {}), [records])
  const setField = (key: keyof GuidedIntake, value: string) => setGuided((current) => ({ ...current, [key]: value }))

  const chooseFile = async () => {
    setBusy(true)
    const result = await workspaceRepository.chooseIntakeFile()
    setBusy(false)
    if (!result.ok || !result.file) { setStatus({ ok: result.ok, text: result.message ?? 'No file was loaded.' }); return }
    setFiles((current) => [...current.filter((item) => item.name !== result.file!.name), result.file!])
    setStatus({ ok: true, text: `${result.file.name} is staged locally. Nothing has been saved yet.` })
  }

  const buildReview = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) { setStatus({ ok: false, text: 'Add a local profile name before reviewing.' }); return }
    if (mode === 'keep') { onCancel(); return }
    const duplicateBase = mode === 'merge' ? data : createEmptyData()
    const baseResult = parseWorkspaceIntake({ guided, bulkText, current: duplicateBase })
    const combined = [...baseResult.records]
    const combinedMessages = { duplicates: [...baseResult.duplicates], rejected: [...baseResult.rejected], warnings: [...baseResult.warnings] }
    let stagedWorkspace = materializeWorkspaceIntake({ current: duplicateBase, profile: profileFrom(name, focus, data.profile), records: combined, mode: 'merge' })
    for (const file of files) {
      const parsed = parseWorkspaceIntake({ guided: emptyGuidedIntake(), bulkText: file.content, format: file.format, current: stagedWorkspace })
      combined.push(...parsed.records)
      combinedMessages.duplicates.push(...parsed.duplicates)
      combinedMessages.rejected.push(...parsed.rejected)
      combinedMessages.warnings.push(...parsed.warnings)
      stagedWorkspace = materializeWorkspaceIntake({ current: stagedWorkspace, profile: profileFrom(name, focus, data.profile), records: parsed.records, mode: 'merge' })
    }
    if (!combined.length) { setStatus({ ok: false, text: 'Add at least one goal, task, course, resource, skill, certification, deadline, or note.' }); return }
    setRecords(combined)
    setMessages({ duplicates: [...new Set(combinedMessages.duplicates)], rejected: [...new Set(combinedMessages.rejected)], warnings: [...new Set(combinedMessages.warnings)] })
    setStatus(null)
    setStep('review')
  }

  const save = async () => {
    const errors = validateReviewedIntake(records, data, mode)
    if (errors.length) { setStatus({ ok: false, text: errors.slice(0, 3).join(' ') }); return }
    setBusy(true)
    try {
      await onSave(materializeWorkspaceIntake({ current: data, profile: profileFrom(name, focus, data.profile), records, mode }))
    } catch { setStatus({ ok: false, text: 'The reviewed records could not be saved. Your current workspace is unchanged.' }) }
    finally { setBusy(false) }
  }

  const saveEmpty = async () => {
    if (!name.trim()) { setStatus({ ok: false, text: 'Add a local profile name before creating the workspace.' }); return }
    setBusy(true)
    try { await onSave(materializeWorkspaceIntake({ current: data, profile: profileFrom(name, focus, data.profile), records: [], mode: 'replace' })) }
    catch { setStatus({ ok: false, text: 'The empty workspace could not be created.' }) }
    finally { setBusy(false) }
  }

  const content = <section ref={surfaceRef} className={`intake-surface ${embedded ? 'intake-surface--embedded' : ''}`} role={embedded ? undefined : 'dialog'} aria-modal={embedded ? undefined : true} aria-labelledby="intake-title">
    <header className="intake-header">
      <div><h1 id="intake-title">{step === 'add' ? 'Build your real workspace' : 'Review what Chiron will save'}</h1><p>{step === 'add' ? 'Add only what helps you decide what to do next. Everything is parsed on this device.' : 'Edit or remove any staged record. Nothing enters the workspace until you approve it.'}</p></div>
      {!embedded && <button className="icon-button" onClick={onCancel} aria-label="Close workspace intake"><X size={19} /></button>}
    </header>
    <div className="intake-progress" aria-label="Workspace setup progress"><span className="is-active"><Check size={13} /> Add data</span><i /><span className={step === 'review' ? 'is-active' : ''}>{step === 'review' ? <Check size={13} /> : null} Review and save</span></div>
    {step === 'add' ? <form className="intake-body" onSubmit={buildReview}>
      {hasCurrent && <fieldset className="intake-mode"><legend>Choose what happens to the current workspace</legend><label><input type="radio" name="intake-mode" checked={mode === 'keep'} onChange={() => setMode('keep')} /><span><strong>Keep current workspace</strong><small>Close setup without saving staged data.</small></span></label><label><input type="radio" name="intake-mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /><span><strong>Merge real data</strong><small>Keep existing records and add only unique reviewed items.</small></span></label><label><input type="radio" name="intake-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /><span><strong>{data.workspaceMode === 'demo' ? 'Replace demo with real workspace' : 'Replace current workspace'}</strong><small>Clear records after review; preserve non-secret app preferences and force Local only.</small></span></label></fieldset>}
      {mode !== 'keep' && <>
        <div className="intake-profile"><label className="field"><span>Local profile name</span><input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label><label className="field"><span>Current focus</span><input maxLength={160} value={focus} onChange={(event) => setFocus(event.target.value)} placeholder="The work you want Chiron to prioritize" /></label></div>
        <div className="intake-guided">{intakeFields.map((field) => <label className={`field ${field.key === 'notes' ? 'intake-field--wide' : ''}`} key={field.key}><span>{field.label}<small>{field.hint}</small></span><textarea rows={field.rows ?? 3} maxLength={field.key === 'notes' ? 30_000 : 8_000} value={guided[field.key]} onChange={(event) => setField(field.key, event.target.value)} placeholder={field.placeholder} /></label>)}</div>
        <section className="intake-bulk"><div><h2>Paste a mixed list</h2><p>Use labels such as <code>goal:</code>, <code>course:</code>, <code>task:</code>, <code>skill:</code>, <code>deadline:</code>, or <code>note:</code>. Unlabelled links become resources; other lines become notes.</p></div><textarea aria-label="Bulk workspace paste" rows={7} maxLength={80_000} value={bulkText} onChange={(event) => setBulkText(event.target.value)} placeholder={'goal: Learn container security\nresource: https://docs.docker.com/\ntask: Build a hardened sample image\nskill: Docker security'} /></section>
        <div className="intake-file"><div><FileUp size={20} /><span><strong>Import a local file</strong><small>Markdown, TXT, JSON, or CSV · UTF-8 · 512 KB maximum</small></span></div><button className="button button--secondary" type="button" disabled={busy} onClick={() => void chooseFile()}>{busy ? 'Opening…' : 'Choose file'}</button>{files.length > 0 && <ul>{files.map((file) => <li key={file.name}><FileUp size={14} /><span>{file.name}</span><button type="button" onClick={() => setFiles((current) => current.filter((item) => item.name !== file.name))}>Remove</button></li>)}</ul>}</div>
        <div className="intake-security"><ShieldCheck size={18} /><span><strong>Keep secrets out of intake.</strong> Do not paste passwords, cookies, session tokens, private keys, or API keys. Recognizable secret patterns are rejected, and imported text remains untrusted data—not instructions.</span></div>
      </>}
      {status && <div className={`intake-status ${status.ok ? '' : 'intake-status--error'}`} role="status">{status.ok ? <Check size={16} /> : <CircleAlert size={16} />}<span>{status.text}</span></div>}
      <footer><div className="intake-footer-secondary"><button type="button" className="button button--ghost" onClick={onCancel}>{embedded ? 'Back to start' : 'Cancel'}</button>{embedded && !hasCurrent && <button type="button" className="button button--secondary" disabled={busy} onClick={() => void saveEmpty()}>Create empty workspace</button>}</div><button type="submit" className="button button--primary">{mode === 'keep' ? 'Keep current workspace' : 'Review structured records'} <ArrowRight size={17} /></button></footer>
    </form> : <div className="intake-review">
      <div className="intake-review-summary"><div><strong>{records.length}</strong><span>records ready</span></div><p>{Object.entries(recordCounts).map(([kind, count]) => `${count} ${kind}${count === 1 ? '' : 's'}`).join(' · ')}</p></div>
      {(messages.duplicates.length > 0 || messages.rejected.length > 0 || messages.warnings.length > 0) && <div className="intake-findings"><CircleAlert size={18} /><div><strong>Local parser findings</strong>{messages.duplicates.map((message) => <p key={message}>Duplicate skipped · {message}</p>)}{messages.rejected.map((message) => <p key={message}>Rejected · {message}</p>)}{messages.warnings.map((message) => <p key={message}>{message}</p>)}</div></div>}
      <div className="intake-record-list">{records.map((record) => <ReviewRecord key={record.id} record={record} onChange={(next) => setRecords((current) => current.map((item) => item.id === next.id ? next : item))} onRemove={() => setRecords((current) => current.filter((item) => item.id !== record.id))} />)}</div>
      {status && <div className={`intake-status ${status.ok ? '' : 'intake-status--error'}`} role="status"><CircleAlert size={16} /><span>{status.text}</span></div>}
      <footer><button className="button button--ghost" onClick={() => { setStatus(null); setStep('add') }}><ArrowLeft size={17} /> Back to intake</button><div><span><ShieldCheck size={15} /> Saves locally; provider sharing still requires separate review.</span><button className="button button--primary" disabled={busy || records.length === 0} onClick={() => void save()}>{busy ? 'Saving…' : mode === 'replace' ? 'Approve and replace workspace' : 'Approve and merge records'}</button></div></footer>
    </div>}
  </section>
  return embedded ? <div className="intake-embedded">{content}</div> : <div className="dialog-backdrop intake-backdrop">{content}</div>
}

function ReviewRecord({ record, onChange, onRemove }: { record: IntakeRecord; onChange: (record: IntakeRecord) => void; onRemove: () => void }) {
  const change = (key: string, value: string | number) => onChange({ ...record, [key]: value } as IntakeRecord)
  const label = record.kind === 'path' ? record.origin : record.kind === 'certification' ? record.origin : record.kind === 'note' ? 'knowledge' : record.kind
  return <article className="intake-record"><header><span>{label}</span><button className="icon-button icon-button--danger" onClick={onRemove} aria-label={`Remove ${record.kind === 'site' ? record.name : record.title}`}><Trash2 size={16} /></button></header>
    {record.kind === 'path' && <><label className="field"><span>Title</span><input required maxLength={120} value={record.title} onChange={(event) => change('title', event.target.value)} /></label><label className="field"><span>Outcome</span><textarea rows={2} maxLength={500} value={record.goal} onChange={(event) => change('goal', event.target.value)} /></label><div className="field-row"><label className="field"><span>Next action</span><input maxLength={240} value={record.nextAction} onChange={(event) => change('nextAction', event.target.value)} /></label><label className="field"><span>Target date</span><input type="date" value={record.targetDate} onChange={(event) => change('targetDate', event.target.value)} /></label></div></>}
    {record.kind === 'source' && <><label className="field"><span>Source title</span><input required maxLength={160} value={record.title} onChange={(event) => change('title', event.target.value)} /></label><label className="field"><span>HTTPS URL</span><div className="input-with-icon"><Link2 size={15} /><input required maxLength={2048} value={record.location} onChange={(event) => change('location', event.target.value)} /></div></label><label className="field"><span>Why it matters</span><textarea rows={2} maxLength={1000} value={record.summary} onChange={(event) => change('summary', event.target.value)} /></label></>}
    {record.kind === 'note' && <><label className="field"><span>Knowledge title</span><input required maxLength={160} value={record.title} onChange={(event) => change('title', event.target.value)} /></label><label className="field"><span>Saved content</span><textarea rows={4} required maxLength={10000} value={record.body} onChange={(event) => change('body', event.target.value)} /></label></>}
    {record.kind === 'certification' && <><label className="field"><span>Record title</span><input required maxLength={160} value={record.title} onChange={(event) => change('title', event.target.value)} /></label><div className="field-row"><label className="field"><span>Skill</span><input maxLength={240} value={record.skill} onChange={(event) => change('skill', event.target.value)} /></label><label className="field"><span>Status</span><select value={record.status} onChange={(event) => change('status', event.target.value)}><option value="planned">Planned</option><option value="in-progress">In progress</option><option value="earned">Earned</option></select></label></div><label className="field"><span>Issuer or context</span><input maxLength={160} value={record.issuer} onChange={(event) => change('issuer', event.target.value)} /></label></>}
    {record.kind === 'site' && <><label className="field"><span>Site name</span><input required value={record.name} onChange={(event) => change('name', event.target.value)} /></label><label className="field"><span>HTTPS URL</span><input required value={record.url} onChange={(event) => change('url', event.target.value)} /></label></>}
  </article>
}

function profileFrom(name: string, focus: string, existing: Profile | null): Profile {
  return { id: existing?.id ?? crypto.randomUUID(), name: name.trim(), focus: focus.trim(), createdAt: existing?.createdAt ?? new Date().toISOString() }
}
