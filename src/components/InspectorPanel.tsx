import { useState, type CSSProperties, type Ref } from 'react'
import {
  isHexColor,
  MAP_ELEMENTS,
  MAX_COPY_LENGTH,
  PROMPT_COPY,
  RANGES,
  STYLE_PRESETS,
  type ManualEdits,
  type PresetId,
  type PreviewElementId,
  type PromptBlock,
  type StudioConfig,
} from '../prompt-engine'

interface InspectorPanelProps {
  ref?: Ref<HTMLElement>
  config: StudioConfig
  presetId: PresetId
  blocks: PromptBlock[]
  manualEdits: ManualEdits
  saved: boolean
  onReset: () => void
  onEdit: (id: PromptBlock['id'], value?: string) => void
  selectedElement: PreviewElementId
  onSelect: (element: PreviewElementId) => void
  onConfigChange: <K extends keyof StudioConfig>(key: K, value: StudioConfig[K], target?: PreviewElementId) => void
  onPresetSelect: (presetId: PresetId) => void
}

interface ChoicesProps<T extends string> {
  label: string
  options: [T, string][]
  value: T
  onChange: (value: T) => void
}

function Choices<T extends string>({ label, value, options, onChange }: ChoicesProps<T>) {
  return (
    <div className="ps-control" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="ps-options">
        {options.map(([id, name]) => (
          <button type="button" key={id} aria-pressed={id === value} onClick={() => onChange(id)}>{name}</button>
        ))}
      </div>
    </div>
  )
}

function ColorControl({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <div className="ps-control ps-color">
      <label htmlFor="ps-hex">主色</label>
      <input type="color" aria-label="选择主色" value={value} onChange={(event) => onChange(event.target.value)} />
      <input
        id="ps-hex" type="text" aria-label="主色十六进制" spellCheck={false}
        value={draft ?? value} aria-invalid={draft !== null} aria-describedby={draft !== null ? 'ps-color-error' : undefined}
        onChange={(event) => {
          const next = event.target.value
          if (isHexColor(next)) {
            onChange(next)
            setDraft(null)
          } else {
            setDraft(next)
          }
        }}
        onBlur={() => setDraft(null)}
      />
      {draft !== null && <small id="ps-color-error">请输入 # 和六位十六进制色值</small>}
    </div>
  )
}

interface WordingProps {
  block: PromptBlock
  edit?: string
  onEdit: InspectorPanelProps['onEdit']
}

function Wording({ block, edit, onEdit }: WordingProps) {
  const [open, setOpen] = useState(false)
  const original = PROMPT_COPY[block.id]
  return (
    <section className="ps-inspect-section ps-current">
      <p aria-live="polite">{block.text}</p>
      <div className="ps-wording-actions">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? '完成修正' : '修正提示词'}
        </button>
        {edit !== undefined && <button type="button" onClick={() => onEdit(block.id)}>还原自动文案</button>}
      </div>
      {open && (
        <textarea
          aria-label={`修正${block.title}提示词`} aria-describedby="ps-copy-note" rows={2}
          maxLength={MAX_COPY_LENGTH} value={edit ?? original}
          onChange={(event) => onEdit(block.id, event.target.value === original ? undefined : event.target.value)}
          onBlur={() => { if (!edit?.trim()) onEdit(block.id) }}
        />
      )}
      {(open || edit !== undefined) && <small id="ps-copy-note">仅修改提示词，不改变商品页。参数随设置更新。</small>}
    </section>
  )
}

export default function InspectorPanel({
  ref, config, presetId, blocks, manualEdits, saved, onReset, onEdit, selectedElement, onSelect,
  onConfigChange: change, onPresetSelect,
}: InspectorPanelProps) {
  const [confirmReset, setConfirmReset] = useState(false)
  const selected = blocks.find((block) => block.elementId === selectedElement)!

  function slider(key: keyof typeof RANGES, label: string, element: PreviewElementId) {
    return (
      <div className="ps-control ps-range">
        <label htmlFor={key}>{label}</label>
        <input id={key} type="range" {...RANGES[key]} value={config[key]} aria-valuetext={`${config[key]} px`}
          onChange={(event) => change(key, event.target.valueAsNumber, element)} />
        <output htmlFor={key}>{config[key]} px</output>
      </div>
    )
  }

  return (
    <aside ref={ref} className="ps-inspector" aria-label="元素检查器">
      <div className="ps-target">
        <label htmlFor="ps-target">当前元素</label>
        <select id="ps-target" value={selectedElement} onChange={(event) => onSelect(event.target.value as PreviewElementId)}>
          {MAP_ELEMENTS.map(({ elementId, serial }) => {
            const block = blocks.find((item) => item.elementId === elementId)
            return block && <option key={elementId} value={elementId}>{serial}　{block.title}</option>
          })}
        </select>
      </div>
      <Wording key={selected.id} block={selected} edit={manualEdits[selected.id]} onEdit={onEdit} />
      {!saved && <p className="ps-warning" role="status">无法保存到此浏览器，刷新后更改可能丢失。</p>}
      <section className="ps-inspect-section">
        <h2>风格预设</h2>
        <div className="ps-presets">
          {Object.values(STYLE_PRESETS).map((preset) => (
            <button type="button" key={preset.id} aria-pressed={presetId === preset.id} title={preset.description}
              onClick={() => onPresetSelect(preset.id)}>
              <span className={`ps-palette ps-palette-${preset.id}`} aria-hidden="true"
                style={{ '--ps-swatch': preset.primaryColor } as CSSProperties} />
              {preset.name}
            </button>
          ))}
        </div>
      </section>
      <section className="ps-inspect-section">
        <h2>文字排版 <small>桌面字号，小屏自动缩放</small></h2>
        {slider('titleSize', '标题字号', 'content')}
        {slider('bodySize', '正文字号', 'description')}
        <Choices label="字体姿态" value={config.typography} options={[
          ['sans', '现代'], ['editorial', '人文'], ['technical', '技术'],
        ]} onChange={(value) => change('typography', value, 'content')} />
      </section>
      <section className="ps-inspect-section">
        <h2>颜色与质感</h2>
        <ColorControl value={config.primaryColor} onChange={(value) => change('primaryColor', value, 'action')} />
        {slider('cornerRadius', '圆角半径', 'action')}
        <Choices label="阴影" value={config.shadow} options={[
          ['none', '无'], ['soft', '柔和'], ['deep', '清晰'],
        ]} onChange={(value) => change('shadow', value, 'visual')} />
      </section>
      <section className="ps-inspect-section">
        <h2>版式</h2>
        <Choices label="文案对齐" value={config.heroAlignment} options={[
          ['left', '左对齐'], ['center', '居中'], ['right', '右对齐'],
        ]} onChange={(value) => change('heroAlignment', value, 'hero')} />
        <Choices label="信息密度" value={config.density} options={[
          ['compact', '紧凑'], ['comfortable', '舒展'], ['airy', '宽松'],
        ]} onChange={(value) => change('density', value, selectedElement === 'details' ? 'details' : 'hero')} />
      </section>
      <section className="ps-inspect-section">
        <h2>预览设备 <small>仅影响工作台</small></h2>
        <Choices label="设备外框" value={config.deviceFrame} options={[
          ['iphone', 'iPhone'], ['pixel', 'Pixel'], ['browser', '浏览器'], ['none', '无框'],
        ]} onChange={(value) => change('deviceFrame', value)} />
      </section>
      <div className="ps-reset">
        {confirmReset ? (
          <>
            <span>清除所有参数调整和提示词修正？</span>
            <button type="button" onClick={() => setConfirmReset(false)}>取消</button>
            <button type="button" onClick={() => { onReset(); setConfirmReset(false) }}>确认重置</button>
          </>
        ) : (
          <>
            <span>{saved ? '已保存到此浏览器' : '仅在本次浏览中生效'}</span>
            <button type="button" onClick={() => setConfirmReset(true)}>恢复默认</button>
          </>
        )}
      </div>
    </aside>
  )
}
