import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowUpRight, BookOpen, Copy, RotateCcw } from 'lucide-react'
import { useCopy } from '../../references/ReferenceHandoff'
import { vela, type View } from '../routes'
import Showroom, { AngleButtons } from './Showroom'
import {
  choices,
  defaultPresentation,
  explain,
  loadState,
  parts,
  reduceVela,
  saveState,
  type Design,
  type Part,
  type Presentation,
  type Scene,
  type VelaAction,
  type VelaState,
} from './model'
import './vela-tools.css'

interface VelaProjectProps {
  view: View
  draft: RefObject<VelaState | null>
  focus?: Part
}

const sceneNames: Record<Scene, string> = { opening: '开场', story: '故事', facts: '参数' }

function PartIndex({ selected, config, onSelect }: { selected: Part; config: Design; onSelect: (part: Part) => void }) {
  return <nav className="vg-tools-part-index" aria-label="画面里的六处语言">
    {parts.map(part => {
      const item = explain(part, config)
      return <button key={part} type="button" aria-pressed={selected === part} onClick={() => onSelect(part)}>
        <span>{item.number}</span>{item.name}
      </button>
    })}
  </nav>
}

function ToolHeader({ view }: { view: View }) {
  return <header className="vg-tools-header">
    <a className="vg-tools-back" href="#projects" aria-label="返回项目档案">
      <span className="vg-tools-monogram" aria-hidden="true">V</span>
      <strong>VELA GT</strong>
    </a>
    <nav aria-label="VELA GT 视图">
      <a href={vela.links.preview} aria-current={view === 'preview' ? 'page' : undefined}>完整预览</a>
      <a href={vela.links.map} aria-current={view === 'map' ? 'page' : undefined}>元素地图</a>
      <a href={vela.links.studio} aria-current={view === 'studio' ? 'page' : undefined}>样式工作台</a>
    </nav>
    <a className="vg-tools-reference-link" href="#references" aria-label="参考库"><BookOpen size={17} aria-hidden="true" /><span>参考库</span></a>
  </header>
}

interface ToolProps {
  state: VelaState
  send: (action: VelaAction) => void
}

function CopyActions({ config, phrase }: { config: Design; phrase: string }) {
  const all = parts.map(part => explain(part, config).phrase).join('\n')
  // A stale copy attempt must not show feedback or a manual field for new instructions.
  return <CopyButtons key={`${phrase}\n${all}`} phrase={phrase} all={all} />
}

function CopyButtons({ phrase, all }: { phrase: string; all: string }) {
  const { copy, feedback } = useCopy()
  return <div className="vg-tools-copy-actions">
    <button className="vg-tools-copy-main" type="button" onClick={event => void copy(event.currentTarget, phrase, '这一句')}>
      <Copy size={15} aria-hidden="true" />复制这一句
    </button>
    <button type="button" onClick={event => void copy(event.currentTarget, all, '整份选择')}>复制整份选择</button>
    {feedback}
  </div>
}

function VelaMap({ state, send }: ToolProps) {
  const selected = explain(state.selected, state.config)

  return <div className="vg-tools-tool vg-tools-map-tool">
    <ToolHeader view="map" />
    <main>
      <PartIndex selected={state.selected} config={state.config} onSelect={part => send({ type: 'select', part })} />
      <div className="vg-tools-map-layout">
        <section className="vg-tools-map-visual" aria-label={`${sceneNames[selected.scene]}部分的实际画面`}>
          <div className="vg-tools-stage-heading"><h1>看见效果，再找到说法</h1><span>点编号或画面里的元素</span></div>
          <div className="vg-tools-map-canvas">
            <Showroom config={state.config} presentation={state.presentation} section={selected.scene} selected={state.selected}
              onSelect={part => send({ type: 'select', part })} />
          </div>
        </section>
        <aside className="vg-tools-map-notes" aria-label="元素说明">
          <article className="vg-tools-explanation" aria-live="polite">
            <div className="vg-tools-explanation-title">
              <span>{selected.number}</span><div><h2>{selected.name}</h2><p>{selected.term}</p></div>
              <a href={vela.links.studio} aria-label={`试换并比较${selected.name}`}>
                试换并比较 <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
            <p className="vg-tools-feel">{selected.feel}</p>
            <div className="vg-tools-explain-rows">
              <p><span>你看到的</span><strong>{selected.choice}</strong></p>
              <p><span>使用场景</span><strong>{selected.usage}</strong></p>
            </div>
            <blockquote>{selected.phrase}</blockquote>
            <CopyActions config={state.config} phrase={selected.phrase} />
          </article>
        </aside>
      </div>
    </main>
  </div>
}

function ComparisonPane({ title, label, config, scene, width, presentation }: {
  title: string; label: string; config: Design; scene: Scene; width: number; presentation?: Presentation
}) {
  const frame = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const canvas = frame.current!
    const sheet = page.current!
    // Lay out the scene at its intended breakpoint. Only the inert artwork scales.
    function fit() {
      const scale = canvas.getBoundingClientRect().width / width
      if (!scale) return
      sheet.style.transform = `scale(${scale})`
      canvas.style.height = `${Math.ceil(sheet.offsetHeight * scale)}px`
    }
    fit()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', fit)
      return () => window.removeEventListener('resize', fit)
    }
    let pending = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(fit)
    })
    observer.observe(canvas)
    observer.observe(sheet)
    return () => { observer.disconnect(); cancelAnimationFrame(pending) }
  }, [width, scene])

  return <section className="vg-tools-comparison-pane" style={{ maxWidth: width }}>
    <h2><span>{title}</span>{label}</h2>
    <div className="vg-tools-compare-canvas" ref={frame}>
      <div ref={page} style={{ width, transformOrigin: 'top left' }}>
        <Showroom config={config} section={scene} presentation={presentation} compact />
      </div>
    </div>
  </section>
}

function comparisonChoice(part: Part, config: Design, request: string | null) {
  const available = choices[part]
  const current = config[part]
  const requested = available.find(choice => choice.value === request && choice.value !== current)
  return requested ?? available.find(choice => choice.value !== current) ?? available[0]
}

function VelaStudio({ state, send }: ToolProps) {
  const item = explain(state.selected, state.config)
  const selectedScene = item.scene
  const [comparing, setComparing] = useState(false)
  const [phone, setPhone] = useState(false)
  const framing = { scene: selectedScene, width: phone ? 360 : 900, presentation: state.presentation }
  const [requestedCompare, setRequestedCompare] = useState<string | null>(null)
  const alternative = comparisonChoice(state.selected, state.config, requestedCompare)
  const otherConfig = { ...state.config, [state.selected]: alternative.value } as Design
  const available = choices[state.selected]
  const current = state.config[state.selected]

  function selectPart(part: Part) {
    setRequestedCompare(null)
    send({ type: 'select', part })
  }

  return <div className="vg-tools-tool vg-tools-studio-tool">
    <ToolHeader view="studio" />
    <main>
      <PartIndex selected={state.selected} config={state.config} onSelect={selectPart} />
      <section className="vg-tools-controls" aria-label="调整这一处的样子">
        <div className="vg-tools-choice-list" role="group" aria-label={item.name}>
          <span>选用</span>
          {available.map(choice => <button key={choice.value} type="button" aria-pressed={current === choice.value}
            aria-description={choice.detail} onClick={() => send({ type: 'change', key: state.selected, value: choice.value } as VelaAction)}>
            {choice.label}
          </button>)}
        </div>
        <div className="vg-tools-alternatives" role="group" aria-label="拿哪种处理来比较">
          <span>对照</span>
          {available.filter(choice => choice.value !== current).map(choice => <button key={choice.value}
            type="button" aria-pressed={comparing && alternative.value === choice.value} aria-description={choice.detail}
            onClick={() => { setRequestedCompare(choice.value); setComparing(true) }}>
            {choice.label}
          </button>)}
        </div>
      </section>
      <div className="vg-tools-studio-layout" data-comparing={comparing}>
        <section className="vg-tools-studio-stage" aria-label="实时画面">
          <div className="vg-tools-stage-heading">
            <h1>{item.name}</h1>
            {comparing && <div className="vg-tools-format" role="group" aria-label="比较画幅">
              <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>宽屏</button>
              <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>手机</button>
            </div>}
            <button type="button" className="vg-tools-compare-toggle" aria-pressed={comparing}
              onClick={() => setComparing(value => !value)}>{comparing ? '收起比较' : '比较效果'}</button>
          </div>
          {comparing && selectedScene === 'opening' && (
            <div className="vg-tools-stage-heading" role="group" aria-label="同步切换车身视角">
              <span>两边同步，不改样式</span>
              <div className="vg-tools-format">
                <AngleButtons angle={state.presentation?.angle ?? defaultPresentation.angle}
                  setAngle={angle => send({ type: 'angle', angle })} />
              </div>
            </div>
          )}
          {comparing ? <div className="vg-tools-comparison" data-phone={phone} role="group" aria-label="同一画面的两种处理">
            <ComparisonPane title="当前选择" label={item.choice} config={state.config} {...framing} />
            <ComparisonPane title="拿来比较" label={alternative.label} config={otherConfig} {...framing} />
          </div> : <div className="vg-tools-live-canvas">
            <Showroom config={state.config} presentation={state.presentation} onBrowse={send} section={selectedScene} />
          </div>}
        </section>
        <aside className="vg-tools-prompt-note" aria-label="可以这样描述">
          <div>
            <h2>{item.choice}</h2>
            <p>{item.detail}</p>
            {comparing && <p>对照只供预览。想保留哪一种，就在「选用」里点它。</p>}
          </div>
          <div>
            <h2>你可以这样说</h2>
            <p>{item.phrase}</p>
            <CopyActions config={state.config} phrase={item.phrase} />
          </div>
          <button className="vg-tools-reset" type="button" onClick={() => {
            send({ type: 'reset' }); setRequestedCompare(null); setComparing(false); setPhone(false)
          }}>
            <RotateCcw size={14} aria-hidden="true" />恢复起始样子
          </button>
        </aside>
      </div>
    </main>
  </div>
}

export default function VelaProject({ view, draft, focus }: VelaProjectProps) {
  const [state, setState] = useState<VelaState>(() => {
    const base = draft.current ?? loadState()
    return focus ? { ...base, selected: focus } : base
  })
  const [saved, setSaved] = useState(true)

  useEffect(() => {
    if (focus) setState(current => reduceVela(current, { type: 'select', part: focus }))
  }, [focus])

  useEffect(() => {
    const persisted = saveState(state)
    draft.current = persisted ? null : state
    setSaved(persisted)
  }, [state, draft])

  function send(action: VelaAction) {
    if (view === 'map' && focus && action.type === 'select') {
      const target = `${vela.links.map}/${action.part}`
      if (location.hash !== target) location.replace(target)
    }
    setState(current => reduceVela(current, action))
  }

  return <>
    {!saved && <p className="vg-tools-storage-note" role="status">浏览器无法保存，刷新或关闭页面后会丢失本次修改。</p>}
    {view === 'preview' && <Showroom config={state.config} presentation={state.presentation} onBrowse={send} />}
    {view === 'map' && <VelaMap state={state} send={send} />}
    {view === 'studio' && <VelaStudio state={state} send={send} />}
  </>
}
