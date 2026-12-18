import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode } from 'react'
import {
  Bookmark, ChevronRight, Columns2, Columns3, Layers3, LocateFixed, Maximize2, Minimize2, Monitor,
  PanelLeftClose, PanelLeftOpen, Redo2, RotateCcw, Smartphone, Undo2,
} from 'lucide-react'
import { Magnifier, PresetProofs } from './ChartBench'
import Dashboard from './Dashboard'
import { Editor, type Tab } from './Editor'
import { initial, type State, type Action } from './history'
import { Layers } from './Layers'
import { presets } from './model'
import { Sheet } from './PromptSheet'
import { Sample, type Focus } from './Sample'
import { Snapshots } from './Snapshots'
import { parts, targets, type Design, type Section } from './prompts'

interface WorkshopProps {
  state: State
  send: Dispatch<Action>
  saved: boolean
}

type Reference = { previous?: Design; key: string }

interface StageProps extends Focus {
  present: Design
  zoom: boolean
  base?: Design
  focusRequest: number
  children: ReactNode
}

function locate(viewport: HTMLElement, target: Element, center: boolean) {
  const box = target.getBoundingClientRect()
  const bounds = viewport.getBoundingClientRect()
  if (!box.width || !bounds.width) return
  if (center || box.top < bounds.top || box.bottom > bounds.bottom) {
    viewport.scrollTop += box.top - bounds.top - Math.max(12, (bounds.height - box.height) / 2)
  }
  if (center || box.left < bounds.left || box.right > bounds.right) {
    viewport.scrollLeft += box.left - bounds.left - Math.max(12, (bounds.width - box.width) / 2)
  }
}

function Stage({ present, selected, onSelect, base, focusRequest, children, zoom }: StageProps) {
  const [phone, setPhone] = useState(() => window.matchMedia?.('(max-width: 740px)').matches ?? false)
  const [actual, setActual] = useState(false)
  const [showBase, setShowBase] = useState(false)
  const scene = useRef<HTMLDivElement>(null)
  const pending = useRef(0)
  const width = phone ? 390 : 1280
  const comparing = Boolean(base)
  function cancelLocate() {
    if (pending.current) window.cancelAnimationFrame(pending.current)
    pending.current = 0
  }
  function reveal(center: boolean) {
    cancelLocate()
    setShowBase(false)
    // Reveal first. Sample may still need its ResizeObserver → animation frame
    // to fit the new paper. Wait only for this request, never track user scroll.
    let retries = 2
    function position() {
      pending.current = 0
      const viewport = scene.current!
      const target = viewport.querySelector(`[data-atlas-target="${selected}"]`)
      const layout = target?.closest('.atw-layout')
      if (!target || !layout) return
      const page = layout.getBoundingClientRect()
      const paper = layout.parentElement!.getBoundingClientRect()
      const scaling = Math.abs(page.width - paper.width) > 1 || Math.abs(page.height - paper.height) > 1
      if (scaling && retries-- > 0) {
        pending.current = window.requestAnimationFrame(position)
        return
      }
      locate(viewport, target, center)
    }
    pending.current = window.requestAnimationFrame(position)
  }
  useLayoutEffect(() => {
    if (!zoom) reveal(false)
    return cancelLocate
  }, [selected, focusRequest, phone, actual, comparing, zoom])
  if (zoom) return <Magnifier config={present.config} selected={selected} onSelect={onSelect} />
  return (
    <section className="atw-stage" aria-label="实时看板">
      <div className="atw-devices">
        <button type="button" className="atw-icon" aria-label="桌面画布" title="桌面 · 1280 px" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor size={17} /></button>
        <button type="button" className="atw-icon" aria-label="手机画布" title="手机 · 390 px" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone size={17} /></button>
        <span>{width} px</span>
        <button type="button" className="atw-scale" aria-pressed={actual} onClick={() => setActual(!actual)}>{actual ? '适应宽度' : '原大 1:1'}</button>
        <button type="button" className="atw-icon" title="定位当前元素" aria-label="定位当前元素"
          onClick={() => reveal(true)}><LocateFixed size={16} /></button>
        {children}
        {!comparing && <small>点选画面中的元素，调整对应参数。</small>}
        {comparing && (
          <div className="atw-sides" role="group" aria-label="窄屏对照切换">
            <button type="button" aria-pressed={showBase} onClick={() => { cancelLocate(); setShowBase(true) }}>对照</button>
            <button type="button" aria-pressed={!showBase} onClick={() => setShowBase(false)}>当前</button>
          </div>
        )}
      </div>
      <div className="atw-scene" ref={scene} tabIndex={0} aria-label="滚动查看看板" data-pair={comparing} data-actual={actual}
        onWheel={cancelLocate} onTouchMove={cancelLocate}>
        {base && (
          <div className="atw-proof" aria-label="对照看板，只读" data-show={showBase}>
            <div>对照 · 只读</div>
            <Sample width={width} actual={actual}><Dashboard config={base.config} readOnly /></Sample>
          </div>
        )}
        <div className="atw-proof" data-show={!comparing || !showBase}>
          {base && <div>当前 · 可点选</div>}
          <Sample width={width} actual={actual}>
            <Dashboard config={present.config} selected={selected} onSelect={onSelect} />
          </Sample>
        </div>
      </div>
    </section>
  )
}

export function Workshop({ state, send, saved }: WorkshopProps) {
  const [tab, setTab] = useState<Tab>('local')
  const [focusRequest, setFocusRequest] = useState(0)
  const [dialog, setDialog] = useState<'reset' | 'snapshots' | 'layers' | 'presets' | null>(null)
  const [reference, setReference] = useState<Reference | null>(null)
  const [zoom, setZoom] = useState(false)
  const [folded, setFolded] = useState(false)
  const { past, future, snapshots, selected, present } = state
  const styleName = presets[present.config.theme].name
  const inTrend = (id: typeof selected) => id === 'trend' || parts[id].parent === 'trend'
  const versions = [
    ...(reference?.previous ? [{ key: 'previous', name: '上次调整前', design: reference.previous }] : []),
    { key: 'initial', name: '默认设计', design: initial.present },
    ...snapshots.map(s => ({ ...s, key: `snapshot:${s.name}` })),
  ]
  const chosen = reference && (versions.find(v => v.key === reference.key) ?? versions[0])
  function compare(name?: string) {
    setZoom(false)
    // Freeze the actual prior version, not a moving undo pointer or a generic preset.
    const previous = past.at(-1)
    setReference({ previous, key: name ? `snapshot:${name}` : previous ? 'previous' : 'initial' })
    setTab('diff')
  }
  function exitCompare() {
    setReference(null)
    if (tab === 'diff') setTab('local')
  }
  function focus(id: Section) {
    setTab(id === 'global' ? 'global' : 'local')
    if (id !== 'global') {
      if (!inTrend(id)) setZoom(false)
      // A diff heading can request the already-selected element on a hidden canvas.
      if (id === selected) setFocusRequest(n => n + 1)
      send({ type: 'select', id })
    }
  }
  useEffect(() => {
    function undo(event: KeyboardEvent) {
      if (dialog || event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)
        || (event.target instanceof Element && event.target.closest('dialog, textarea, input[type="text"], [contenteditable]'))) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      event.preventDefault()
      send({ type: event.shiftKey || key === 'y' ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', undo)
    return () => window.removeEventListener('keydown', undo)
  }, [dialog, send])

  return (
    <main className="atw-workshop" aria-label="工作台" data-folded={folded}>
      <aside className="atw-rail" hidden={folded}>
        <h1><Layers3 size={17} />看板图层<span>{targets.length}</span></h1>
        <Layers selected={selected} onSelect={focus} />
        <button type="button" className="atw-theme" aria-label={`编辑当前风格：${styleName}`} onClick={() => setTab('global')}>
          <i style={{ background: present.config.accent }} />
          <span>{styleName}<small>{present.config.accent}</small></span>
          <ChevronRight size={16} />
        </button>
      </aside>
      <div className="atw-tools">
        <button type="button" className="atw-icon atw-fold" aria-label={folded ? '展开图层' : '收起图层'}
          title={folded ? '展开图层' : '收起图层'} aria-expanded={!folded}
          onClick={() => { setFolded(!folded); setFocusRequest(n => n + 1) }}>
          {folded ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
        <button type="button" className="atw-show-layers" aria-haspopup="dialog" onClick={() => setDialog('layers')}><Layers3 size={16} />图层</button>
        <button type="button" className="atw-styles" aria-haspopup="dialog" onClick={() => setDialog('presets')}><Columns3 size={16} />预设对比</button>
        {!reference && inTrend(selected) && <button type="button" className="atw-zoom" aria-pressed={zoom}
          onClick={() => { setZoom(!zoom); setTab('local') }}>
          {zoom ? <><Minimize2 size={16} />返回看板</> : <><Maximize2 size={16} />放大趋势图</>}
        </button>}
        <button type="button" className="atw-icon atw-undo" aria-label="撤销" title="撤销" disabled={!past.length} onClick={() => send({ type: 'undo' })}><Undo2 size={17} /></button>
        <button type="button" className="atw-icon" aria-label="重做" title="重做" disabled={!future.length} onClick={() => send({ type: 'redo' })}><Redo2 size={17} /></button>
        <button type="button" className="atw-reset" aria-label="重置" title="重置" onClick={() => setDialog('reset')}><RotateCcw size={15} /><span>重置</span></button>
        <button type="button" className="atw-snap" aria-label="快照" title="快照" aria-haspopup="dialog" onClick={() => setDialog('snapshots')}><Bookmark size={15} /><span>快照</span></button>
        <button type="button" className="atw-versions" aria-label={reference ? '退出对比' : '对比'}
          title={reference ? '退出版本对比' : '对比之前的版本或指定快照'} aria-pressed={Boolean(reference)} onClick={() => reference ? exitCompare() : compare()}>
          <Columns2 size={15} /><span>{reference ? '退出对比' : '版本对比'}</span>
        </button>
      </div>
      <Stage present={present} selected={selected} onSelect={focus} base={chosen?.design} focusRequest={focusRequest} zoom={zoom}>
        {reference && chosen && (
          <select aria-label="对照版本" value={chosen.key} onChange={e => setReference({ ...reference, key: e.target.value })}>
            {versions.map(({ key, name }) => <option key={key} value={key}>{key.startsWith('snapshot:') && '快照 · '}{name}</option>)}
          </select>
        )}
      </Stage>
      <Editor state={state} send={send} tab={tab} setTab={setTab} focus={focus} saved={saved} base={chosen?.design} />
      {dialog === 'presets' && (
        <PresetProofs config={present.config} close={() => setDialog(null)} adopt={theme => {
          send({ type: 'change', patch: presets[theme].settings })
          setDialog(null)
        }} />
      )}
      {dialog === 'layers' && (
        <Sheet title="看板图层" close={() => setDialog(null)}>
          <Layers selected={selected} onSelect={id => { focus(id); setDialog(null) }} />
        </Sheet>
      )}
      {dialog === 'snapshots' && (
        <Snapshots snapshots={snapshots} saved={saved} compare={compare} close={() => setDialog(null)}
          send={action => {
            if (action.type === 'restore' || (action.type === 'delete' && reference?.key === `snapshot:${action.name}`)) exitCompare()
            send(action)
          }} />
      )}
      {dialog === 'reset' && (
        <Sheet title="重置设计？" close={() => setDialog(null)}>
          <p>恢复默认参数和提示词，保留已命名的快照。此操作可撤销。</p>
          <footer>
            <button type="button" className="atw-button" onClick={() => setDialog(null)}>取消</button>
            <button type="button" className="atw-primary" onClick={() => { send({ type: 'reset' }); exitCompare(); setDialog(null) }}>确认重置</button>
          </footer>
        </Sheet>
      )}
    </main>
  )
}
