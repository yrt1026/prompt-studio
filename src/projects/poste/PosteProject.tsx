import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowLeft, ArrowLeftRight, Check, ChevronDown, Copy, Feather, Scan } from 'lucide-react'
import Scene from './Scene'
import { compose, focusTopic, initial, labels, openLetter, phrases, topics, type State } from './phrases'
import './poste.css'

type CopyProps = { label: string; text: string; field?: RefObject<HTMLTextAreaElement | null> }

function CopyButton({ label, text, field }: CopyProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const line = useRef<HTMLTextAreaElement>(null)
  function selectText() {
    const target = (field ?? line).current
    target?.focus()
    target?.select()
  }
  useLayoutEffect(() => {
    if (status === 'manual') selectText()
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      if (status === 'manual') selectText()
      else setStatus('manual')
    }
  }

  return <>
    <button type="button" className="p05-copy" aria-label={label} title={label} onClick={copy} disabled={!text.trim()}>
      {status === 'copied' ? <span role="status">已复制</span> : <><Copy size={15} aria-hidden="true" /><span>{label}</span></>}
    </button>
    {status === 'manual' && <div className="p05-manual">
      {!field && <textarea ref={line} aria-label="当前这句" rows={2} readOnly value={text} />}
      <span role="status">已选中，请手动复制。</span>
    </div>}
  </>
}

const draftKey = 'prompt-studio:poste-manuscript:v1'
const draftLimit = 4000

function readDraft(): string | null {
  try {
    const value = sessionStorage.getItem(draftKey)
    return value && value.length <= draftLimit ? value : null
  } catch { return null }
}

type ManuscriptProps = { text: string; draft: string | null; unsaved: boolean; onEdit: (next: string) => void }

function Manuscript({ text, draft, unsaved, onEdit }: ManuscriptProps) {
  const field = useRef<HTMLTextAreaElement>(null)
  const [editing, setEditing] = useState(false)
  const title = editing ? '我的手稿' : '当前组合'
  const value = editing ? draft ?? text : text

  return <section className="p05-manuscript" aria-label="看整段">
    <div>
      <h2>{title}</h2>
      {editing ? <p>只作手稿，不改变作品。<span role="status">
        {unsaved ? '暂存失败，离开前请复制。' : '仅在此标签页暂存。'}
      </span></p> : <p>切换的是事先做好的示例，不是实时生成。</p>}
      <button type="button" className="p05-edit" onClick={() => setEditing(!editing)}>
        <Feather size={15} aria-hidden="true" />{editing ? '查看当前组合' : draft === null ? '用自己的话改写' : '我的手稿'}
      </button>
    </div>
    <textarea ref={field} aria-label={title} rows={5} readOnly={!editing} maxLength={draftLimit}
      value={value} onChange={event => onEdit(event.target.value)} />
    <CopyButton key={value} field={field} label={editing ? '复制手稿' : '复制整段'} text={value} />
  </section>
}

export default function PosteProject() {
  const [state, setState] = useState(initial)
  const [view, setView] = useState<'work' | 'proof' | 'text'>('proof')
  const [draft, setDraft] = useState(readDraft)
  const [unsaved, setUnsaved] = useState(false)
  const expand = useRef<HTMLButtonElement>(null)
  const proof = view !== 'work'
  const { night, ordered, slow, letter, topic } = state
  const current = phrases[topic][Number(state[topic])]
  const other = phrases[topic][Number(!state[topic])]

  function show(next: State) {
    setState(next)
    if (view === 'text') setView('proof')
  }

  function edit(next: string) {
    setDraft(next)
    try {
      if (next) sessionStorage.setItem(draftKey, next)
      else sessionStorage.removeItem(draftKey)
      setUnsaved(false)
    } catch { setUnsaved(true) }
  }

  return <main className="p05-poste">
    <header className="p05-proof" onKeyDown={event => {
      if (event.key === 'Escape' && !event.nativeEvent.isComposing && view === 'text') {
        setView('proof')
        expand.current?.focus()
      }
    }}>
      <div className="p05-head">
        <h1><a href="#projects" title="返回项目档案" aria-label="POSTE 海边邮局 · 返回项目档案">
          <ArrowLeft size={17} aria-hidden="true" /><span lang="fr">POSTE</span> 海边邮局
        </a></h1>
        {proof && <div className="p05-topics" role="group" aria-label="换哪一句">
          <strong>换一句</strong>
          {topics.map(id => (
            <button key={id} type="button" aria-pressed={id === topic}
              onClick={() => show(focusTopic(state, id))}>
              {labels[id].name}<span>{labels[id].choices[Number(state[id])]}</span>
            </button>
          ))}
        </div>}
        <div className="p05-tools">
          {proof && <button type="button" ref={expand} aria-expanded={view === 'text'}
            onClick={() => setView(view === 'text' ? 'proof' : 'text')}>
            {view === 'text' ? '收起整段' : '看整段'}<ChevronDown size={15} aria-hidden="true" />
          </button>}
          <button type="button" aria-expanded={proof} onClick={() => setView(proof ? 'work' : 'proof')}>
            {proof ? <><Scan size={16} aria-hidden="true" />只看作品</> : <><Feather size={16} aria-hidden="true" />换一句</>}
          </button>
        </div>
      </div>
      {proof && <div className="p05-lines">
        <div className="p05-current">
          <span><Check size={15} aria-hidden="true" />正在用</span>
          <p aria-live="polite">{current}</p>
          <CopyButton key={current} label="复制这句" text={current} />
        </div>
        <button type="button" className="p05-change" onClick={() => show({ ...state, [topic]: !state[topic] })}>
          <span><ArrowLeftRight size={15} aria-hidden="true" />换成这句</span>
          <b>{other}</b>
        </button>
      </div>}
      {view === 'text' && <Manuscript text={compose(state)} draft={draft} unsaved={unsaved} onEdit={edit} />}
    </header>
    <Scene night={night} ordered={ordered} slow={slow} letter={letter}
      onLetter={index => show(openLetter(state, index))} />
  </main>
}
