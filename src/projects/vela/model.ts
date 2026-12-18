export type Scene = 'opening' | 'story' | 'facts'
export type Part = 'nav' | 'hero' | 'type' | 'tone' | 'story' | 'facts'

export interface Design {
  nav: 'clear' | 'frost' | 'solid'
  hero: 'bleed' | 'split'
  type: 'sans' | 'serif'
  tone: 'dusk' | 'cool' | 'mono' | 'sepia'
  story: 'spread' | 'stack'
  facts: 'strip' | 'list'
}

export interface Explanation {
  scene: Scene
  number: string
  name: string
  term: string
  feel: string
  usage: string
  phrase: string
  choice: string
  detail: string
}

export const defaultDesign: Design = {
  nav: 'clear', hero: 'bleed', type: 'sans', tone: 'dusk', story: 'spread', facts: 'strip',
}

export const parts: Part[] = ['nav', 'hero', 'type', 'tone', 'story', 'facts']

export const STORAGE_KEY = 'prompt-studio:vela:v1'

export interface Presentation {
  angle: 'front' | 'side' | 'rear'
  slide: 'detail' | 'side' | 'rear'
}

export const defaultPresentation: Presentation = { angle: 'front', slide: 'detail' }

export interface VelaState {
  config: Design
  selected: Part
  presentation?: Presentation
}

export const initialState: VelaState = { config: defaultDesign, selected: 'hero' }

type Choices = { [K in Part]: ReadonlyArray<{ value: Design[K]; label: string; detail: string }> }

export const choices: Choices = {
  nav: [
    { value: 'clear', label: '透明叠放', detail: '菜单直接叠在开场背景上，不加底色。' },
    { value: 'frost', label: '柔雾玻璃', detail: '菜单衬一层半透明的磨砂玻璃，四周留出空隙。' },
    { value: 'solid', label: '清晰横栏', detail: '用实色横栏稳稳托住菜单。' },
  ],
  hero: [
    { value: 'bleed', label: '像一张海报', detail: '标题在前，整幅车图铺成开场画面。' },
    { value: 'split', label: '文字与车并排', detail: '文字和车各有位置，窄屏会自然上下排列。' },
  ],
  type: [
    { value: 'sans', label: '现代直立', detail: '字形利落、克制，带一点当代感。' },
    { value: 'serif', label: '杂志斜体', detail: '英文车型名改用优雅的衬线斜体。' },
  ],
  tone: [
    { value: 'dusk', label: '暖色暮光', detail: '保留杏橙暮色与银色车身的原始气氛。' },
    { value: 'cool', label: '冷雾蓝灰', detail: '整组照片转为克制的蓝灰色调。' },
    { value: 'mono', label: '黑白影像', detail: '整组照片转成黑白，突出明暗与车身轮廓。' },
    { value: 'sepia', label: '复古暖褐', detail: '整组照片变成褪色暖褐，像旧刊物的影像。' },
  ],
  story: [
    { value: 'spread', label: '图文错落', detail: '横向照片与文字错开，像一页汽车杂志。' },
    { value: 'stack', label: '大图在上', detail: '宽幅照片先出现，短标题和说明接在下方。' },
  ],
  facts: [
    { value: 'strip', label: '并排速览', detail: '四项参数并排展示，窄屏时分成两行两列。' },
    { value: 'list', label: '逐项阅读', detail: '每项示例数据独占一行，名称与内容对齐。' },
  ],
}

const common = {
  nav: { scene: 'opening', number: '01', name: '顶部导航栏', term: '导航层 · Navigation', feel: '背景越通透，菜单越融入画面；加上底色，菜单就更醒目。', usage: '适合品牌首页、作品集等需要在开场展示菜单的页面。' },
  hero: { scene: 'opening', number: '02', name: '首屏构图', term: '首屏构图 · Hero layout', feel: '它决定第一眼先读文字，还是先看见整辆车。', usage: '适合用在品牌开场、活动主图或作品集封面。' },
  type: { scene: 'opening', number: '03', name: '车型标题', term: '字形风格 · Typography', feel: '直立字更现代，斜体衬线更像编辑部标题。', usage: '适合描述品牌名、车型名或一行醒目的大标题。' },
  tone: { scene: 'opening', number: '04', name: '影像色调', term: '影像调色 · Color grading', feel: '同一张照片可以显得温暖、冷静、复古或更强调轮廓。', usage: '适合给一组照片统一气氛，不只是换背景颜色。' },
  story: { scene: 'story', number: '05', name: '图文编排', term: '编辑式版面 · Editorial layout', feel: '照片和文字的距离，会让内容更像杂志专页或图注。', usage: '适合产品故事、人物介绍和有主次的图文内容。' },
  facts: { scene: 'facts', number: '06', name: '参数排布', term: '信息编排 · Data layout', feel: '并排适合快速扫读，逐行更像一张清楚的资料卡。', usage: '适合展示几项参数、要点或对照信息。' },
} satisfies Record<Part, Omit<Explanation, 'phrase' | 'choice' | 'detail'>>

function instruction(part: Part, config: Design): string {
  switch (part) {
    case 'nav':
      if (config.nav === 'clear') return '顶部菜单直接叠在开场背景上，不加底色，随页面滚动。'
      if (config.nav === 'frost') return '顶部菜单用半透明的磨砂玻璃底，浮在开场背景上，随页面滚动。'
      return '顶部菜单用一条清楚的实色横栏托住，随页面滚动。'
    case 'hero':
      return config.hero === 'bleed'
        ? '开场做成一张完整海报：车型标题叠在车图上方，整辆车仍然清楚可见。'
        : '开场把文字放在车图旁边，两边都有呼吸感；窄屏时文字自然排到车图上方。'
    case 'type':
      return config.type === 'sans'
        ? '车型英文名用现代、直立的无衬线字，显得简洁利落。'
        : '车型英文名用优雅的斜体衬线字，像汽车杂志的主标题。'
    case 'tone':
      if (config.tone === 'dusk') return '整组车图保留暖橙暮光和银色车身的原始色调。'
      if (config.tone === 'cool') return '整组车图统一转成冷静的蓝灰色调，保留车身细节。'
      if (config.tone === 'mono') return '整组车图统一转成黑白影像，突出光影与车身轮廓。'
      return '整组车图统一转成褪色的暖褐色调，带一点旧刊物的感觉。'
    case 'story':
      return config.story === 'spread'
        ? '故事页让照片与短标题、说明错落并排，窄屏时自然上下排列。'
        : '故事页把一张宽幅照片放上方，短标题与说明接在下方。'
    case 'facts':
      return config.facts === 'strip'
        ? '把示例参数并排放在同一行，窄屏时改成两行两列，方便快速扫读。'
        : '把示例参数一项一行排开，让名称和内容逐项对齐。'
  }
}

export function explain(part: Part, config: Design): Explanation {
  const choice = choices[part].find(option => option.value === config[part])!
  const placement = part === 'nav' && config.hero === 'split' && config.nav !== 'solid'
    ? '窄屏时，菜单叠在文字区的底色上。' : ''
  return {
    ...common[part],
    choice: choice.label,
    detail: choice.detail + placement,
    phrase: instruction(part, config) + placement,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isDesign(value: unknown): value is Design {
  if (!isRecord(value)) return false
  return Object.keys(value).length === parts.length && parts.every(part => {
    const option = value[part]
    return Object.hasOwn(value, part) && typeof option === 'string' && choices[part].some(choice => choice.value === option)
  })
}

export type BrowseAction =
  | { type: 'angle'; angle: Presentation['angle'] }
  | { type: 'slide'; slide: Presentation['slide'] }

export type VelaAction =
  | BrowseAction
  | { type: 'select'; part: Part }
  | { [K in Part]: { type: 'change'; key: K; value: Design[K] } }[Part]
  | { type: 'reset' }

export function reduceVela(state: VelaState, action: VelaAction): VelaState {
  if (action.type === 'select') return action.part === state.selected ? state : { ...state, selected: action.part }
  if (action.type === 'reset') return initialState
  const presentation = state.presentation ?? defaultPresentation
  if (action.type === 'angle') {
    const selected = common[state.selected].scene === 'opening' ? state.selected : 'hero'
    return { ...state, selected, presentation: { ...presentation, angle: action.angle } }
  }
  if (action.type === 'slide') {
    return { ...state, selected: 'story', presentation: { ...presentation, slide: action.slide } }
  }
  if (state.config[action.key] === action.value) return state
  return { ...state, config: { ...state.config, [action.key]: action.value } as Design }
}

export function loadState(): VelaState {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!isRecord(value) || value.version !== 1
      || !isDesign(value.config) || typeof value.selected !== 'string' || !parts.includes(value.selected as Part)) return initialState
    const state = { config: value.config, selected: value.selected as Part }
    if (!Object.hasOwn(value, 'presentation')) return Object.keys(value).length === 3 ? state : initialState
    if (Object.keys(value).length !== 4 || !isRecord(value.presentation) || Object.keys(value.presentation).length !== 2) return initialState
    const { angle, slide } = value.presentation
    if (angle !== 'front' && angle !== 'side' && angle !== 'rear') return initialState
    if (slide !== 'detail' && slide !== 'side' && slide !== 'rear') return initialState
    return { ...state, presentation: { angle, slide } }
  } catch {
    return initialState
  }
}

export function saveState(state: VelaState): boolean {
  try {
    const { config, selected, presentation } = state
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, config, selected, presentation }))
    return true
  } catch {
    return false
  }
}
