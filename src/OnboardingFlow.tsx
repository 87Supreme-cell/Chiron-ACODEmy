import { useState } from 'react'
import { ArrowRight, Bot, BookOpen, Check, Globe2, ShieldCheck, Sparkles, Target } from 'lucide-react'
import { createDemoWorkspace } from './demo-workspace'
import { WorkspaceIntakeFlow } from './WorkspaceIntakeFlow'
import type { AppData } from './types'

export function OnboardingFlow({ data, onComplete }: { data: AppData; onComplete: (next: AppData) => void | Promise<unknown> }) {
  const [personal, setPersonal] = useState(false)

  if (personal) return <WorkspaceIntakeFlow data={data} embedded initialMode="replace" onCancel={() => setPersonal(false)} onSave={onComplete} />

  return <div className="onboarding-shell">
    <aside className="onboarding-story">
      <div className="onboarding-brand"><span>Chiron</span><i>ACODEmy</i></div>
      <div className="onboarding-copy"><span className="step-label">Your private learning desk</span><h1>Turn learning into evidence you can use.</h1><p>Plan the mission, work on the open web, capture what mattered, and ask from your own local context.</p></div>
      <ol className="learning-loop">
        <li><span>1</span><div><strong>Mission</strong><small>Choose an outcome and one next move.</small></div></li>
        <li><span>2</span><div><strong>Capture</strong><small>Bring back notes from work done externally.</small></div></li>
        <li><span>3</span><div><strong>Evidence</strong><small>Connect knowledge to skill growth.</small></div></li>
      </ol>
      <div className="onboarding-local"><ShieldCheck size={19} /><span><strong>Local by default</strong>No account, network, or live AI is required.</span></div>
    </aside>
    <main className="onboarding-desk">
      <>
        <div className="desk-choice"><span className="step-label">Ready desk</span><h2>See the full learning loop in five minutes.</h2><p>Load a clearly labeled synthetic workspace, or begin with your own local profile.</p><button className="button button--primary button--full" onClick={() => void onComplete(createDemoWorkspace(data))}><Sparkles size={17} /> Load demo workspace</button><button className="button button--secondary button--full" onClick={() => setPersonal(true)}>Set up my workspace <ArrowRight size={17} /></button><div className="desk-choice-assurance"><ShieldCheck size={16} /><span><strong>Offline Local Mode</strong>Demo data stays on this device and can be cleared in Settings.</span></div></div>
        <section className="desk-preview" aria-label="Demo workspace preview"><header><span>Synthetic preview</span><b>Offline Local Mode</b></header><div className="preview-mission"><Target size={19} /><span><small>Active learning mission</small><strong>Build a trustworthy study copilot</strong></span><em>64%</em></div><div className="preview-list"><div><Check size={15} /><span>Turn notes into a threat model</span></div><div><Globe2 size={15} /><span>3 external sessions</span></div><div><BookOpen size={15} /><span>3 knowledge records</span></div><div><Bot size={15} /><span>Grounded next-step guidance</span></div></div></section>
      </>
    </main>
  </div>
}
