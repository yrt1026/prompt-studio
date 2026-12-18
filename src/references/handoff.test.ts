import { expect, it, vi } from 'vitest'
import { DEFAULT_ATLAS, presets, type AtlasConfig } from '../projects/atlas/model'
import { applyStylePreset, DEFAULT_CONFIG, STYLE_PRESETS, type PresetId, type StudioConfig } from '../prompt-engine'
import { defaultSample, describe, entries, type RefKey } from './catalog'

function item(key: RefKey) {
  return entries.find(entry => entry.key === key)!
}

it('provides a portable brief, role-only color instructions and matching offline files for each reference', () => {
  const prompts = new Set<string>()
  for (const entry of entries) {
    const sample = defaultSample(entry)
    const preset = sample.project === 'atlas' ? presets[sample.config.theme] : STYLE_PRESETS[sample.presetId]
    const { prompt, colors, specs, palettePrompt, markdown, json } = describe(entry, sample)
    prompts.add(prompt)
    expect(prompt).toContain(preset.name)
    expect(prompt).toMatch(/不要.*示例/)
    expect(prompt).toContain('其他区域保持不变')
    expect(prompt).not.toMatch(/订单|销售|耳机|栖物|静听|通勤|店铺|电商|ATLAS|FORMA/)
    expect(Object.keys(specs).length).toBeGreaterThan(1)
    expect(Object.keys(colors).length).toBeGreaterThan(1)
    expect(palettePrompt).toMatch(/^只改配色：/)
    expect(palettePrompt).not.toMatch(/字号|字体|排版|布局|圆角|间距|px|em\b|点击|ATLAS|FORMA|示例|主题|订单|耳机/)
    for (const [role, value] of Object.entries(colors)) {
      expect(value).toMatch(/^#[\da-f]{6}$/i)
      expect(palettePrompt).toContain(`${role} ${value}`)
      expect(prompt).toContain(value)
    }
    for (const value of Object.values(specs)) expect(prompt).toContain(value)
    for (const value of [entry.id, 'v1', prompt, palettePrompt]) expect(markdown).toContain(value)
    const doc = JSON.parse(json)
    expect(doc).toMatchObject({ id: entry.id, version: 'v1', section: entry.key, project: entry.project, specs, colors, prompt, palettePrompt })
    const { deviceFrame: _, ...design } = { deviceFrame: undefined as string | undefined, ...sample.config }
    expect(doc.config).toStrictEqual(design)
    expect(doc.presetId).toBe(sample.project === 'forma' ? sample.presetId : sample.config.theme)
    expect(json + markdown).not.toMatch(/deviceFrame|manualEdits|https?:\/\/|localhost|192\.168\./)
  }
  expect(prompts.size).toBe(13)
})

it('gives the precision trend enough detail to reproduce it without a picture or a link', () => {
  const entry = item('trend')
  const sample = defaultSample(entry)
  const { colors, prompt } = describe(entry, sample)
  expect(colors).toMatchObject({ 主线: '#096fce', 面板: '#ffffff', 网格: '#c8d5e3', 对比线: '#75859d' })
  for (const text of ['平滑', '3px', '24%', '虚线', '8px', '方向键', '上期', '刻度', '窄屏']) {
    expect(prompt).toContain(text)
  }
})

function atlas(key: RefKey, changes: Partial<AtlasConfig> = {}) {
  return describe(item(key), { project: 'atlas', config: { ...DEFAULT_ATLAS, ...presets.precision.settings, ...changes } })
}

it('resolves local overrides, including zero, without changing unrelated parameters or colors', () => {
  const custom = { accent: '#feed00', trendAccent: '#003322', trendRadius: 0, radius: 19,
    curve: 'step', lineWidth: 4, fill: 0, grid: 'off', compare: false } as const
  for (const key of ['trend', 'linkage'] as const) {
    const result = atlas(key, custom)
    expect(result.colors.主线).toBe('#003322')
    expect(result.specs.趋势圆角).toBe('0px')
    expect(result.specs.填充).toContain('不填充')
    expect(result.specs.主线).toContain('阶梯')
    expect(result.specs.主线).toContain('4px')
    expect(result.specs.水平网格).toContain('隐藏')
    expect(result.specs.上期对比).toContain('默认隐藏')
    expect(JSON.parse(result.json).config).toMatchObject(custom)
  }
  expect(atlas('trend', custom).prompt).not.toContain('#feed00')
  expect(atlas('linkage', custom).colors.日期标签).toBe('#feed00')
  expect(atlas('palette', custom).colors.主线).toBe('#003322')
  expect(atlas('channels', custom).colors.第一组).toBe('#feed00')
  expect(atlas('channels', custom).prompt).not.toContain('#003322')
  expect(atlas('trend', { fill: 49, grid: 'solid', lineWidth: 2 }).palettePrompt).toBe(atlas('trend').palettePrompt)
})

it('distinguishes the precision grid from the comparison trace and quantifies panel spacing', () => {
  const { specs, prompt } = atlas('trend')
  expect(specs.水平网格).toMatch(/虚线.*3px.*4px/)
  expect(specs.上期对比).toMatch(/1\.8px.*5px.*5px/)
  expect(specs.面板内距).toContain('16px')
  expect(prompt).toContain('7 个')
  expect(prompt).toContain('4 个')
  expect(atlas('trend', { density: 'airy' }).specs.面板内距).toContain('27px')
  expect(atlas('trend', { grid: 'solid' }).specs.水平网格).not.toContain('虚线')
})

// Vitest replaces CSS imports (including ?raw) with empty strings.
const { readFileSync } = await vi.importActual<{ readFileSync: (file: string, encoding: 'utf8') => string }>('node:fs')

function tokens(source: string, selector: string) {
  const block = source.split(`${selector} {`)[1]?.split('}')[0]
  expect(block, selector).toBeDefined()
  return Object.fromEntries(Array.from(block.matchAll(/--([\w-]+):\s*(#[\da-f]+);/gi),
    ([, name, value]) => [name, value === '#fff' ? '#ffffff' : value]))
}

it('matches each ATLAS theme’s actual chart, category and status colors', () => {
  const dashboard = readFileSync('src/projects/atlas/Dashboard.css', 'utf8')
  const ledger = readFileSync('src/projects/atlas/OrderLedger.css', 'utf8')
  for (const { settings } of Object.values(presets)) {
    const selector = settings.theme === 'obsidian' ? '.atlas-dashboard' : `.atlas-dashboard[data-theme="${settings.theme}"]`
    const css = tokens(dashboard, selector)
    expect(atlas('palette', settings).colors).toMatchObject({
      主线: settings.accent, 对比线: css['at-previous'], 网格: css['at-rule'], 面板: css['at-panel'],
      画布: css['at-bg'], 主文字: css['at-ink'], 辅助文字: css['at-muted'], 提示底色: css['at-soft'], 分隔线: css['at-line'],
    })
    expect(atlas('channels', settings).colors).toMatchObject({
      第一组: settings.accent, 第二组: css['at-key-1'], 第三组: css['at-key-2'], 第四组: css['at-key-3'],
    })
    const states = tokens(ledger, settings.theme === 'obsidian'
      ? '.atlas-dashboard .atl-ledger' : '.atlas-dashboard:not([data-theme="obsidian"]) .atl-ledger')
    expect(atlas('orders', settings).colors).toMatchObject({
      等待: states['atl-queued'], 进行中: states['atl-shipping'], 完成: css['at-up'], 撤回: css['at-down'],
    })
  }
})

it('specifies each selectable surface, including mixed state colors and narrow-screen behavior', () => {
  const nav = atlas('navigation', { navWidth: 230 })
  expect(nav.specs.展开宽度).toBe('230px')
  expect(nav.colors).toMatchObject({ 选中文字: '#0b60b0', 选中底色: '#e6f1fa' })
  expect(nav.prompt).toContain('收起分组不清除筛选')
  expect(nav.prompt).toMatch(/窄屏.*两列/)
  const metrics = atlas('metrics', { sparkWidth: 4, metricSize: 35 })
  expect(metrics.specs.微图线宽).toBe('4px')
  expect(metrics.specs.主数字).toContain('35px')
  expect(metrics.colors).toMatchObject({ 选中底色: '#f3f8fd', 选中边框: '#72a9dd' })
  const ring = atlas('channels', { ringWidth: 29 })
  expect(ring.specs.环宽).toBe('29 单位')
  expect(ring.prompt).toContain('72')
  expect(ring.prompt).toContain('窄屏')
})

it('keeps table, drawer and linked selection guidance independent', () => {
  const settings = { status: 'badge', rowHeight: 62, striped: true } as const
  const table = atlas('orders', settings)
  expect(table.specs).toMatchObject({ 最小行高: '62px', 隔行底色: '开启', 每页: '4 条' })
  expect(table.colors.悬停行).toBe('#f0f6fc')
  expect(table.prompt).toMatch(/徽章.*11%/)
  const drawer = atlas('drawer', settings)
  expect(drawer.prompt).toMatch(/Esc.*焦点回到原记录/)
  expect(drawer.prompt).not.toContain('62px')
  expect(drawer.prompt).toContain('窄屏移到列表下方')
  expect(drawer.prompt).not.toContain('遮罩')
  expect(drawer.specs.宽度).toContain('56%')
  expect(atlas('linkage', settings).prompt).toContain('每页 3 条')
})

function forma(key: RefKey, presetId: PresetId, changes: Partial<StudioConfig> = {}) {
  const config = { ...applyStylePreset(DEFAULT_CONFIG, presetId), ...changes }
  return describe(item(key), { project: 'forma', presetId, config })
}

it('uses the actual FORMA paper and material colors, never a UI accent in place of the artwork', () => {
  const styles = readFileSync('src/components/product-preview.css', 'utf8')
  for (const { id, primaryColor } of Object.values(STYLE_PRESETS)) {
    const page = tokens(styles, id === 'neutral' ? '.forma' : `.forma[data-preset='${id}']`)
    const art = tokens(styles, `.forma [data-finish='${id}']`)
    expect(forma('content', id).colors).toEqual({ 纸面: page.paper, 标题: page.text, 强调: primaryColor, 正文: page.secondary })
    expect(forma('details', id).colors.分隔线).toBe(page.rule)
    const visual = forma('visual', id, { primaryColor: '#ff56cc', cornerRadius: 24, shadow: 'deep' })
    expect(visual.colors).toMatchObject({
      图底: art.plate, 环境光: art.light, 高光: art.glint, 亮面: art.pearl, 主体: art.enamel,
      暗面: art.shade, 深边: art.ink, 落影: art['floor-shadow'], 图注: art.caption,
    })
    expect(visual.prompt).not.toContain('#ff56cc')
    expect(visual.prompt).toContain('24px')
    expect(visual.prompt).toContain('98%')
  }
})

it('resolves contrasting action text independently of the starting preset', () => {
  for (const [id, primaryColor, ink] of [['neutral', '#fffaaa', '#000000'], ['technical', '#051000', '#ffffff']] as const) {
    const action = forma('action', id, { primaryColor, cornerRadius: 0 })
    expect(action.colors).toMatchObject({ 按钮底色: primaryColor, 文字与箭头: ink })
    expect(forma('hero', id, { primaryColor }).colors.按钮文字).toBe(ink)
    expect(action.specs.圆角).toBe('0px')
    expect(action.prompt).toContain('回到按钮')
  }
})

it('describes the FORMA body width cap and when it gives way to the full column', () => {
  const { specs, markdown } = forma('content', 'editorial')
  expect(specs.正文行宽).toMatch(/宽屏.*23\.5em.*窄屏.*≤\s*599px.*100%/)
  expect(markdown).toContain(specs.正文行宽)
})

it('specifies custom type and spacing, without applying unrelated editor settings to every section', () => {
  const changes = { typography: 'technical', titleSize: 67, bodySize: 19, density: 'compact', heroAlignment: 'right' } as const
  for (const key of ['hero', 'content'] as const) {
    const { specs, prompt } = forma(key, 'editorial', changes)
    expect(specs).toMatchObject({ 标题上限: '67px', 正文上限: '19px', 文案: '右对齐' })
    expect(prompt).toMatch(/技术等宽.*700/)
    expect(prompt).toContain('紧凑')
    expect(prompt).toContain('窄屏')
  }
  const details = forma('details', 'editorial', changes)
  expect(details.prompt).toContain('紧凑')
  expect(details.prompt).toContain('技术等宽')
  expect(details.prompt).not.toMatch(/67px|19px|右对齐/)
  expect(details.specs.嵌入页面).toContain('2.25%')
  expect(details.specs.独立展示).toMatch(/6%.*34.5.*72px/)
  expect(forma('details', 'neutral').specs.独立展示).toMatch(/8%.*46.*96px/)
})
