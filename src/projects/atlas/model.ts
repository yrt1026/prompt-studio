import { isHexColor } from '../../prompt-engine'

export type AtlasTarget = 'navigation' | 'metrics' | 'sparkline' | 'trend' | 'curve' | 'grid' | 'channels' | 'ring' | 'orders' | 'row' | 'status'
export type AtlasTheme = 'obsidian' | 'precision' | 'editorial'

export interface AtlasConfig {
  theme: AtlasTheme
  accent: string
  radius: number
  density: 'compact' | 'regular' | 'airy'
  fontSize: number
  headingSize: number
  metricSize: number
  navWidth: number
  sparkWidth: number
  lineWidth: number
  curve: 'smooth' | 'linear' | 'step'
  fill: number
  grid: 'solid' | 'dashed' | 'off'
  compare: boolean
  ringWidth: number
  rowHeight: number
  striped: boolean
  status: 'dot' | 'badge'
  trendRadius: number | null
  trendAccent: string | null
}

export const DEFAULT_ATLAS: AtlasConfig = {
  theme: 'obsidian', accent: '#60e5bb', radius: 16, density: 'regular', fontSize: 14, headingSize: 28,
  metricSize: 30, navWidth: 208, sparkWidth: 2, lineWidth: 3, curve: 'smooth', fill: 24, grid: 'dashed',
  compare: true, ringWidth: 18, rowHeight: 52, striped: false, status: 'dot', trendRadius: null, trendAccent: null,
}

type Surface = Pick<AtlasConfig, 'theme' | 'accent' | 'radius' | 'density' | 'fontSize' | 'headingSize'>
export const presets: Record<AtlasTheme, { name: string; description: string; settings: Surface }> = {
  obsidian: {
    name: '曜石黑', description: '石墨色底，分层的深色面板',
    settings: { theme: 'obsidian', accent: '#60e5bb', radius: 16, density: 'regular', fontSize: 14, headingSize: 28 },
  },
  precision: {
    name: '精密白', description: '瓷白底，细线分隔信息',
    settings: { theme: 'precision', accent: '#096fce', radius: 8, density: 'compact', fontSize: 13, headingSize: 26 },
  },
  editorial: {
    name: '财报纸', description: '象牙色底，标题与数字用衬线体',
    settings: { theme: 'editorial', accent: '#a15232', radius: 2, density: 'airy', fontSize: 15, headingSize: 32 },
  },
}

export const dials = {
  radius: ['全局圆角', 0, 24, 'px'], trendRadius: ['趋势圆角', 0, 24, 'px'],
  fontSize: ['基础字号', 13, 16, 'px'], headingSize: ['标题字号', 24, 36, 'px'],
  metricSize: ['指标字号', 24, 36, 'px'], navWidth: ['展开宽度', 176, 240, 'px'],
  sparkWidth: ['微图线宽', 1, 4, 'px'], lineWidth: ['曲线线宽', 1, 5, 'px'],
  fill: ['填充峰值', 0, 50, '%'], ringWidth: ['环带宽度', 8, 30, '单位'], rowHeight: ['最小行高', 44, 68, 'px'],
} as const
export const choices = {
  density: { compact: '紧凑', regular: '标准', airy: '宽松' },
  curve: { smooth: '平滑', linear: '折线', step: '阶梯' },
  grid: { solid: '实线', dashed: '虚线', off: '隐藏' },
  status: { dot: '圆点', badge: '徽章' },
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isConfig(value: unknown): value is AtlasConfig {
  if (!isRecord(value) || Object.keys(value).some(key => !Object.hasOwn(DEFAULT_ATLAS, key))) return false
  return typeof value.theme === 'string' && Object.hasOwn(presets, value.theme)
    && isHexColor(value.accent) && (value.trendAccent === null || isHexColor(value.trendAccent))
    && typeof value.compare === 'boolean' && typeof value.striped === 'boolean'
    && Object.entries(choices).every(([key, options]) => {
      const v = value[key]
      return typeof v === 'string' && Object.hasOwn(options, v)
    })
    && Object.entries(dials).every(([key, [, min, max]]) => {
      const v = value[key]
      if (key === 'trendRadius' && v === null) return true
      return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
    })
}
