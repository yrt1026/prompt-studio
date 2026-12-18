import { useEffect, useRef, useState, type CSSProperties } from 'react'
import InspectorPanel from './components/InspectorPanel'
import PreviewDock, { StudioLink } from './components/PreviewDock'
import ProductPreview from './components/ProductPreview'
import PromptPanel from './components/PromptPanel'
import {
  applyStylePreset,
  assemblePrompt,
  DEFAULT_CONFIG,
  generatePromptBlocks,
  type PreviewElementId,
  type StudioConfig,
} from './prompt-engine'
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './studio-settings'
import './styles.css'

const viewTitles = { map: '提示词爆炸图', studio: '工作台', preview: 'FORMA AUDIO · 静听一号' }
type View = keyof typeof viewTitles

function readView(): View {
  if (location.hash === '#studio') return 'studio'
  if (location.hash === '#preview') return 'preview'
  return 'map'
}

function useView() {
  const [view, setView] = useState(readView)
  useEffect(() => {
    const navigate = () => {
      const next = readView()
      if (location.hash !== `#${next}`) history.replaceState(history.state, '', `#${next}`)
      document.title = next === 'preview' ? viewTitles.preview : `${viewTitles[next]} — Prompt Studio`
      document.documentElement.scrollTop = 0
      setView(next)
    }
    navigate()
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  return view
}

function Masthead({ view }: { view: 'map' | 'studio' }) {
  return (
    <header className="ps-masthead">
      <div className="ps-brand" lang="en">
        <span className="ps-mark" aria-hidden="true"><i /><i /><i /></span>
        <span>prompt<span>studio</span></span>
      </div>
      <nav className="ps-views" aria-label="切换视图">
        <a href="#map" aria-current={view === 'map' ? 'page' : undefined}>爆炸图</a>
        {view === 'studio' && <a href="#studio" aria-current="page">工作台</a>}
        <a href="#preview">完整预览 <span aria-hidden="true">↗</span></a>
      </nav>
    </header>
  )
}

function previewStyle(config: StudioConfig) {
  return {
    '--product-accent': config.primaryColor,
    '--product-radius': `${config.cornerRadius}px`,
    '--product-title-size': `${config.titleSize}px`,
    '--product-body-size': `${config.bodySize}px`,
  } as CSSProperties
}

export default function App() {
  const view = useView()
  const inspector = useRef<HTMLElement>(null)
  const [settings, setSettings] = useState(loadSettings)
  const [saved, setSaved] = useState(true)
  const [comparing, setComparing] = useState(false)
  const { config, presetId, selectedElement, manualEdits } = settings
  const promptBlocks = generatePromptBlocks(config, presetId, manualEdits)
  const assembledPrompt = assemblePrompt(promptBlocks)

  useEffect(() => {
    setSaved(saveSettings(settings))
  }, [settings])

  function setSelectedElement(element: PreviewElementId) {
    if (inspector.current) inspector.current.scrollTop = 0
    setSettings((current) => ({ ...current, selectedElement: element }))
  }

  const product = (
    <ProductPreview
      mode={view}
      config={view === 'studio' ? config : { ...config, deviceFrame: 'none' }}
      presetId={presetId}
      highlightedElement={view === 'preview' ? null : selectedElement}
      onSelect={view === 'preview' ? undefined : setSelectedElement}
      style={previewStyle(config)}
      testId="preview-page-current"
    />
  )

  if (view === 'preview') {
    return (
      <main className="ps-site" aria-label="完整预览">
        <PreviewDock />
        {product}
      </main>
    )
  }

  if (view === 'map') {
    return (
      <div className="ps-map">
        <Masthead view={view} />
        <main>
          <div className="ps-title">
            <h1>提示词爆炸图</h1>
            <p>点选标注或页面元素，查看每段提示词的作用。</p>
          </div>
          <PromptPanel blocks={promptBlocks} selectedElement={selectedElement} onSelect={setSelectedElement} assembledPrompt={assembledPrompt}>
            {product}
          </PromptPanel>
        </main>
        <StudioLink />
      </div>
    )
  }

  return (
    <div className="ps-studio">
      <Masthead view={view} />
      <main className="ps-workspace" aria-label="工作台">
        <section className="ps-stage" aria-label="实时预览">
          <div className="ps-stage-bar">
            <h1>工作台</h1>
            <span>点选页面元素，查看对应提示词。</span>
            <button type="button" aria-pressed={comparing} onClick={() => setComparing(!comparing)}>
              {comparing ? '退出对比' : '对比样式'}
            </button>
          </div>
          <div className={`ps-samples${comparing ? ' ps-compare' : ''}`}>
            {comparing && (
              <div className="ps-sample">
                <div className="ps-comparison-label"><strong>调整前</strong> 中性基线 · 只读</div>
                <ProductPreview
                  mode="studio"
                  config={{ ...DEFAULT_CONFIG, deviceFrame: config.deviceFrame }}
                  presetId="neutral"
                  highlightedElement={null}
                  style={previewStyle(DEFAULT_CONFIG)}
                  testId="preview-page-before"
                />
              </div>
            )}
            <div className="ps-sample">
              {comparing && <div className="ps-comparison-label"><strong>当前版本</strong> 可点选</div>}
              {product}
            </div>
          </div>
        </section>
        <InspectorPanel
          ref={inspector}
          config={config}
          presetId={presetId}
          blocks={promptBlocks}
          selectedElement={selectedElement}
          onSelect={setSelectedElement}
          manualEdits={manualEdits}
          saved={saved}
          onReset={() => {
            setSettings(DEFAULT_SETTINGS)
            setComparing(false)
          }}
          onEdit={(id, value) => {
            const next = { ...manualEdits }
            if (value === undefined) delete next[id]
            else next[id] = value
            setSettings((current) => ({ ...current, manualEdits: next }))
          }}
          onConfigChange={(key, value, target) => setSettings((current) => ({
            ...current,
            config: { ...current.config, [key]: value },
            selectedElement: target ?? current.selectedElement,
          }))}
          onPresetSelect={(id) => setSettings((current) => ({
            ...current, presetId: id, config: applyStylePreset(current.config, id), selectedElement: 'visual',
          }))}
        />
      </main>
    </div>
  )
}
