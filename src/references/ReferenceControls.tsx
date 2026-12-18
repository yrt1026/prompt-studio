import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { choices, dials, presets, type AtlasConfig } from '../projects/atlas/model'
import { applyStylePreset, isHexColor, RANGES, STYLE_PRESETS, type StudioConfig } from '../prompt-engine'
import { defaultSample, refHash, type Entry, type RefKey, type Sample } from './catalog'
import './library-settings.css'

interface ControlsProps {
  entry: Entry
  sample: Sample
  change: (sample: Sample) => void
}

function Accent({ value, change }: { value: string; change: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const invalid = draft !== null && !isHexColor(draft)
  return (
    <div className="rl-setting rl-color">
      <span>主色</span>
      <div>
        <input aria-label="选择主色" type="color" value={value} onChange={event => change(event.target.value)} />
        <input aria-label="主色十六进制" type="text" spellCheck={false} value={draft ?? value}
          aria-invalid={invalid} aria-describedby={invalid ? 'rl-format' : undefined}
          onBlur={() => setDraft(null)} onChange={event => {
            const hex = event.target.value
            setDraft(hex)
            if (isHexColor(hex)) change(hex)
          }} />
      </div>
      {invalid && <small id="rl-format">请输入 # 和六位色值，例 #096fce</small>}
    </div>
  )
}

interface RangeProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit: string
  change: (value: number) => void
}

function Range({ label, value, min, max, step = 1, unit, change }: RangeProps) {
  return (
    <label className="rl-setting rl-range">
      <span>{label}</span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value}
        aria-valuetext={`${value}${unit}`} onChange={event => change(event.target.valueAsNumber)} />
      <span aria-hidden="true">{value}{unit}</span>
    </label>
  )
}

function Options<T extends string>({ label, options, value, change }: {
  label: string; options: Record<T, string>; value: T; change: (id: T) => void
}) {
  return (
    <div className="rl-setting" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="rl-segments">
        {(Object.keys(options) as T[]).map(id => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => change(id)}>{options[id]}</button>
        ))}
      </div>
    </div>
  )
}

function AtlasControls({ piece, config: c, change }: { piece: RefKey; config: AtlasConfig; change: ControlsProps['change'] }) {
  const update = (values: Partial<AtlasConfig>) => change({ project: 'atlas', config: { ...c, ...values } })
  const chart = piece === 'trend' || piece === 'linkage'
  const trace = chart || piece === 'palette'
  const ledger = piece === 'orders' || piece === 'linkage'
  function dial(key: keyof typeof dials) {
    const [label, min, max, unit] = dials[key]
    return <Range label={label} value={c[key] ?? c.radius} min={min} max={max} unit={unit} change={value => update({ [key]: value })} />
  }
  return (
    <>
      <div role="group" aria-label="风格" className="rl-variants">
        {[presets.precision, presets.obsidian, presets.editorial].map(({ settings, name }) => (
          <button key={settings.theme} type="button" aria-pressed={c.theme === settings.theme}
            onClick={() => { if (settings.theme !== c.theme) update({ ...settings, trendAccent: null, trendRadius: null }) }}>
            <span data-ink={settings.theme} style={{ color: settings.accent }} />{name}
          </button>
        ))}
      </div>
      <Accent value={trace ? c.trendAccent ?? c.accent : c.accent} change={accent => update(trace ? { trendAccent: accent } : { accent })} />
      {chart && <Options label="曲线" value={c.curve} options={choices.curve} change={curve => update({ curve })} />}
      {chart && dial('lineWidth')}
      {trace && dial('fill')}
      {chart && <Options label="网格" value={c.grid} options={choices.grid} change={grid => update({ grid })} />}
      {chart && dial('trendRadius')}
      {chart && <label className="rl-setting rl-check">
        <input type="checkbox" checked={c.compare} onChange={event => update({ compare: event.target.checked })} />默认对比上期
      </label>}
      {piece === 'channels' && dial('ringWidth')}
      {piece === 'metrics' && <>{dial('metricSize')}{dial('sparkWidth')}</>}
      {piece === 'navigation' && dial('navWidth')}
      {ledger && dial('rowHeight')}
      {ledger && <label className="rl-setting rl-check">
        <input type="checkbox" checked={c.striped} onChange={event => update({ striped: event.target.checked })} />隔行底色
      </label>}
      {(ledger || piece === 'drawer') && <Options label="状态" value={c.status} options={choices.status} change={status => update({ status })} />}
      {['metrics', 'orders', 'channels'].includes(piece) && dial('radius')}
      {!trace && dial('fontSize')}
      {!trace && piece !== 'drawer' && <Options label="密度" value={c.density} options={choices.density} change={density => update({ density })} />}
    </>
  )
}

function FormaControls({ entry, sample, change }: ControlsProps) {
  if (sample.project !== 'forma') return null
  const { config, presetId } = sample
  const update = (values: Partial<StudioConfig>) => change({ ...sample, config: { ...config, ...values } })
  const { key } = entry
  const text = key === 'hero' || key === 'content'
  const image = key === 'hero' || key === 'visual'
  function dial(id: keyof typeof RANGES, label: string) {
    return <Range label={label} value={config[id]} {...RANGES[id]} unit="px" change={value => update({ [id]: value })} />
  }
  return (
    <>
      <div role="group" aria-label="风格" className="rl-variants">
        {Object.values(STYLE_PRESETS).map(({ name, id, primaryColor }) => (
          <button key={id} type="button" aria-pressed={id === presetId}
            onClick={() => { if (id !== presetId) change({ project: 'forma', presetId: id, config: applyStylePreset(config, id) }) }}>
            <span data-ink={`forma-${id}`} style={{ color: primaryColor }} />{name}
          </button>
        ))}
      </div>
      {key !== 'visual' && <Accent value={config.primaryColor} change={primaryColor => update({ primaryColor })} />}
      {(text || key === 'details') && <Options label="标题字形" value={config.typography}
        options={{ sans: '无衬线', editorial: '衬线', technical: '等宽' }} change={typography => update({ typography })} />}
      {text && <>
        {dial('titleSize', '标题字号')}
        {dial('bodySize', '正文字号')}
        <Options label="对齐" value={config.heroAlignment} options={{ left: '左对齐', center: '居中', right: '右对齐' }}
          change={heroAlignment => update({ heroAlignment })} />
      </>}
      {(image || key === 'action') && dial('cornerRadius', '圆角')}
      {image && <Options label="投影" value={config.shadow} options={{ none: '无', soft: '柔和', deep: '深影' }}
        change={shadow => update({ shadow })} />}
      {(text || key === 'details') && <Options label="留白" value={config.density} options={{ compact: '紧凑', comfortable: '舒展', airy: '宽松' }}
        change={density => update({ density })} />}
    </>
  )
}

export default function ReferenceControls({ entry, sample, change }: ControlsProps) {
  return (
    <section className="rl-controls" aria-label="调整样例">
      <div className="rl-control-heading">
        <h2>调整样例</h2>
        <button type="button" disabled={refHash(entry, sample) === refHash(entry)} onClick={() => change(defaultSample(entry))}>
          <RotateCcw size={14} aria-hidden="true" />恢复默认
        </button>
      </div>
      {sample.project === 'atlas'
        ? <AtlasControls piece={entry.key} config={sample.config} change={change} />
        : <FormaControls entry={entry} sample={sample} change={change} />}
      <p>只调整这条参考，不会更改原项目。</p>
    </section>
  )
}
