import { DEFAULT_ATLAS, isConfig as isAtlas, presets, type AtlasConfig, type AtlasTarget } from '../projects/atlas/model'
import { applyStylePreset, DEFAULT_CONFIG, STYLE_PRESETS, type PresetId, type PreviewElementId, type StudioConfig } from '../prompt-engine'
import { isConfig as isForma } from '../studio-settings'
import { atlasBrief } from './atlas-brief'
import { formaBrief } from './forma-brief'

export type RefKey = 'trend' | 'channels' | 'metrics' | 'orders' | 'navigation' | 'drawer' | 'palette' | 'linkage'
  | 'hero' | 'visual' | 'content' | 'action' | 'details'
export type Sample = { project: 'atlas'; config: AtlasConfig }
  | { project: 'forma'; config: StudioConfig; presetId: PresetId; finish?: PresetId }
export interface Entry {
  id: string
  key: RefKey
  project: Sample['project']
  title: string
  category: string
  summary: string
  tags: readonly string[]
}

const catalog: Entry[] = [
  {
    project: 'atlas', key: 'trend', id: 'PS-ATLAS-CHART-001', category: '图表', title: '双期趋势图',
    summary: '想知道峰值提前了几天？把两期曲线放在同一把标尺上，沿线移动就能逐日核对。',
    tags: ['折线图', '面积图', '曲线', '网格', '对比', '精密白'],
  },
  {
    project: 'atlas', key: 'channels', id: 'PS-ATLAS-CHART-002', category: '图表', title: '占比环图',
    summary: '看总量由哪几部分组成。指向色段，圆心显示占比；点选图例，保留全环作参照。',
    tags: ['渠道', '环形图', '构成', '图例', '筛选'],
  },
  {
    project: 'atlas', key: 'metrics', id: 'PS-ATLAS-METRIC-001', category: '数据展示', title: '指标卡与微型折线',
    summary: '把当前值、涨跌和一段走势放在一起。点选一张卡，就能查看这项指标的变化。',
    tags: ['指标', '微图', '环比', '迷你趋势图', 'KPI'],
  },
  {
    project: 'atlas', key: 'orders', id: 'PS-ATLAS-TABLE-001', category: '数据展示', title: '可筛选的明细表',
    summary: '按状态缩小范围，再按日期或数值排序。小屏把一条记录分行排，不必来回横滑。',
    tags: ['表格', '订单', '排序', '分页', '状态', '斑马纹'],
  },
  {
    project: 'atlas', key: 'navigation', id: 'PS-ATLAS-NAV-001', category: '交互', title: '分组侧边导航',
    summary: '把“我在哪”和“只看哪些”分开。上方入口切换位置，下方色点筛选类别。',
    tags: ['侧栏', '菜单', '导航', '筛选', '折叠'],
  },
  {
    project: 'atlas', key: 'drawer', id: 'PS-ATLAS-DRAWER-001', category: '交互', title: '详情抽屉',
    summary: '不离开列表就能核对单条记录。详情从右侧展开，关掉后回到刚才那一行。',
    tags: ['侧滑', '详情', '面板', '订单', '弹窗'],
  },
  {
    project: 'atlas', key: 'palette', id: 'PS-ATLAS-COLOR-001', category: '配色', title: '图表配色',
    summary: '在同一张图上试三套底色，分清哪条是主线、哪条是参照，再单独带走配色。',
    tags: ['色板', '主题', '精密白', '曜石黑', '财报纸', '深色'],
  },
  {
    project: 'atlas', key: 'linkage', id: 'PS-ATLAS-LINK-001', category: '交互', title: '图表与明细联动',
    summary: '从峰谷追到原始记录。点选一天，只更新下方明细，整段走势留在原处。',
    tags: ['趋势图', '表格', '日期', '联动', '筛选', '下钻'],
  },
  {
    project: 'forma', key: 'hero', id: 'PS-FORMA-HERO-001', category: '版式', title: '图文双栏首屏',
    summary: '让标题和主图并排，按钮紧跟说明。窄屏先读文字、看到下一步，再看完整图片。',
    tags: ['首屏', '响应式', '主视觉', '布局', 'Hero'],
  },
  {
    project: 'forma', key: 'visual', id: 'PS-FORMA-VISUAL-001', category: '视觉', title: '材质与光影',
    summary: '用同一方向的高光和落影托起主体。切换色样时，比较亮部、暗部与底色如何一起变化。',
    tags: ['产品图', '主图', '色样', '质感', '阴影'],
  },
  {
    project: 'forma', key: 'content', id: 'PS-FORMA-TYPE-001', category: '版式', title: '两段式标题与正文',
    summary: '标题前半句引出话题，后半句用主色点题。下方限宽的短段落补足细节。',
    tags: ['文案', '排版', '字体', '正文', '标题', '字距'],
  },
  {
    project: 'forma', key: 'action', id: 'PS-FORMA-ACTION-001', category: '交互', title: '带箭头的主按钮',
    summary: '把下一步写在按钮上。点开后就地浏览分组内容，关闭后焦点回到入口。',
    tags: ['行动按钮', 'CTA', '箭头', '弹窗', '焦点'],
  },
  {
    project: 'forma', key: 'details', id: 'PS-FORMA-DETAIL-001', category: '版式', title: '三栏要点条',
    summary: '三个并列卖点各配一枚线描图标，宽屏补一句说明，小屏只留图标和关键词。',
    tags: ['卖点', '特性', '图标', '分隔线', '三栏'],
  },
]
export const entries: readonly Entry[] = Object.freeze(catalog.map(entry => {
  Object.freeze(entry.tags)
  return Object.freeze(entry)
}))

function knownEntry(candidate: Entry) {
  return entries.find(item => item.id === candidate?.id && item.key === candidate.key && item.project === candidate.project)
}

function isPreset(value: unknown): value is PresetId {
  return typeof value === 'string' && Object.hasOwn(STYLE_PRESETS, value)
}

function validSample(entry: Entry, sample: Sample) {
  if (sample?.project !== entry.project) return false
  if ('finish' in sample && sample.finish !== undefined) {
    if ((entry.key !== 'hero' && entry.key !== 'visual') || !isPreset(sample.finish)) return false
  }
  return sample.project === 'atlas' ? isAtlas(sample.config) : isPreset(sample.presetId) && isForma(sample.config)
}

export function defaultSample(candidate: Entry): Sample {
  const entry = knownEntry(candidate)
  if (!entry) throw new TypeError('未知的参考条目')
  if (entry.project === 'atlas') {
    const theme = entry.key === 'metrics' || entry.key === 'navigation' ? 'obsidian'
      : entry.key === 'drawer' ? 'editorial' : 'precision'
    return { project: 'atlas', config: { ...DEFAULT_ATLAS, ...presets[theme].settings } }
  }
  const presetId = entry.key === 'content' ? 'editorial' : entry.key === 'action' ? 'technical' : 'neutral'
  return { project: 'forma', presetId, config: applyStylePreset(DEFAULT_CONFIG, presetId) }
}

// v1 uses ordered tuples. Only these values cross the boundary, never property names,
// device frames, edits or runtime selections. Do not reorder when the editors change.
const atlasFields = [
  'theme', 'accent', 'radius', 'density', 'fontSize', 'headingSize', 'metricSize', 'navWidth', 'sparkWidth',
  'lineWidth', 'curve', 'fill', 'grid', 'compare', 'ringWidth', 'rowHeight', 'striped', 'status', 'trendRadius', 'trendAccent',
] as const satisfies readonly (keyof AtlasConfig)[]
const formaFields = [
  'primaryColor', 'typography', 'titleSize', 'bodySize', 'density', 'cornerRadius', 'shadow', 'heroAlignment',
] as const satisfies readonly (keyof StudioConfig)[]

function finishOverride(sample: Sample) {
  return sample.project === 'forma' && sample.finish !== sample.presetId ? sample.finish : undefined
}

function encode(sample: Sample) {
  const values = sample.project === 'atlas' ? atlasFields.map(key => sample.config[key])
    : [sample.presetId, ...formaFields.map(key => sample.config[key])]
  // Preserve the original v1 tuple unless the artwork differs from the page preset.
  const finish = finishOverride(sample)
  if (finish) values.push(finish)
  return encodeURIComponent(JSON.stringify(values))
}

function decode(project: Sample['project'], data: string): Sample | null {
  let values: unknown
  try {
    values = JSON.parse(decodeURIComponent(data))
  } catch {
    return null
  }
  if (!Array.isArray(values)) return null
  if (project === 'atlas') {
    const config = Object.fromEntries(atlasFields.map((key, i) => [key, values[i]]))
    return isAtlas(config) ? { project, config } : null
  }
  const [presetId, ...rest] = values
  const finish = rest[formaFields.length]
  if (!isPreset(presetId) || (finish !== undefined && !isPreset(finish))) return null
  const config = {
    ...Object.fromEntries(formaFields.map((key, i) => [key, rest[i]])),
    deviceFrame: DEFAULT_CONFIG.deviceFrame,
  }
  return isForma(config) ? { project, presetId, config, ...(finish && { finish }) } : null
}

const version = 'v1'
const pathFor = (entry: Entry) => `#ref/${entry.id}/${version}`

export function refHash(candidate: Entry, sample?: Sample): string {
  const entry = knownEntry(candidate)
  if (!entry) return '#references'
  const path = pathFor(entry)
  if (sample === undefined) return path
  if (!validSample(entry, sample)) return '#references'
  const data = encode(sample)
  return data === encode(defaultSample(entry)) ? path : `${path}?d=${data}`
}

export function parseRef(hash: string): { entry: Entry; sample: Sample } | null {
  if (typeof hash !== 'string' || hash.length > 512) return null
  const [path, data] = hash.split('?d=')
  const entry = entries.find(item => pathFor(item) === path)
  if (!entry) return null
  if (data === undefined) return { entry, sample: defaultSample(entry) }
  const sample = decode(entry.project, data)
  // One canonical spelling rules out extra fields, alternate encodings and duplicate parameters.
  return sample && refHash(entry, sample) === hash ? { entry, sample } : null
}

export function atlasRef(target: AtlasTarget, config: AtlasConfig): string {
  const key = { navigation: 'navigation', metrics: 'metrics', sparkline: 'metrics', trend: 'trend',
    curve: 'trend', grid: 'trend', channels: 'channels', ring: 'channels', orders: 'orders', row: 'orders', status: 'orders' }[target]
  const entry = entries.find(item => item.key === key)
  return entry ? refHash(entry, { project: 'atlas', config }) : '#references'
}

export function formaRef(target: PreviewElementId, presetId: PresetId, config: StudioConfig): string {
  const key = target === 'description' ? 'content' : target
  const entry = entries.find(item => item.key === key)
  return entry ? refHash(entry, { project: 'forma', presetId, config }) : '#references'
}

export interface Brief {
  instruction: string
  feedback: string
  colors: Record<string, string>
  specs: Record<string, string>
}

function pairs(fields: Record<string, string>) {
  return Object.entries(fields).map(([label, value]) => `${label} ${value}`).join('；') + '。'
}

export function describe(candidate: Entry, sample: Sample) {
  const entry = knownEntry(candidate)
  if (!entry || !validSample(entry, sample)) throw new TypeError('参考条目与设计参数不匹配')
  const { instruction, feedback, colors, specs } = sample.project === 'atlas'
    ? atlasBrief(entry.key, sample.config) : formaBrief(entry.key, sample.presetId, sample.config, sample.finish)
  const presetId = sample.project === 'atlas' ? sample.config.theme : sample.presetId
  const name = sample.project === 'atlas' ? presets[sample.config.theme].name : STYLE_PRESETS[sample.presetId].name
  const config = sample.project === 'atlas' ? Object.fromEntries(atlasFields.map(field => [field, sample.config[field]]))
    : Object.fromEntries(formaFields.map(field => [field, sample.config[field]]))
  const palettePrompt = `只改配色：${pairs(colors)}`
  const prompt = [
    instruction, feedback,
    `「${name}」参数：${pairs(specs)}`,
    `配色：${pairs(colors)}`,
    '用我提供的内容，不要照搬示例中的品牌、文案或业务数据。其他区域保持不变。',
  ].join('\n')
  const markdown = [
    `# ${entry.title}`, `${entry.project.toUpperCase()} · ${entry.id} · ${version} · ${name}`,
    '## 完整提示词', prompt, '## 如果只需要颜色，改用下面这段', palettePrompt,
  ].join('\n\n')
  const json = JSON.stringify({
    id: entry.id, version, project: entry.project, section: entry.key, title: entry.title,
    presetId, finish: finishOverride(sample), config, colors, specs, prompt, palettePrompt,
  }, null, 2)
  return { prompt, palettePrompt, colors, specs, markdown, json }
}
