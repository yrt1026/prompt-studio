import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import InspectorPanel from './components/InspectorPanel'
import ProductPreview from './components/ProductPreview'
import PromptPanel from './components/PromptPanel'
import {
  applyStylePreset,
  assemblePrompt,
  DEFAULT_CONFIG,
  generatePromptBlocks,
  STYLE_PRESETS,
} from './prompt-engine'
import type { PreviewElementId, PresetId, PromptBlockId, StudioConfig } from './prompt-engine'
import { createWorkerAdapter } from './worker-adapter'
import type { WorkerRun } from './worker-adapter'
import './styles.css'

const initialBlocks = generatePromptBlocks(DEFAULT_CONFIG, 'neutral')
const demoFixture: WorkerRun = {
  id: 'fixture-001',
  model: 'niuma-1',
  status: 'completed',
  mode: 'local-demo',
  createdAt: '固定样例',
  prompt: assemblePrompt(initialBlocks),
  resultLabel: '本地固定演示结果 · 未调用真实模型',
  assets: [],
  metadata: { adapter: 'fixture' },
  elements: [],
  promptBlockMapping: {},
}

const adapter = createWorkerAdapter()
const isLiveAdapter = Boolean(import.meta.env.VITE_NIUMA_WORKER_URL)

const elementLabels: Record<PreviewElementId, string> = {
  hero: '主视觉版式',
  visual: '产品视觉',
  content: '产品文案',
  details: '组件细节',
}

const previewStyle = (config: StudioConfig): CSSProperties => ({
  '--product-accent': config.primaryColor,
  '--product-radius': `${config.cornerRadius}px`,
}) as CSSProperties

function App() {
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_CONFIG)
  const [presetId, setPresetId] = useState<PresetId>('neutral')
  const [selectedElement, setSelectedElement] = useState<PreviewElementId>('hero')
  const [editingBlock, setEditingBlock] = useState<PromptBlockId | null>(null)
  const [manualEdits, setManualEdits] = useState<Partial<Record<PromptBlockId, string>>>({})
  const [compareMode, setCompareMode] = useState(false)
  const [runs, setRuns] = useState<WorkerRun[]>([demoFixture])
  const [activeRunId, setActiveRunId] = useState(demoFixture.id)
  const [runPending, setRunPending] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)

  const promptBlocks = useMemo(
    () => generatePromptBlocks(config, presetId).map((block) => ({
      ...block,
      text: manualEdits[block.id] ?? block.text,
    })),
    [config, presetId, manualEdits],
  )
  const assembledPrompt = useMemo(() => assemblePrompt(promptBlocks), [promptBlocks])
  const activeRun = runs.find((run) => run.id === activeRunId) ?? runs[0] ?? demoFixture

  function updateConfig<K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) {
    setConfig((current) => ({ ...current, [key]: value }))
  }

  function selectPreset(nextPreset: PresetId) {
    setPresetId(nextPreset)
    setConfig((current) => applyStylePreset(current, nextPreset))
  }

  function editBlock(blockId: PromptBlockId, value: string) {
    setManualEdits((current) => ({ ...current, [blockId]: value }))
  }

  function resetBlock(blockId: PromptBlockId) {
    setManualEdits(({ [blockId]: _removed, ...remaining }) => remaining)
  }

  async function runDemo() {
    setRunPending(true)
    setRunError(null)
    try {
      const run = await adapter.run({
        pageType: 'product-showcase',
        layout: 'shared-product-showcase',
        style: presetId,
        config,
        presetId,
        promptBlocks,
        prompt: assembledPrompt,
      })
      setRuns((current) => [run, ...current])
      setActiveRunId(run.id)
      if (run.status === 'failed') {
        setRunError(run.error ?? 'niuma-1 返回了失败状态。')
      }
    } catch (error) {
      setRunError(error instanceof Error ? error.message : '运行失败，请稍后重试。')
    } finally {
      setRunPending(false)
    }
  }

  return (
    <div className="studio-app">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-glyph" aria-hidden="true"><span /><span /><span /></div>
          <span className="brand-name">prompt<span>studio</span></span>
          <span className="topbar-divider" />
          <span className="workspace-crumb">内部工作区 <span>／</span> 视觉生成</span>
        </div>
        <div className="topbar-status">
          <span className="local-status-dot" />
          <span>{isLiveAdapter ? 'niuma-1 连接模式' : '本地演示模式'}</span>
          <span className="topbar-version">v0.1</span>
        </div>
      </header>

      <div className="page-toolbar">
        <div className="page-heading">
          <div className="eyebrow"><span className="eyebrow-mark" /> PRODUCT SHOWCASE <span className="eyebrow-slash">/</span> 页面实验</div>
          <div className="heading-row">
            <h1>Prompt Studio</h1>
            <span className="draft-chip">未命名实验 <span>⌄</span></span>
          </div>
          <p>从意图到页面：把提示词拆开，再逐项调整。</p>
        </div>
        <div className="toolbar-actions">
          <div className="model-pill"><span className="model-pill-dot" /> niuma-1 <span>·</span> {adapter.constructor.name === 'NiumaWorkerAdapter' ? '真实适配器' : '本地适配器'}</div>
          <button
            className={`button button-secondary compare-button ${compareMode ? 'is-active' : ''}`}
            type="button"
            aria-label="对比样式"
            aria-pressed={compareMode}
            onClick={() => setCompareMode((current) => !current)}
          >
            <span className="compare-icon" aria-hidden="true"><i /><i /></span>
            {compareMode ? '退出对比' : '对比样式'}
          </button>
          <button className="button button-primary run-button" type="button" onClick={runDemo} disabled={runPending}>
            <span className="run-icon" aria-hidden="true">{runPending ? '···' : '↗'}</span>
            {runPending ? '正在记录…' : '运行演示'}
          </button>
          {runError && <span className="run-error" role="alert">{runError}</span>}
        </div>
      </div>

      <main className="workbench" aria-label="Prompt Studio 工作区">
        <PromptPanel
          blocks={promptBlocks}
          selectedElement={selectedElement}
          editingBlock={editingBlock}
          manualEdits={manualEdits}
          onSelect={(elementId) => setSelectedElement(elementId)}
          onToggleEdit={(blockId) => setEditingBlock((current) => current === blockId ? null : blockId)}
          onEdit={editBlock}
          onReset={resetBlock}
        />

        <section className="stage-panel" aria-label="页面预览和运行历史">
          <div className="stage-heading">
            <div className="stage-title-wrap">
              <span className="stage-icon" aria-hidden="true">▧</span>
              <div>
                <h2>页面预览</h2>
                <p>{compareMode ? '中性基线与当前配置' : '共享商品展示版式'} <span className="stage-separator">·</span> 实时更新</p>
              </div>
            </div>
            <div className="stage-tools">
              <span className="live-mark"><i /> 实时预览</span>
              <span className="stage-zoom">100%</span>
            </div>
          </div>
          <div className={`preview-stage ${compareMode ? 'is-comparing' : ''}`}>
            {compareMode ? (
              <div className="compare-grid">
                <div className="compare-column">
                  <div className="compare-label"><span>调整前</span><small>中性产品 · 基线</small></div>
                  <ProductPreview
                    config={DEFAULT_CONFIG}
                    presetId="neutral"
                    highlightedElement={null}
                    onSelect={() => undefined}
                    style={previewStyle(DEFAULT_CONFIG)}
                    testId="preview-page-before"
                  />
                </div>
                <div className="compare-divider"><span>VS</span></div>
                <div className="compare-column">
                  <div className="compare-label"><span>当前版本</span><small>{STYLE_PRESETS[presetId].name}</small></div>
                  <ProductPreview
                    config={config}
                    presetId={presetId}
                    highlightedElement={selectedElement}
                    onSelect={setSelectedElement}
                    style={previewStyle(config)}
                    testId="preview-page-current"
                  />
                </div>
              </div>
            ) : (
              <ProductPreview
                config={config}
                presetId={presetId}
                highlightedElement={selectedElement}
                onSelect={setSelectedElement}
                style={previewStyle(config)}
                testId="preview-page-current"
              />
            )}
          </div>
          <section className="history-panel" aria-label="运行历史">
            <div className="history-heading">
              <div className="history-title"><span className="history-clock" aria-hidden="true">◷</span><h2>运行历史</h2><span className="history-count">{runs.length}</span></div>
              <span className="fixture-label"><i /> 本地样例数据</span>
            </div>
            <div className="history-content">
              <div className="run-list" role="list" aria-label="运行记录列表">
                {runs.map((run, index) => (
                  <button
                    className={`run-entry ${activeRunId === run.id ? 'is-selected' : ''}`}
                    type="button"
                    key={run.id}
                    onClick={() => setActiveRunId(run.id)}
                    role="listitem"
                    aria-label={`查看运行记录 ${run.id}`}
                  >
                    <span className={`run-entry-status ${run.status === 'failed' ? 'is-failed' : ''}`}><i /></span>
                    <span className="run-entry-main"><strong>{run.model}</strong><small>{run.id === 'fixture-001' ? '固定演示记录' : `本次演示 · #${runs.length - index}`}</small></span>
                    <span className="run-entry-time">{run.id === 'fixture-001' ? '样例' : new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(run.createdAt))}</span>
                  </button>
                ))}
              </div>
              <div className="run-detail" aria-live="polite">
                <div className="run-detail-heading">
                  <span className="run-model-tag">{activeRun.model}</span>
                  <span className={`run-detail-result ${activeRun.status === 'failed' ? 'is-failed' : ''}`}>{activeRun.status === 'failed' ? '运行失败' : activeRun.resultLabel}</span>
                  <span className="prompt-exact-label">精确组装提示词</span>
                </div>
                <pre className="run-prompt" data-testid="prompt-transcript">{activeRun.prompt}</pre>
              </div>
            </div>
          </section>
        </section>

        <InspectorPanel
          config={config}
          presetId={presetId}
          selectedElement={selectedElement}
          elementLabel={elementLabels[selectedElement]}
          onConfigChange={updateConfig}
          onPresetSelect={selectPreset}
        />
      </main>
      <footer className="app-footer">
        <span>LAYOUT × STYLE <b>—</b> 两条独立轴线</span>
        <span><i /> 指令自动拆分 · {isLiveAdapter ? '运行结果来自 niuma-1 worker' : '所有内容仅保存在本地'}</span>
      </footer>
    </div>
  )
}

export default App
