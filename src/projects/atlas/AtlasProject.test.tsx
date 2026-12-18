import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import AtlasProject from './AtlasProject'
import { load } from './history'
import { parts, targets } from './prompts'
import { parseRef } from '../../references/catalog'

beforeEach(() => {
  window.sessionStorage.clear()
  vi.stubGlobal('localStorage', window.sessionStorage)
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('makes room for the artboard without losing the active layer when the rail is folded', () => {
  render(<AtlasProject view="studio" />)
  fireEvent.click(screen.getByLabelText('图层：销售曲线'))
  fireEvent.click(screen.getByLabelText('收起图层'))
  expect(screen.queryByRole('navigation', { name: '看板图层' })).toBeNull()
  fireEvent.click(screen.getByLabelText('展开图层'))
  expect(screen.getByLabelText('图层：销售曲线')).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('当前元素')).toHaveValue('curve')
})

it('starts with a readable phone canvas on narrow screens without locking the device choice', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  render(<AtlasProject view="studio" />)
  expect(screen.getByLabelText('手机画布')).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByLabelText('桌面画布'))
  fireEvent.click(screen.getByLabelText('图层：状态标识'))
  expect(screen.getByLabelText('桌面画布')).toHaveAttribute('aria-pressed', 'true')
})

it('offers the resolved theme directly from the rail and returns to the same layer', () => {
  render(<AtlasProject view="studio" />)
  fireEvent.click(screen.getByLabelText('图层：刻度与参照'))
  fireEvent.click(screen.getByRole('button', { name: '编辑当前风格：曜石黑' }))
  fireEvent.click(screen.getByRole('button', { name: '精密白' }))
  expect(screen.getByRole('button', { name: '编辑当前风格：精密白' })).toHaveTextContent('#096fce')
  fireEvent.click(screen.getByText('局部参数'))
  expect(screen.getByLabelText('当前元素')).toHaveValue('grid')
})

it('tunes a standalone trend with real SVG, data, live settings and a way back to the same artboard', () => {
  render(<AtlasProject view="studio" />)
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  click('手机画布')
  click('图层：销售曲线')
  const path = () => document.querySelector('.at-plot path[data-atlas-trace]')!
  const original = path().getAttribute('d')
  click('放大趋势图')
  const chart = screen.getByRole('region', { name: '趋势图精调' })
  expect(chart.querySelector('.at-plot')).toBeVisible()
  expect(document.querySelector('.at-ledger-wrap')).not.toBeInTheDocument()
  expect(screen.getByLabelText('当前元素')).toHaveValue('curve')
  expect(path()).toHaveAttribute('d', original)
  click('阶梯')
  expect(path().getAttribute('d')).not.toBe(original)
  fireEvent.change(screen.getByLabelText('曲线线宽'), { target: { value: '5' } })
  expect(path()).toHaveAttribute('stroke-width', '5')
  fireEvent.change(screen.getByLabelText('填充峰值'), { target: { value: '12' } })
  expect(chart.querySelector('stop')).toHaveAttribute('stop-opacity', '0.12')
  fireEvent.keyDown(chart.querySelector('[data-atlas-target="grid"]')!, { key: 'Enter' })
  click('隐藏')
  fireEvent.click(screen.getByLabelText('上期对比线'))
  expect(chart.querySelector('.at-plot line, .at-plot path[stroke-dasharray]')).not.toBeInTheDocument()
  click('图层：销售趋势')
  fireEvent.click(screen.getByLabelText('单独设置趋势主色'))
  fireEvent.change(screen.getByLabelText('趋势主色十六进制'), { target: { value: '#152c73' } })
  expect(chart.querySelector('.atlas-dashboard')).toHaveStyle({ '--at-trend-accent': '#152c73' })
  click('返回看板')
  expect(screen.getByLabelText('手机画布')).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('当前元素')).toHaveValue('trend')
  expect(path()).toHaveAttribute('stroke-width', '5')
  click('放大趋势图')
  click('图层：环形分段')
  expect(screen.queryByLabelText('趋势图精调')).not.toBeInTheDocument()
  expect(screen.getByLabelText('当前元素')).toHaveValue('ring')
})

it('previews the three actual trends and applies a style as one undoable global edit', () => {
  const { container } = render(<AtlasProject view="studio" />)
  fireEvent.click(screen.getByLabelText('单独设置趋势圆角'))
  fireEvent.change(screen.getByLabelText('趋势圆角'), { target: { value: '21' } })
  fireEvent.click(screen.getByLabelText('图层：销售曲线'))
  fireEvent.change(screen.getByLabelText('曲线线宽'), { target: { value: '4' } })
  const before = load().present
  fireEvent.click(screen.getByRole('button', { name: '预设对比' }))
  const dialog = screen.getByRole('dialog', { name: '预设对比' })
  const charts = [...dialog.querySelectorAll<HTMLElement>('.atlas-dashboard')]
  expect(charts.map(chart => chart.dataset.theme).sort()).toEqual(['editorial', 'obsidian', 'precision'])
  for (const chart of charts) {
    expect(chart.querySelector('.at-plot path[data-atlas-trace]')).toHaveAttribute('stroke-width', '4')
    expect(chart.style.getPropertyValue('--at-trend-radius')).toBe('21px')
    expect(chart.querySelector('button, [tabindex]')).toBeNull()
  }
  expect(load().present).toEqual(before)
  fireEvent.click(within(dialog).getByRole('button', { name: '采用精密白' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('当前元素')).toHaveValue('curve')
  expect(load().present.config).toMatchObject({ theme: 'precision', accent: '#096fce', radius: 8, lineWidth: 4, trendRadius: 21 })
  expect(container.querySelector('.atw-scene .atlas-dashboard')).toHaveAttribute('data-theme', 'precision')
  fireEvent.click(screen.getByLabelText('撤销'))
  expect(load().present).toEqual(before)
})

it('hands the current visual, not the prose or the baseline, to the selected reference in each view', () => {
  const { rerender } = render(<AtlasProject view="studio" />)
  function checkLink(key: string) {
    const hash = screen.getByRole('link', { name: '提取参考' }).getAttribute('href')!
    const parsed = parseRef(hash)
    expect(parsed?.entry.key).toBe(key)
    expect(parsed?.sample).toEqual({ project: 'atlas', config: load().present.config })
    return hash
  }
  fireEvent.click(screen.getByLabelText('图层：销售曲线'))
  fireEvent.change(screen.getByLabelText('填充峰值'), { target: { value: '40' } })
  const hash = checkLink('trend')
  fireEvent.click(screen.getByText('修正提示词'))
  fireEvent.change(screen.getByLabelText('修正销售曲线提示词'), { target: { value: '自用批注' } })
  fireEvent.click(screen.getByRole('button', { name: '对比' }))
  fireEvent.change(screen.getByLabelText('对照版本'), { target: { value: 'initial' } })
  expect(checkLink('trend')).toBe(hash)
  rerender(<AtlasProject view="map" />)
  expect(checkLink('trend')).toBe(hash)
  fireEvent.click(screen.getByLabelText('标注：环形分段'))
  checkLink('channels')
  expect(screen.getByRole('link', { name: '参考库' })).toHaveAttribute('href', '#references')
})

it('navigates the full layer hierarchy and keeps canvas, controls and selection in sync', () => {
  const { container } = render(<AtlasProject view="studio" />)
  const layers = within(screen.getByRole('navigation', { name: '看板图层' }))
  for (const target of targets) {
    const { title, code, parent } = parts[target]
    const layer = layers.getByRole('button', { name: `图层：${title}` })
    expect(layer).toHaveTextContent(code)
    if (parent) expect(layer.closest('ul')?.parentElement).toHaveTextContent(parts[parent].title)
    fireEvent.click(layer)
    expect(container.querySelector(`[data-atlas-target="${target}"]`)).toHaveAttribute('data-atlas-active', 'true')
    expect(screen.getByLabelText('当前元素')).toHaveValue(target)
  }
  fireEvent.click(screen.getByText('全局样式'))
  fireEvent.click(container.querySelector('[data-atlas-target="curve"]')!)
  const curve = layers.getByRole('button', { name: '图层：销售曲线', pressed: true })
  expect(screen.getByLabelText('曲线线宽')).toBeEnabled()
  fireEvent.keyDown(curve, { key: 'ArrowLeft' })
  expect(layers.getByLabelText('图层：销售趋势')).toHaveFocus()
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
  expect(curve).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: '图层' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByLabelText('图层：刻度与参照'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByLabelText('当前元素')).toHaveValue('grid')
})

it('keeps selection and edits through route changes and renders only the product in preview', () => {
  const { container, rerender } = render(<AtlasProject view="map" />)
  expect(container.querySelectorAll('[data-atlas-target]')).toHaveLength(11)
  expect(container.querySelector('a[href="#projects"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="#atlas/studio"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="#atlas/preview"]')).toBeInTheDocument()
  fireEvent.click(container.querySelector('[data-atlas-target="curve"]')!)
  expect(screen.getByLabelText('标注：销售曲线')).toHaveAttribute('aria-pressed', 'true')
  rerender(<AtlasProject view="studio" />)
  expect(container.querySelector('a[href="#atlas/map"]')).toBeInTheDocument()
  expect(screen.getByLabelText('当前元素')).toHaveValue('curve')
  fireEvent.change(screen.getByLabelText('曲线线宽'), { target: { value: '5' } })
  expect(load().present.config.lineWidth).toBe(5)
  fireEvent.click(screen.getByLabelText('撤销'))
  expect(screen.getByLabelText('曲线线宽')).toHaveValue('3')
  fireEvent.click(screen.getByLabelText('重做'))
  rerender(<AtlasProject view="preview" />)
  expect(container.querySelector('.atlas-dashboard')).toBeInTheDocument()
  expect(container.querySelector('.atw, [data-atlas-target], aside[aria-label="参数检查器"]')).toBeNull()
  rerender(<AtlasProject view="map" />)
  expect(screen.getByText(/采用平滑走线/)).toHaveTextContent('5px')
})

it('reveals and locates the current target from a narrow reference, including at 1:1', async () => {
  render(<AtlasProject view="studio" />)
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  click('原大 1:1')
  click('对比')
  click('局部参数')
  const scene = screen.getByLabelText('滚动查看看板')
  const status = scene.querySelector('[data-atlas-target="status"]')!
  vi.spyOn(scene, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 390, 300))
  vi.spyOn(status, 'getBoundingClientRect').mockImplementation(() => status.closest('[data-show="false"]')
    ? new DOMRect() : new DOMRect(1000 - scene.scrollLeft, 800 - scene.scrollTop, 50, 20))

  click('对照')
  fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'status' } })
  await waitFor(() => expect([scene.scrollLeft, scene.scrollTop]).toEqual([830, 660]))
  click('对照')
  scene.scrollLeft = 800
  scene.scrollTop = 600
  click('定位当前元素')
  await waitFor(() => expect([scene.scrollLeft, scene.scrollTop]).toEqual([830, 660]))

  click('徽章')
  click('提示词差异 1')
  click('对照')
  scene.scrollTop = 0
  click('定位：状态标识')
  await waitFor(() => expect(scene.scrollTop).toBe(660))
})

it('waits for the newly visible phone scale and yields to manual scrolling', async () => {
  render(<AtlasProject view="studio" />)
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  fireEvent.click(screen.getByLabelText('单独设置趋势圆角'))
  click('对比')
  click('对照')
  fireEvent.change(screen.getByLabelText('对照版本'), { target: { value: 'initial' } })
  expect(screen.getByRole('button', { name: '对照' })).toHaveAttribute('aria-pressed', 'true')

  const scene = screen.getByLabelText('滚动查看看板')
  const trend = scene.querySelector('[data-atlas-target="trend"]')!
  const page = trend.closest('.atw-layout')!
  let scaled = false
  vi.spyOn(scene, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 390, 300))
  vi.spyOn(page.parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 350, 1800))
  vi.spyOn(page, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, scaled ? 350 : 100, 1800))
  vi.spyOn(trend, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, (scaled ? 600 : 120) - scene.scrollTop, 300, 100))
  click('手机画布')
  requestAnimationFrame(() => requestAnimationFrame(() => { scaled = true }))
  await waitFor(() => expect(scene.scrollTop).toBe(500))

  click('定位当前元素')
  fireEvent.wheel(scene, { deltaY: -100 })
  scene.scrollTop = 400
  await new Promise(requestAnimationFrame)
  expect(scene.scrollTop).toBe(400)
})

it('compares with the actual previous edit and a named read-only snapshot, restores, deletes and resets', () => {
  const { container } = render(<AtlasProject view="studio" />)
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'curve' } })
  click('折线')
  click('快照')
  fireEvent.change(screen.getByLabelText('快照名称'), { target: { value: '折线版' } })
  click('保存快照')
  expect(load().snapshots[0].design.config.curve).toBe('linear')
  click('关闭')
  click('平滑')
  click('阶梯')
  click('对比')
  expect(screen.getByLabelText('对照版本')).toHaveDisplayValue('上次调整前')
  const before = container.querySelector('del')!
  expect(before).toHaveTextContent('平滑走线')
  fireEvent.change(screen.getByLabelText('对照版本'), { target: { value: 'snapshot:折线版' } })
  expect(container.querySelector('del')).toHaveTextContent('折线走线')
  expect(container.querySelector('ins')).toHaveTextContent('阶梯走线')
  const baseline = screen.getByLabelText('对照看板，只读')
  expect(baseline.querySelector('.atlas-dashboard')).toBeInTheDocument()
  expect(baseline.querySelector('[data-atlas-target], [tabindex="0"], button:not(:disabled), input:not(:disabled)')).toBeNull()
  click('退出对比')
  click('快照')
  click('恢复：折线版')
  expect(screen.getByText('折线')).toHaveAttribute('aria-pressed', 'true')
  click('快照')
  click('删除：折线版')
  fireEvent.click(within(screen.getByRole('dialog')).getByText('确认删除'))
  expect(load().snapshots).toEqual([])
  click('关闭')
  click('重置')
  click('确认重置')
  expect(load().present.config.curve).toBe('smooth')
})
