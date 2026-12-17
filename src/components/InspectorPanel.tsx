import type { CSSProperties } from 'react'
import type { DeviceFrame, Density, HeroAlignment, PresetId, ShadowLevel, StudioConfig, TypographyPosture, PreviewElementId } from '../prompt-engine'
import { STYLE_PRESETS } from '../prompt-engine'

interface InspectorPanelProps {
  config: StudioConfig
  presetId: PresetId
  selectedElement: PreviewElementId
  elementLabel: string
  onConfigChange: <K extends keyof StudioConfig>(key: K, value: StudioConfig[K]) => void
  onPresetSelect: (presetId: PresetId) => void
}

const typeOptions: { value: TypographyPosture; label: string; sample: string }[] = [
  { value: 'sans', label: '现代', sample: 'Aa' },
  { value: 'editorial', label: '人文', sample: 'Aa' },
  { value: 'technical', label: '技术', sample: '01' },
]
const densityOptions: { value: Density; label: string }[] = [
  { value: 'compact', label: '紧凑' },
  { value: 'comfortable', label: '舒展' },
  { value: 'airy', label: '宽松' },
]
const shadowOptions: { value: ShadowLevel; label: string }[] = [
  { value: 'none', label: '无' },
  { value: 'soft', label: '柔和' },
  { value: 'deep', label: '清晰' },
]
const frameOptions: { value: DeviceFrame; label: string }[] = [
  { value: 'iphone', label: 'iPhone' },
  { value: 'pixel', label: 'Pixel' },
  { value: 'browser', label: '浏览器' },
  { value: 'none', label: '无框' },
]
const alignmentOptions: { value: HeroAlignment; label: string; glyph: string }[] = [
  { value: 'left', label: '左对齐', glyph: '⇤' },
  { value: 'center', label: '居中', glyph: '↔' },
  { value: 'right', label: '右对齐', glyph: '⇥' },
]

function InspectorPanel({ config, presetId, selectedElement, elementLabel, onConfigChange, onPresetSelect }: InspectorPanelProps) {
  const variableStyle = { '--swatch': config.primaryColor } as CSSProperties
  return (
    <aside className="inspector-panel side-panel" aria-label="元素检查器">
      <div className="panel-heading inspector-heading">
        <div>
          <div className="panel-kicker"><span>02</span> ELEMENT INSPECTOR</div>
          <h2>元素检查器</h2>
        </div>
        <span className="inspector-ellipsis" aria-hidden="true">···</span>
      </div>
      <div className="selected-element" aria-live="polite">
        <span className="element-focus-indicator"><i /></span>
        <span className="selected-element-copy"><small>当前关联元素</small><strong>{elementLabel}</strong></span>
        <code>{selectedElement}</code>
      </div>

      <section className="inspector-section preset-section">
        <div className="section-heading"><h3>风格预设</h3><span>STYLE PRESETS</span></div>
        <div className="preset-list">
          {(Object.values(STYLE_PRESETS)).map((preset) => (
            <button
              className={`preset-option ${presetId === preset.id ? 'is-selected' : ''}`}
              type="button"
              key={preset.id}
              onClick={() => onPresetSelect(preset.id)}
              aria-label={`${preset.name} ${preset.englishName}`}
              aria-pressed={presetId === preset.id}
            >
              <span className={`preset-swatch preset-swatch-${preset.id}`} style={{ '--preset-color': preset.primaryColor } as CSSProperties}>
                <i /><i /><i />
              </span>
              <span className="preset-copy"><strong>{preset.name}</strong><small>{preset.englishName}</small></span>
              <span className="preset-radio" />
            </button>
          ))}
        </div>
      </section>

      <section className="inspector-section config-section">
        <div className="section-heading"><h3>样式参数</h3><span>VISUAL TOKENS</span></div>
        <div className="control-row color-row">
          <label htmlFor="color-value">主色</label>
          <div className="color-inputs">
            <input className="color-picker" type="color" aria-label="选择主色" value={config.primaryColor} onChange={(event) => onConfigChange('primaryColor', event.target.value)} />
            <input id="color-value" className="hex-input" aria-label="主色十六进制" type="text" spellCheck={false} value={config.primaryColor} onChange={(event) => onConfigChange('primaryColor', event.target.value)} />
            <span className="color-chip" style={variableStyle} />
          </div>
        </div>
        <div className="control-row stacked-control">
          <span className="control-label">字体姿态</span>
          <div className="segmented-control typography-control" role="group" aria-label="字体姿态">
            {typeOptions.map((option) => <button key={option.value} type="button" className={config.typography === option.value ? 'is-selected' : ''} aria-pressed={config.typography === option.value} onClick={() => onConfigChange('typography', option.value)}><span className={`type-sample type-${option.value}`}>{option.sample}</span><span>{option.label}</span></button>)}
          </div>
        </div>
        <div className="control-row stacked-control density-control-row">
          <span className="control-label">信息密度</span>
          <div className="segmented-control" role="group" aria-label="信息密度">
            {densityOptions.map((option) => <button key={option.value} type="button" className={config.density === option.value ? 'is-selected' : ''} aria-pressed={config.density === option.value} onClick={() => onConfigChange('density', option.value)}>{option.label}</button>)}
          </div>
        </div>
        <div className="control-row radius-control-row">
          <div className="radius-label"><label htmlFor="radius-range">圆角半径</label><output htmlFor="radius-range">{config.cornerRadius}<span>px</span></output></div>
          <input id="radius-range" type="range" min="0" max="28" step="2" value={config.cornerRadius} onChange={(event) => onConfigChange('cornerRadius', Number(event.target.value))} />
          <div className="range-minmax"><span>直角</span><span>圆润</span></div>
        </div>
        <div className="control-row stacked-control shadow-control-row">
          <span className="control-label">阴影</span>
          <div className="segmented-control" role="group" aria-label="阴影">
            {shadowOptions.map((option) => <button key={option.value} type="button" className={config.shadow === option.value ? 'is-selected' : ''} aria-pressed={config.shadow === option.value} onClick={() => onConfigChange('shadow', option.value)}>{option.label}</button>)}
          </div>
        </div>
      </section>

      <section className="inspector-section layout-section">
        <div className="section-heading"><h3>预览与版式</h3><span>LAYOUT</span></div>
        <div className="control-row stacked-control frame-control-row">
          <span className="control-label">设备外框</span>
          <div className="frame-options" role="group" aria-label="设备外框">
            {frameOptions.map((option) => <button key={option.value} type="button" className={config.deviceFrame === option.value ? 'is-selected' : ''} aria-pressed={config.deviceFrame === option.value} onClick={() => onConfigChange('deviceFrame', option.value)}>{option.label}</button>)}
          </div>
        </div>
        <div className="control-row stacked-control alignment-control-row">
          <span className="control-label">主视觉对齐</span>
          <div className="segmented-control alignment-control" role="group" aria-label="主视觉对齐">
            {alignmentOptions.map((option) => <button key={option.value} type="button" className={config.heroAlignment === option.value ? 'is-selected' : ''} aria-pressed={config.heroAlignment === option.value} aria-label={option.label} onClick={() => onConfigChange('heroAlignment', option.value)}><span aria-hidden="true">{option.glyph}</span><small>{option.label}</small></button>)}
          </div>
        </div>
      </section>
      <div className="inspector-foot"><span className="settings-glyph">◌</span><span>样式与版式参数独立生效</span></div>
    </aside>
  )
}

export default InspectorPanel
