import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronDown, Copy, X } from 'lucide-react'
import { brief, modes, prompts, type Mode } from './prompts'
import './lens.css'

type Props = {
  mode: Mode
  onClose: () => void
  onSwitch: (mode: Mode) => void
}

function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details onToggle={({ currentTarget }) => {
      if (currentTarget.open) currentTarget.scrollIntoView?.({ block: 'nearest' })
    }}>
      <summary>{title}<ChevronDown size={17} /></summary>
      {children}
    </details>
  )
}

function CopyText({ text, edit }: { text: string; edit?: (text: string) => void }) {
  const field = useRef<HTMLTextAreaElement>(null)
  const [notice, setNotice] = useState('')
  useEffect(() => setNotice(''), [text])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      if (field.current?.value === text) setNotice('已复制')
    } catch {
      if (field.current?.value !== text) return
      field.current.focus()
      field.current.select()
      setNotice('已选中，请手动复制。')
    }
  }

  return <>
    <textarea aria-label={edit ? '我的要求' : '设计任务原文'} ref={field} rows={edit ? 4 : 7}
      readOnly={!edit} value={text} onChange={event => edit?.(event.target.value)}
      placeholder="也可以自己写：第一眼我想看到……接下来让我……别让我……" />
    <footer>
      <span role="status">{notice}</span>
      <button type="button" onClick={copy} disabled={!text.trim()}>
        <Copy size={15} />{edit ? '复制我的要求' : '复制原文'}
      </button>
    </footer>
  </>
}

const draftKey = 'prompt-studio:muse-lens:v1'
const draftLimit = 4000

function readDraft(): string {
  try {
    const data = JSON.parse(sessionStorage.getItem(draftKey) || 'null')
    if (data?.version === 1 && Object.keys(data).length === 2 &&
      typeof data.text === 'string' && data.text.length <= draftLimit) return data.text
  } catch { /* Invalid or unavailable storage. */ }
  return ''
}

function Preferences() {
  const [text, setText] = useState(readDraft)
  const [cleared, setCleared] = useState('')
  const [unsaved, setUnsaved] = useState(false)
  const lines = text ? text.split('\n') : []

  function edit(next: string, restore = '') {
    setText(next)
    setCleared(restore)
    try {
      if (!next || next.length > draftLimit) sessionStorage.removeItem(draftKey)
      else sessionStorage.setItem(draftKey, JSON.stringify({ version: 1, text: next }))
      setUnsaved(next.length > draftLimit)
    } catch {
      setUnsaved(true)
    }
  }

  // Only untouched suggestion lines belong to a button. Edited prose belongs to the visitor.
  function toggle(sentence: string, opposite: string) {
    const rest = lines.filter(line => line !== sentence && line !== opposite)
    if (!lines.includes(sentence)) rest.push(sentence)
    edit(rest.join('\n'))
  }

  return <Disclosure title="写下我想要的选法">
    <p>可混选，再点取消。改过的句子会保留。</p>
    {modes.map(mode => {
      const { name, part, want, avoid } = prompts[mode]
      return <div key={mode} className="mlens-choice">
        <span><small>{name}</small>{part}</span>
        <button type="button" aria-label={`想要${part}`} aria-pressed={lines.includes(want)}
          onClick={() => toggle(want, avoid)}>想要</button>
        <button type="button" aria-label={`不要${part}`} aria-pressed={lines.includes(avoid)}
          onClick={() => toggle(avoid, want)}>不要</button>
      </div>
    })}
    <div className="mlens-storage">
      <span role="status">{unsaved ? '暂存失败，关闭前请复制。' : '仅在此标签页暂存，不影响选画。'}</span>
      <button type="button" disabled={!text && !cleared} onClick={() => edit(cleared, text)}>
        {cleared ? '撤销清空' : '清空'}
      </button>
    </div>
    <CopyText text={text} edit={edit} />
  </Disclosure>
}

export default function Lens({ mode, onClose, onSwitch }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const prompt = prompts[mode]
  const other = prompts[prompt.other]
  const [before, after] = prompt.line.split(prompt.emphasis)

  // The keyboard can shrink and pan the visual viewport without changing 100dvh.
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const node = dialog.current!
    const fit = () => {
      if (viewport.scale !== 1) return
      node.style.top = `${viewport.offsetTop}px`
      node.style.height = `${viewport.height}px`
      node.querySelector('textarea:focus')?.scrollIntoView?.({ block: 'center' })
    }
    fit()
    viewport.addEventListener('resize', fit)
    viewport.addEventListener('scroll', fit)
    return () => {
      viewport.removeEventListener('resize', fit)
      viewport.removeEventListener('scroll', fit)
    }
  }, [])

  useLayoutEffect(() => {
    const node = dialog.current!
    if (node.showModal) {
      node.showModal()
      return () => node.close()
    }
    const origin = document.activeElement
    node.open = true
    node.querySelector('button')?.focus()
    return () => {
      if (origin instanceof HTMLElement) origin.focus({ preventScroll: true })
    }
  }, [])

  return (
    <dialog className="mlens" aria-labelledby={title} ref={dialog} onCancel={onClose}
      onKeyDown={event => {
        event.stopPropagation()
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault()
          onClose()
        }
      }}>
      <header>
        <h2 id={title}>看提示词 <span>／ {prompt.name}</span></h2>
        <button type="button" aria-label="关闭提示词" onClick={onClose}><X size={20} /></button>
      </header>
      <div className="mlens-page">
        <p className="mlens-intro">同样选三幅画，这组多写了这一句</p>
        <blockquote>{before}<mark>{prompt.emphasis}</mark>{after}</blockquote>
        <dl>
          <dt>第一眼</dt><dd>{prompt.first}</dd>
          <dt>下一步</dt><dd>{prompt.next}</dd>
          <dt>取舍</dt><dd>{prompt.cost}</dd>
        </dl>
        <div className="mlens-switch">
          {modes.filter(next => next !== mode).map(next => (
            <button type="button" key={next} onClick={() => onSwitch(next)}
              aria-labelledby={`${title}-${next}`} aria-describedby={`${title}-${next}-hint`}>
              <span id={`${title}-${next}`}>试试{prompts[next].name}</span><ArrowRight size={17} />
              <small id={`${title}-${next}-hint`}>{prompts[next].invitation}</small>
            </button>
          ))}
        </div>
        <Disclosure title={prompt.question}>
          <strong>假如写了「{other.name}」这句</strong>
          <p>{other.line}</p>
          <p>{prompt.mismatch}</p>
          <strong>可以改写成</strong>
          <p>{prompt.rewrite}</p>
        </Disclosure>
        <Preferences />
        <Disclosure title="完整设计任务原文">
          <CopyText text={`${brief}\n${prompt.line}`} />
          <p>第一段是共同任务，第二段是这组的方向。三组在相同工程约束下分别生成选画和细看，再由人工整合。布展和开幕是共用流程。</p>
        </Disclosure>
        <p className="mlens-note">切换的是预先生成的示例，不是实时生成。这里只解读这一次的设计意图，同一句话也可能有别的做法。</p>
      </div>
    </dialog>
  )
}
