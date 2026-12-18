import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { atlas, forma } from '../projects/routes'
import { describe, refHash, type Entry, type Sample } from './catalog'
import ReferenceControls from './ReferenceControls'
import { CopyPrompts, PromptPreview, ReferenceFiles } from './ReferenceHandoff'
import Specimen from './Specimen'

// Space retries across a 30-second history throttle window after the last edit.
const retryDelays = [250, 1_000, 4_000, 10_000, 16_000]

function Values({ title, fields, palette = false }: { title: string; fields: Record<string, string>; palette?: boolean }) {
  return (
    <section className={palette ? 'rl-palette' : 'rl-specs'} aria-label={title}>
      <h2>{title}</h2>
      <dl>
        {Object.entries(fields).map(([label, value]) => (
          <div key={label}>
            <dt>{palette && <i style={{ backgroundColor: value }} />}{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function ReferenceDetail({ entry, sample: initial }: { entry: Entry; sample: Sample }) {
  const [sample, setSample] = useState(initial)
  const [addressStale, setAddressStale] = useState(false)
  const retry = useRef<number | undefined>(undefined)
  const hash = refHash(entry, sample)
  const brief = describe(entry, sample)
  const title = useRef<HTMLHeadingElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const source = entry.project === 'atlas' ? atlas : forma
  function updateAddress(target: string, attempt = 0) {
    // Replace this visit, not the user's Back stack or a project's saved settings.
    try {
      if (location.hash !== target) history.replaceState(history.state, '', target)
    } catch {
      // Throttled writes may throw or be silently ignored. Check the actual hash.
    }
    const stale = location.hash !== target
    setAddressStale(stale)
    if (stale && attempt < retryDelays.length) {
      const url = location.href
      retry.current = window.setTimeout(() => {
        // The browser can navigate before the router unmounts this visit.
        if (location.href === url) updateAddress(target, attempt + 1)
      }, retryDelays[attempt])
    }
  }
  function change(next: Sample) {
    setSample(next)
    window.clearTimeout(retry.current)
    updateAddress(refHash(entry, next))
  }
  useLayoutEffect(() => {
    document.title = `${entry.title} · 参考库 — Prompt Studio`
    title.current?.focus({ preventScroll: true })
    const cancelRetry = () => window.clearTimeout(retry.current)
    window.addEventListener('hashchange', cancelRetry)
    window.addEventListener('popstate', cancelRetry)
    return () => {
      cancelRetry()
      window.removeEventListener('hashchange', cancelRetry)
      window.removeEventListener('popstate', cancelRetry)
    }
  }, [entry])

  return (
    <div className="rl-detail">
      <div className="rl-trace">
        <a href="#references"><ArrowLeft size={16} aria-hidden="true" />返回参考库</a>
        <span className="rl-code">{entry.id}</span><span>v1</span>
        <a href={source.links.map}>{source.name} 原项目（本机设置）<ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      <div className="rl-intro">
        <div>
          <h1 ref={title} tabIndex={-1}>{entry.title}</h1>
          <p>{entry.summary}</p>
        </div>
        <CopyPrompts key={hash} brief={brief} />
      </div>
      <div className="rl-display">
        <div>
          <div className="rl-print">
            <div ref={canvas}><Specimen entry={entry} sample={sample} onSampleChange={change} /></div>
          </div>
          <ReferenceFiles key={hash} id={entry.id} hash={hash} brief={brief} canvas={canvas} />
          {addressStale && <div className="rl-transfer">
            <p role="alert">地址栏尚未更新。请用“复制参考链接”分享当前参数。</p>
          </div>}
        </div>
        <ReferenceControls entry={entry} sample={sample} change={change} />
      </div>
      <div className="rl-notes">
        <PromptPreview brief={brief} />
        <Values title="规格" fields={brief.specs} />
        <Values title="配色" fields={brief.colors} palette />
      </div>
    </div>
  )
}
