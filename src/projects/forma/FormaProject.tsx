import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import InspectorPanel from '../../components/InspectorPanel'
import PreviewDock, { StudioLink } from '../../components/PreviewDock'
import ProductPreview from '../../components/ProductPreview'
import PromptPanel from '../../components/PromptPanel'
import StudioBrand from '../../components/StudioBrand'
import {
  applyStylePreset,
  assemblePrompt,
  DEFAULT_CONFIG,
  generatePromptBlocks,
  type PreviewElementId,
  type StudioConfig,
} from '../../prompt-engine'
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../../studio-settings'
import { formaRef } from '../../references/catalog'
import { forma, type View } from '../routes'

function Masthead({ view, reference }: { view: 'map' | 'studio'; reference: string }) {
  return (
    <header className="ps-masthead ps-forma-header">
      <a className="ps-back" href="#projects" aria-label="返回项目档案">
        <StudioBrand />
        <span>项目档案</span>
      </a>
      <nav className="ps-views" aria-label="切换视图">
        <a href={forma.links.map} aria-current={view === 'map' ? 'page' : undefined}>爆炸图</a>
        {view === 'studio' && <a href={forma.links.studio} aria-current="page">工作台</a>}
        <a href={reference} title="提取当前所选元素的样式与交互">提取参考</a>
        <a href={forma.links.preview}>完整预览 <span aria-hidden="true">↗</span></a>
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

interface FormaProjectProps {
  view: View
  draft?: RefObject<typeof DEFAULT_SETTINGS | null>
}

export default function FormaProject({ view, draft }: FormaProjectProps) {
  const inspector = useRef<HTMLElement>(null)
  const [settings, setSettings] = useState(() => draft?.current ?? loadSettings())
  const [saved, setSaved] = useState(true)
  const [comparing, setComparing] = useState(false)
  const { config, presetId, selectedElement, manualEdits } = settings
  const promptBlocks = generatePromptBlocks(config, presetId, manualEdits)
  const assembledPrompt = assemblePrompt(promptBlocks)

  useEffect(() => {
    const persisted = saveSettings(settings)
    if (draft) draft.current = persisted ? null : settings
    setSaved(persisted)
  }, [settings, draft])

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
        <PreviewDock links={forma.links} />
        {product}
      </main>
    )
  }

  const header = <Masthead view={view} reference={formaRef(selectedElement, presetId, config)} />
  if (view === 'map') {
    return (
      <div className="ps-map">
        {header}
        <main>
          <div className="ps-title">
            <h1>提示词爆炸图</h1>
            <p>点选标注或页面元素，查看每段提示词的作用。</p>
          </div>
          <PromptPanel blocks={promptBlocks} selectedElement={selectedElement} onSelect={setSelectedElement} assembledPrompt={assembledPrompt}>
            {product}
          </PromptPanel>
        </main>
        <StudioLink href={forma.links.studio} />
      </div>
    )
  }

  return (
    <div className="ps-studio">
      {header}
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
