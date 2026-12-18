export type PresetId = 'neutral' | 'editorial' | 'technical'
export type TypographyPosture = 'sans' | 'editorial' | 'technical'
export type Density = 'compact' | 'comfortable' | 'airy'
export type ShadowLevel = 'none' | 'soft' | 'deep'
export type DeviceFrame = 'iphone' | 'pixel' | 'browser' | 'none'
export type HeroAlignment = 'left' | 'center' | 'right'
export type PreviewElementId = 'hero' | 'visual' | 'content' | 'details'
export type PromptBlockId = 'layout' | 'visual' | 'content' | 'details'

export interface StudioConfig {
  primaryColor: string
  typography: TypographyPosture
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
  density: STYLE_PRESETS.neutral.density,
  cornerRadius: STYLE_PRESETS.neutral.cornerRadius,
  shadow: STYLE_PRESETS.neutral.shadow,
  deviceFrame: 'browser',
  heroAlignment: 'left',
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
  none: '不使用阴影',
  soft: '柔和阴影',
  deep: '清晰深阴影',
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

export function generatePromptBlocks(config: StudioConfig, presetId: PresetId): PromptBlock[] {
  const preset = STYLE_PRESETS[presetId]
  return [
    {
      id: 'layout',
      title: '版式结构',
      kicker: 'LAYOUT',
      elementId: 'hero',
      text: `保持共享的商品展示版式：顶部品牌栏、左侧文案与行动按钮、右侧产品视觉；主视觉${alignmentLabels[config.heroAlignment]}。`,
    },
    {
      id: 'visual',
      title: '视觉风格',
      kicker: 'STYLE',
      elementId: 'visual',
      text: `应用「${preset.name} / ${preset.englishName}」预设，主色 ${config.primaryColor}，字体姿态为${typographyLabels[config.typography]}，留白节奏为${densityLabels[config.density]}。`,
    },
    {
      id: 'content',
      title: '产品内容',
      kicker: 'CONTENT',
      elementId: 'content',
      text: '展示轻量无线耳机「静听一号」，标题为「让每一程，都有自己的节奏。」；副文案：为日常通勤与专注时刻设计。',
    },
    {
      id: 'details',
      title: '组件细节',
      kicker: 'DETAILS',
      elementId: 'details',
      text: `信息密度${densityLabels[config.density]}；组件圆角 ${config.cornerRadius}px；采用${shadowLabels[config.shadow]}；主按钮使用主色填充。`,
    },
  ]
}

export function assemblePrompt(blocks: PromptBlock[]): string {
  const sections = blocks.map((block) => `【${block.title}】\n${block.text}`)
  return [
    '你是 niuma-1，请生成一个可直接预览的单页商品展示页面。',
    '页面版式与视觉风格相互独立；遵循下列已拆分并可人工修正的指令。',
    ...sections,
  ].join('\n\n')
}
