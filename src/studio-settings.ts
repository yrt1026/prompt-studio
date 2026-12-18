import {
  DEFAULT_CONFIG,
  generatePromptBlocks,
  isHexColor,
  MAX_COPY_LENGTH,
  PROMPT_COPY,
  RANGES,
  STYLE_PRESETS,
  type ManualEdits,
  type PresetId,
  type PreviewElementId,
  type StudioConfig,
} from './prompt-engine'

const STORAGE_KEY = 'prompt-studio:settings:v1'

interface StudioSettings {
  version: 1
  config: StudioConfig
  presetId: PresetId
  selectedElement: PreviewElementId
  manualEdits: ManualEdits
}

export const DEFAULT_SETTINGS: StudioSettings = {
  version: 1,
  config: DEFAULT_CONFIG,
  presetId: 'neutral',
  selectedElement: 'hero',
  manualEdits: {},
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isConfig(value: unknown): value is StudioConfig {
  if (!isRecord(value) || !Object.keys(value).every((key) => Object.hasOwn(DEFAULT_CONFIG, key))) return false
  return isHexColor(value.primaryColor)
    && typeof value.typography === 'string' && ['sans', 'editorial', 'technical'].includes(value.typography)
    && typeof value.density === 'string' && ['compact', 'comfortable', 'airy'].includes(value.density)
    && typeof value.shadow === 'string' && ['none', 'soft', 'deep'].includes(value.shadow)
    && typeof value.deviceFrame === 'string' && ['iphone', 'pixel', 'browser', 'none'].includes(value.deviceFrame)
    && typeof value.heroAlignment === 'string' && ['left', 'center', 'right'].includes(value.heroAlignment)
    && Object.entries(RANGES).every(([key, { min, max, step }]) => {
      const size = value[key]
      return typeof size === 'number' && size >= min && size <= max && (size - min) % step === 0
    })
}

function isSettings(value: unknown): value is StudioSettings {
  return isRecord(value) && value.version === 1
    && Object.keys(value).every((key) => Object.hasOwn(DEFAULT_SETTINGS, key))
    && typeof value.presetId === 'string' && Object.hasOwn(STYLE_PRESETS, value.presetId)
    && isConfig(value.config)
    && generatePromptBlocks(DEFAULT_CONFIG, 'neutral').some((block) => block.elementId === value.selectedElement)
    && isRecord(value.manualEdits)
    && Object.entries(value.manualEdits).every(([key, text]) => (
      Object.hasOwn(PROMPT_COPY, key) && typeof text === 'string' && text.length <= MAX_COPY_LENGTH
    ))
}

export function loadSettings(): StudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const value: unknown = raw && JSON.parse(raw)
    return isSettings(value) ? value : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: StudioSettings): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}
