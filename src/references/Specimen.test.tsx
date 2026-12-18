import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { DEFAULT_ATLAS, presets, type AtlasConfig } from '../projects/atlas/model'
import { getReport } from '../projects/atlas/data'
import type { Entry, RefKey } from './catalog'
import { DEFAULT_CONFIG } from '../prompt-engine'
import Specimen from './Specimen'

const precision = { ...DEFAULT_ATLAS, ...presets.precision.settings }
const report = getReport(30, 'all')
function entry(key: RefKey, project: Entry['project'] = 'atlas'): Entry {
  return { key, project, id: key, title: key, summary: '', category: '', tags: [] }
}
function atlas(key: RefKey, compact = false, config: AtlasConfig = precision) {
  return <Specimen entry={entry(key)} sample={{ project: 'atlas', config }} compact={compact} />
}

it('pins and steps a real date in the isolated trend, without offering a missing ledger', () => {
  const { container } = render(atlas('trend', false, { ...precision, trendAccent: '#1364ab', fill: 37 }))
  expect(container.querySelector<HTMLElement>('[data-theme="precision"]')!.style.getPropertyValue('--at-trend-accent')).toBe('#1364ab')
  expect(container.querySelector('stop')).toHaveAttribute('stop-opacity', '0.37')
  const plot = screen.getByRole('slider', { name: /销售额逐日数据/ })
  fireEvent.keyDown(plot, { key: 'Home' })
  fireEvent.keyDown(plot, { key: 'Enter' })
  fireEvent.blur(plot)
  expect(screen.getByRole('tooltip')).toHaveTextContent('上期')
  fireEvent.click(screen.getByRole('button', { name: '后一天' }))
  expect(plot).toHaveAttribute('aria-valuetext', expect.stringContaining(report.current[1].date))
  expect(container).not.toHaveTextContent('订单')
  fireEvent.click(screen.getByRole('button', { name: '对比上期' }))
  expect(screen.getByRole('tooltip')).not.toHaveTextContent('上期')
  fireEvent.click(screen.getByRole('button', { name: '取消日期定位' }))
  expect(screen.queryByRole('tooltip')).toBeNull()
})

it('drives the plotted series from each metric, retaining the current date', () => {
  render(atlas('metrics'))
  const plot = screen.getByRole('slider')
  fireEvent.keyDown(plot, { key: 'Home' })
  fireEvent.keyDown(plot, { key: 'Enter' })
  fireEvent.blur(plot)
  const card = screen.getByRole('button', { name: /查看购买人数趋势/ })
  fireEvent.click(card)
  expect(card).toHaveAttribute('aria-pressed', 'true')
  expect(plot).toHaveAccessibleName(/购买人数逐日/)
  expect(plot).toHaveAttribute('aria-valuetext', expect.stringContaining(`${report.current[0].date} ${report.current[0].customers}`))
  expect(screen.queryByRole('table')).toBeNull()
})

it('keeps a pinned slice after a temporary hover over a different one', () => {
  const { container } = render(atlas('channels'))
  const slices = container.querySelectorAll('.at-ring path[fill]')
  expect(slices).toHaveLength(report.channels.length)
  fireEvent.click(slices[1])
  fireEvent.mouseEnter(slices[2])
  expect(container.querySelector('.at-hub')).toHaveTextContent(report.channels[2].channel)
  fireEvent.mouseLeave(slices[2])
  expect(container.querySelector('.at-hub')).toHaveTextContent(report.channels[1].channel)
  const legend = screen.getByRole('button', { name: /天猫/ })
  expect(legend).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(legend)
  expect(legend).toHaveAttribute('aria-pressed', 'false')
})

it('can search, inspect a refund and resume the same table without navigating', () => {
  render(atlas('orders'))
  const refund = report.orders.find(row => row.status === '已退款')!
  const search = screen.getByRole('searchbox')
  fireEvent.change(search, { target: { value: refund.id } })
  expect(screen.getAllByRole('row')).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: `查看订单 ${refund.id}` }))
  expect(screen.getByRole('dialog')).toHaveTextContent('计入销售额¥0')
  fireEvent.click(screen.getByLabelText('关闭订单详情'))
  expect(search).toHaveValue(refund.id)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByRole('slider')).toBeNull()
})

it('keeps orders short but pages through the whole report, with no controls in the miniature', () => {
  const { container, rerender } = render(atlas('orders'))
  expect(screen.getAllByRole('row')).toHaveLength(5)
  fireEvent.click(screen.getByLabelText('末页'))
  expect(screen.getByRole('table')).toHaveTextContent(report.orders.at(-1)!.id)
  rerender(atlas('orders', true))
  expect(container.querySelector('button, input, select, [tabindex]')).toBeNull()
  expect(container.querySelectorAll('tbody tr')).toHaveLength(4)
})

it('links date selection to matching orders, including keyboard transfer and clearing from the list', () => {
  const { container } = render(atlas('linkage'))
  const plot = screen.getByRole('slider')
  const peak = report.current.reduce((a, b) => a.revenue < b.revenue ? b : a)
  expect(screen.getByRole('table')).toHaveTextContent(peak.date)
  fireEvent.keyDown(plot, { key: 'Home' })
  fireEvent.keyDown(plot, { key: 'Enter' })
  const day = report.current[0].date
  const matches = report.orders.filter(order => order.date === day)
  expect(screen.getByRole('table')).toHaveTextContent(matches[0].id)
  expect(container.querySelector('.atl-count')).toHaveTextContent(`${matches.length} 笔`)
  fireEvent.click(screen.getByRole('button', { name: /查看当天订单/ }))
  expect(document.activeElement).toContainElement(screen.getByRole('table'))
  fireEvent.click(screen.getByLabelText('取消日期筛选'))
  expect(screen.getByRole('table')).toHaveTextContent(report.orders[0].id)
  expect(screen.queryByLabelText('取消按日筛选')).toBeNull()
})

it('shows the chart roles using the same theme and local accent as the live plot', () => {
  const { container } = render(atlas('palette', false, { ...precision, trendAccent: '#902134', compare: false }))
  const swatches = screen.getByRole('list', { name: '图表配色' })
  expect(swatches).toHaveTextContent('本期曲线')
  expect(swatches).toHaveTextContent('网格')
  expect(swatches).toHaveTextContent('图表底色')
  expect(swatches.querySelector('i')?.style.backgroundColor).toBe('var(--at-trend-accent)')
  expect(container.querySelector('[stroke-dasharray="5 5"]')).toBeNull()
  fireEvent.click(screen.getByLabelText('对比上期'))
  expect(container.querySelector('[stroke-dasharray="5 5"]')).toBeInTheDocument()
})

it('starts with a visible, non-modal order sheet and returns focus to the selected row', () => {
  render(atlas('drawer'))
  const sheet = () => screen.getByRole('region', { name: '订单详情' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(sheet()).toHaveTextContent(report.orders[0].product)
  const refund = report.orders.find(row => row.status === '已退款')!
  const row = screen.getByRole('button', { name: new RegExp(refund.id) })
  fireEvent.click(row)
  expect(sheet()).toHaveTextContent('计入销售额¥0')
  expect(row).toHaveAttribute('aria-expanded', 'true')
  fireEvent.keyDown(screen.getByLabelText('关闭订单详情'), { key: 'Escape' })
  expect(screen.queryByText('订单详情')).toBeNull()
  expect(row).toHaveFocus()
  fireEvent.click(row)
  fireEvent.click(screen.getByLabelText('关闭订单详情'))
  expect(row).toHaveAttribute('aria-expanded', 'false')
  expect(row).toHaveFocus()
})

it('keeps section and filter independent in the navigation, without a global dashboard shortcut', () => {
  render(atlas('navigation'))
  const selected = screen.getByRole('button', { name: '指标趋势' })
  fireEvent.click(selected)
  fireEvent.click(screen.getByRole('button', { name: '天猫' }))
  expect(selected).toHaveAttribute('aria-current', 'location')
  expect(screen.getByRole('button', { name: '天猫' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('heading', { name: '销售额趋势' })).toBeInTheDocument()
  const revenue = getReport(30, '天猫').totals.revenue.toLocaleString('zh-CN')
  expect(screen.getByRole('status')).toHaveTextContent(`¥${revenue}`)
  fireEvent.click(screen.getByRole('button', { name: '渠道筛选' }))
  expect(screen.queryByRole('button', { name: '天猫' })).toBeNull()
  expect(screen.getByRole('status')).toHaveTextContent('天猫')
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
  expect(screen.queryByRole('dialog')).toBeNull()
})

function forma(key: RefKey, compact = false, config = DEFAULT_CONFIG) {
  return <Specimen entry={entry(key, 'forma')} sample={{ project: 'forma', config, presetId: 'neutral' }} compact={compact} />
}

it('isolates a working FORMA hero with both finish selection and action, never the device or studio UI', () => {
  const { container } = render(forma('hero', false, { ...DEFAULT_CONFIG, primaryColor: '#135924', deviceFrame: 'iphone' }))
  expect(container.querySelector('.product-header, .product-details, .device-frame, [data-preview-element]')).toBeNull()
  expect(container.querySelector<HTMLElement>('.forma')!.style.getPropertyValue('--product-accent')).toBe('#135924')
  expect(screen.getByRole('heading', { name: /让每一程/ })).toBeVisible()
  fireEvent.click(screen.getByLabelText('陶土红'))
  expect(screen.getByRole('img')).toHaveAccessibleName(/陶土红/)
  fireEvent.click(screen.getByRole('button', { name: '探索静听一号' }))
  expect(screen.getByRole('dialog')).toHaveTextContent('降噪')
})

it.each([
  ['visual', 'img'], ['content', 'heading'], ['action', 'button'], ['details', 'features'],
] as const)('isolates FORMA %s, including only the requested product region', (key, region) => {
  const { container } = render(forma(key))
  expect(container.querySelector('.product-header, .device-frame')).toBeNull()
  expect(Boolean(screen.queryByRole('img'))).toBe(region === 'img')
  expect(Boolean(screen.queryByText(/为日常通勤/))).toBe(region === 'heading')
  expect(Boolean(screen.queryByRole('button', { name: '探索静听一号' }))).toBe(region === 'button')
  expect(container.querySelectorAll('.detail-cell')).toHaveLength(region === 'features' ? 3 : 0)
})

it('keeps the miniature gallery unfocusable and gradients local, even beside a live chart', () => {
  const keys: RefKey[] = ['trend', 'channels', 'metrics', 'orders', 'navigation', 'drawer', 'palette', 'linkage']
  const products: RefKey[] = ['hero', 'content', 'visual', 'action', 'details']
  const { container } = render(<>
    <div aria-hidden="true" data-testid="gallery">
      {keys.map(key => <div key={key}>{atlas(key, true)}</div>)}
      {products.map(key => <div key={key}>{forma(key, true)}</div>)}
    </div>
    {atlas('trend')}
  </>)
  const gallery = screen.getByTestId('gallery')
  expect(gallery.querySelector('button, a, input, select, [tabindex], dialog, [role="slider"]')).toBeNull()
  expect(gallery.querySelector('[data-preview-element], [data-atlas-target]')).toBeNull()
  expect(gallery.querySelectorAll('[data-piece]')).toHaveLength(keys.length + products.length)
  const ids = [...container.querySelectorAll('svg [id]')].map(node => node.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const node of container.querySelectorAll<SVGElement>('svg [fill^="url(#"]')) {
    const id = node.getAttribute('fill')!.slice(5, -1)
    expect(node.closest('svg')!.querySelector(`[id="${id}"]`)).toBeInTheDocument()
  }
  expect(gallery.querySelector('[data-piece="linkage"] [role="tooltip"]')).toBeNull()
})
