export type PresetId = 'neutral' | 'editorial' | 'technical'
export type TypographyPosture = 'sans' | 'editorial' | 'technical'
export type Density = 'compact' | 'comfortable' | 'airy'
export type ShadowLevel = 'none' | 'soft' | 'deep'
export type DeviceFrame = 'iphone' | 'pixel' | 'browser' | 'none'
export type HeroAlignment = 'left' | 'center' | 'right'
export type PromptBlockId = 'layout' | 'content' | 'description' | 'visual' | 'action' | 'details'

// Number the left margin, then the right, independently of the assembled prompt.
const mapOrder = ['content', 'description', 'action', 'hero', 'visual', 'details'] as const
export type PreviewElementId = typeof mapOrder[number]
export const MAP_ELEMENTS = mapOrder.map((elementId, index) => ({
  elementId,
  serial: String(index + 1).padStart(2, '0'),
  margin: index < 3 ? 'left' : 'right',
}))

export interface StudioConfig {
  primaryColor: string
  typography: TypographyPosture
  titleSize: number
  bodySize: number
  density: Density
  cornerRadius: number
  shadow: ShadowLevel
  deviceFrame: DeviceFrame
  heroAlignment: HeroAlignment
}

export interface StylePreset {
  id: PresetId
  name: string
  englishName: string
  description: string
  primaryColor: string
  typography: TypographyPosture
  density: Density
  cornerRadius: number
  shadow: ShadowLevel
}

export interface PromptBlock {
  id: PromptBlockId
  title: string
  kicker: string
  elementId: PreviewElementId
  effect: string
  text: string
}

export const STYLE_PRESETS: Record<PresetId, StylePreset> = {
  neutral: {
    id: 'neutral',
    name: '中性产品',
    englishName: 'Neutral Product',
    description: '克制、清晰，让产品本身成为主角。',
    primaryColor: '#54685d',
    typography: 'sans',
    density: 'comfortable',
    cornerRadius: 16,
    shadow: 'soft',
  },
  editorial: {
    id: 'editorial',
    name: '温暖编辑',
    englishName: 'Warm Editorial',
    description: '纸感底色与细腻衬线，像一本正在展开的刊物。',
    primaryColor: '#b65b3f',
    typography: 'editorial',
    density: 'airy',
    cornerRadius: 8,
    shadow: 'none',
  },
  technical: {
    id: 'technical',
    name: '暗色技术',
    englishName: 'Dark Technical',
    description: '深色画布、精密排版与高辨识度信号色。',
    primaryColor: '#d4fa56',
    typography: 'technical',
    density: 'compact',
    cornerRadius: 4,
    shadow: 'deep',
  },
}

export const DEFAULT_CONFIG: StudioConfig = {
  primaryColor: STYLE_PRESETS.neutral.primaryColor,
  typography: STYLE_PRESETS.neutral.typography,
  titleSize: 56,
  bodySize: 18,
  density: STYLE_PRESETS.neutral.density,
  cornerRadius: STYLE_PRESETS.neutral.cornerRadius,
  shadow: STYLE_PRESETS.neutral.shadow,
  deviceFrame: 'browser',
  heroAlignment: 'left',
}

export const RANGES = {
  titleSize: { min: 36, max: 72, step: 1 },
  bodySize: { min: 14, max: 22, step: 1 },
  cornerRadius: { min: 0, max: 28, step: 2 },
}

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

const alignmentLabels: Record<HeroAlignment, string> = {
  left: '左对齐',
  center: '居中对齐',
  right: '右对齐',
}

const typographyLabels: Record<TypographyPosture, string> = {
  sans: '现代无衬线',
  editorial: '人文衬线',
  technical: '技术等宽',
}

const densityLabels: Record<Density, string> = {
  compact: '紧凑',
  comfortable: '舒展',
  airy: '宽松',
}

const shadowLabels: Record<ShadowLevel, string> = {
  none: '不加阴影',
  soft: '添加柔和阴影',
  deep: '添加清晰的深阴影',
}

export function applyStylePreset(config: StudioConfig, presetId: PresetId): StudioConfig {
  const preset = STYLE_PRESETS[presetId]
  return {
    ...config,
    primaryColor: preset.primaryColor,
    typography: preset.typography,
    density: preset.density,
    cornerRadius: preset.cornerRadius,
    shadow: preset.shadow,
  }
}

export const PROMPT_COPY: Record<PromptBlockId, string> = {
  layout: '首屏并排放置文案与产品图，窄屏改为上下排列。',
  content: '标题用「让每一程，都有自己的节奏。」',
  description: '用短句描述通勤与专注时的轻巧佩戴和自在聆听。',
  visual: '展示一对无线耳机与充电盒。',
  action: '主按钮配右箭头。',
  details: '依次介绍轻巧贴合、主动聆听、随身收纳。',
}

export type ManualEdits = Partial<Record<PromptBlockId, string>>
export const MAX_COPY_LENGTH = 64

export function generatePromptBlocks(config: StudioConfig, presetId: PresetId, edits: ManualEdits = {}): PromptBlock[] {
  const preset = STYLE_PRESETS[presetId]
  const density = densityLabels[config.density]
  const blocks: PromptBlock[] = [
    {
      id: 'layout',
      title: '版式结构',
      kicker: 'LAYOUT',
      elementId: 'hero',
      effect: '首屏文案对齐与留白',
      text: `文案${alignmentLabels[config.heroAlignment]}，留白${density}。`,
    },
    {
      id: 'content',
      title: '主标题',
      kicker: 'HEADLINE',
      elementId: 'content',
      effect: '标题字形与字号',
      text: `采用${typographyLabels[config.typography]}，字号 ${config.titleSize}px。`,
    },
    {
      id: 'description',
      title: '正文',
      kicker: 'BODY',
      elementId: 'description',
      effect: '标题下方的说明文字',
      text: `正文字号 ${config.bodySize}px。`,
    },
    {
      id: 'visual',
      title: '产品视觉',
      kicker: 'VISUAL',
      elementId: 'visual',
      effect: '产品图的色调、圆角与投影',
      text: `采用「${preset.name}」风格，产品图圆角 ${config.cornerRadius}px，${shadowLabels[config.shadow]}。`,
    },
    {
      id: 'action',
      title: '行动按钮',
      kicker: 'ACTION',
      elementId: 'action',
      effect: '标题、按钮与卖点图标的配色',
      text: `标题后半句、按钮底色和卖点图标用主色 ${config.primaryColor}，按钮圆角 ${config.cornerRadius}px。`,
    },
    {
      id: 'details',
      title: '卖点区',
      kicker: 'DETAILS',
      elementId: 'details',
      effect: '卖点区的上下留白',
      text: `卖点区上下留白保持${density}。`,
    },
  ]
  // Edits only replace the prose. Never freeze the generated settings inside a saved edit.
  return blocks.map((block) => {
    const original = PROMPT_COPY[block.id]
    const copy = edits[block.id]?.trim() || original
    const separator = /[。！？.!?」]$/.test(copy) ? '' : '。'
    return {
      ...block,
      effect: copy === original ? block.effect : `${block.effect} · 仅改提示词`,
      text: `${copy}${separator}${block.text}`,
    }
  })
}

export function assemblePrompt(blocks: PromptBlock[]): string {
  const sections = blocks.map((block) => `【${block.title}】\n${block.text}`)
  return [
    '为 FORMA AUDIO 无线耳机「静听一号」设计响应式商品页。以下字号以桌面端为准，小屏按比例缩放。',
    ...sections,
  ].join('\n\n')
}
