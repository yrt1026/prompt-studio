import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import AtlasProject from './AtlasProject'
import { load } from './history'

beforeEach(() => {
  window.sessionStorage.clear()
  vi.stubGlobal('localStorage', window.sessionStorage)
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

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
