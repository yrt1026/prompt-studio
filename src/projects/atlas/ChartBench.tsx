import { ChartSpline, Check, Grid2x2, Palette } from 'lucide-react'
import type { KeyboardEvent, SyntheticEvent } from 'react'
import { atlasStyle } from './Dashboard'
import { Trend } from './DashboardCharts'
import { getReport } from './data'
import { choices, presets, type AtlasConfig, type AtlasTarget, type AtlasTheme } from './model'
import { parts } from './prompts'
import type { Focus } from './Sample'
import { Sheet } from './PromptSheet'

// Same month and channel as the dashboard. Preview design settings directly,
// without the viewer-only comparison override or day filter.
const report = getReport(30, 'all')

function Chart({ config, focus }: { config: AtlasConfig; focus?: Focus }) {
  const mark = (id: AtlasTarget, label: string) => {
    if (!focus) return
    const active = focus.selected === id
    function inspect(event: SyntheticEvent) {
      event.preventDefault()
      event.stopPropagation()
      focus?.onSelect(id)
    }
    return {
      'data-atlas-target': id, role: 'button' as const, tabIndex: 0, 'aria-label': label,
      'data-atlas-active': active || undefined, 'aria-pressed': active, onClick: inspect,
      onKeyDown(event: KeyboardEvent) { if (event.key === 'Enter' || event.key === ' ') inspect(event) },
    }
  }
  return (
    <div className="atlas-dashboard atw-chart" style={atlasStyle(config)} data-theme={config.theme} data-density={config.density}>
      <Trend config={config} report={report} mark={mark} interactive={false} metric="revenue" day={null} onDay={() => {}} />
    </div>
  )
}

export function Magnifier({ config, ...focus }: Focus & { config: AtlasConfig }) {
  const readings = [
    ['trend', Palette, `${config.trendAccent ?? config.accent} · ${config.trendRadius ?? config.radius} px`],
    ['curve', ChartSpline, `${choices.curve[config.curve]} · ${config.lineWidth} px · ${config.fill}%`],
    ['grid', Grid2x2, `${choices.grid[config.grid]} · ${config.compare ? '上期对比' : '仅本期'}`],
  ] as const
  return (
    <section className="atw-magnifier" aria-label="趋势图精调">
      <Chart config={config} focus={focus} />
      <div className="atw-readings">
        {readings.map(([id, Icon, value]) => (
          <button key={id} type="button" aria-pressed={focus.selected === id} onClick={() => focus.onSelect(id)}>
            <span><Icon size={15} />{parts[id].title}</span><small>{value}</small>
          </button>
        ))}
      </div>
    </section>
  )
}

interface PresetProofsProps {
  config: AtlasConfig
  adopt: (theme: AtlasTheme) => void
  close: () => void
}

export function PresetProofs({ config, adopt, close }: PresetProofsProps) {
  return (
    <Sheet title="预设对比" close={close}>
      <p>用同一组销售数据对照三种风格。采用后更新全局样式，保留局部参数和修正过的提示词。</p>
      <div className="atw-proofs">
        {Object.values(presets).map(({ name, settings, description }) => {
          const { theme, accent, radius, density } = settings
          const exact = Object.entries(settings).every(([key, value]) => config[key as keyof AtlasConfig] === value)
          return (
            <section key={theme} aria-label={name}>
              <h3>{name}{theme === config.theme && <small><Check size={14} />{exact ? '当前' : '当前 · 已微调'}</small>}</h3>
              <p>{description}</p>
              <Chart config={{ ...config, ...settings }} />
              <div className="atw-spec"><i style={{ background: accent }} />{accent}<span>圆角 {radius} px</span>{choices.density[density]}</div>
              <button type="button" className="atw-primary" disabled={exact} onClick={() => adopt(theme)}>采用{name}</button>
            </section>
          )
        })}
      </div>
    </Sheet>
  )
}
