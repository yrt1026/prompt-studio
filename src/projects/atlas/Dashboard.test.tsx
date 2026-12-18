import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Dashboard from './Dashboard'
import { DEFAULT_ATLAS } from './model'
import { CHANNELS, getReport } from './data'

describe('ATLAS 经营概览', () => {
  it('uses the same channel and date range for KPI totals and the trend', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    expect(screen.getByRole('heading', { name: '经营概览' })).toBeVisible()
    expect(screen.getByText('示例数据')).toBeVisible()
    const total = () => screen.getByRole('button', { name: /查看销售额趋势/ })
    const revenue = (amount: number) => Math.round(amount).toLocaleString('zh-CN')
    expect(total()).toHaveTextContent(revenue(getReport(30, 'all').totals.revenue))
    fireEvent.change(screen.getByLabelText('统计周期'), { target: { value: '7' } })
    fireEvent.change(screen.getByLabelText('销售渠道'), { target: { value: CHANNELS[1] } })
    const report = getReport(7, CHANNELS[1])
    expect(total()).toHaveTextContent(revenue(report.totals.revenue))
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuemax', '7')
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', expect.stringContaining(report.current[6].date))
  })

  it('lets a probe inspect both dates; changing the KPI does not change the order day', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    const { current, previous } = getReport(30, 'all')
    const plot = screen.getByRole('slider')
    fireEvent.keyDown(plot, { key: 'ArrowLeft' })
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent(current[28].date.slice(5).replace('-', '/'))
    expect(tip).toHaveTextContent(previous[28].date.slice(5).replace('-', '/'))
    const clear = () => screen.queryByRole('button', { name: '取消按日筛选' })
    expect(clear()).toBeNull()
    fireEvent.keyDown(plot, { key: 'Enter' })
    const detail = screen.getByRole('button', { name: /查看当天订单/ })
    expect(detail).toHaveTextContent('06/29')
    fireEvent.click(screen.getByRole('button', { name: /查看订单量趋势/ }))
    expect(screen.getByRole('heading', { name: '订单量趋势' })).toBeVisible()
    expect(detail).toHaveTextContent('06/29')
    fireEvent.click(clear()!)
    expect(clear()).toBeNull()
    fireEvent.click(plot)
    expect(clear()).toBeVisible()
    fireEvent.change(screen.getByLabelText('统计周期'), { target: { value: '90' } })
    expect(clear()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '对比上期' }))
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'Home' })
    expect(screen.getByRole('tooltip')).not.toHaveTextContent('上期')
  })

  it('uses the full-period distribution as a reversible channel selector', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    const legend = screen.getByRole('group', { name: '按销售渠道筛选' })
    const entry = within(legend).getByRole('button', { name: /小红书/ })
    const distribution = legend.textContent
    fireEvent.click(entry)
    expect(screen.getByLabelText('销售渠道')).toHaveValue('小红书')
    expect(entry).toHaveAttribute('aria-pressed', 'true')
    expect(legend).toHaveTextContent(distribution!)
    fireEvent.click(entry)
    expect(screen.getByLabelText('销售渠道')).toHaveValue('all')
  })

  it('exposes each target only in the inspector, never dispatching a product action', () => {
    const select = vi.fn()
    const { container, rerender } = render(<Dashboard config={DEFAULT_ATLAS} onSelect={select} selected="status" />)
    const targets = [...container.querySelectorAll<HTMLElement>('[data-atlas-target]')]
    expect(targets.map(t => t.dataset.atlasTarget).sort()).toEqual([
      'navigation', 'metrics', 'sparkline', 'trend', 'curve', 'grid', 'channels', 'ring', 'orders', 'row', 'status',
    ].sort())
    expect(container.querySelectorAll('[data-atlas-active="true"]')).toHaveLength(1)
    expect(container.querySelector('[data-atlas-active="true"]')).toHaveAttribute('data-atlas-target', 'status')
    for (const target of targets) {
      expect(target).toHaveAttribute('tabindex', '0')
      fireEvent.click(target)
      fireEvent.keyDown(target, { key: ' ' })
      fireEvent.keyDown(target, { key: 'Enter' })
      expect(select).toHaveBeenLastCalledWith(target.dataset.atlasTarget)
    }
    expect(select).toHaveBeenCalledTimes(33)
    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    expect(screen.queryByRole('dialog')).toBeNull()
    rerender(<Dashboard config={DEFAULT_ATLAS} readOnly />)
    expect(container.querySelector('[data-atlas-target], [tabindex="0"], button, input, select, [role="button"]')).toBeNull()
    rerender(<Dashboard config={DEFAULT_ATLAS} />)
    expect(container.querySelector('[data-atlas-target]')).toBeNull()
  })

  it('searches the active report via keyboard without navigating the host', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    const originalURL = window.location.href
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const dialog = within(screen.getByRole('dialog', { name: '搜索与跳转' }))
    const box = dialog.getByRole('searchbox')
    fireEvent.change(box, { target: { value: 'no-such-order-123' } })
    expect(dialog.getByText('未找到匹配订单')).toBeVisible()
    const order = getReport(30, 'all').orders[0]
    fireEvent.change(box, { target: { value: order.id.toLowerCase() } })
    expect(dialog.getByText(order.id)).toBeVisible()
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    const nav = within(screen.getByRole('navigation', { name: '经营导航' }))
    fireEvent.click(nav.getByRole('button', { name: '订单明细' }))
    expect(nav.getByRole('button', { name: '订单明细' })).toHaveAttribute('aria-current', 'location')
    fireEvent.click(nav.getByRole('button', { name: '官网' }))
    expect(screen.getByLabelText('销售渠道')).toHaveValue('官网')
    fireEvent.click(nav.getByRole('button', { name: '数据口径' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('退款')
    expect(window.location.href).toBe(originalURL)
  })

  it.each([['Linux x86_64', 'Ctrl K'], ['Win32', 'Ctrl K'], ['MacIntel', '⌘ K']])('shows the search shortcut for %s', (platform, shortcut) => {
    const current = vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
    try {
      render(<Dashboard config={DEFAULT_ATLAS} />)
      for (const button of screen.getAllByLabelText('搜索与跳转')) {
        expect(button).toHaveTextContent(shortcut)
        expect(button).toHaveAttribute('title', `搜索与跳转（${shortcut}）`)
      }
    } finally {
      current.mockRestore()
    }
  })

  it('focuses and scrolls after either sheet closes, including repeat jumps but not Escape', () => {
    const { container } = render(<Dashboard config={DEFAULT_ATLAS} />)
    const target = container.querySelector<HTMLElement>('[data-section="orders"]')!
    // jsdom does not make the background inert like a native modal does.
    const visits: string[] = []
    const record = (action: string) => visits.push(container.querySelector('dialog[open]') ? 'blocked' : action)
    target.addEventListener('focus', () => record('focus'))
    target.scrollIntoView = () => record('scroll')
    const palette = () => fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const menu = () => fireEvent.click(screen.getByLabelText('打开经营导航'))
    for (const open of [palette, menu]) {
      open()
      const option = within(screen.getByRole('dialog')).getByText('订单明细')
      option.focus()
      fireEvent.click(option)
      expect(target).toHaveFocus()
      expect(visits.splice(0)).toEqual(['focus', 'scroll'])
    }
    palette()
    fireEvent.keyDown(screen.getByLabelText('搜索当前报表订单'), { key: 'Escape' })
    expect(visits).toEqual([])
    fireEvent.click(within(screen.getByRole('navigation')).getByText('订单明细'))
    expect(visits).toEqual(['focus', 'scroll'])
    expect(target).toHaveFocus()
  })

  it('resets status on every palette transfer, not when typing in the ledger', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    const id = 'QW-113307'
    const status = () => screen.getByLabelText('订单状态')
    const search = () => screen.getByLabelText('搜索订单')
    function transfer() {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
      fireEvent.change(screen.getByLabelText('搜索当前报表订单'), { target: { value: id } })
      fireEvent.click(screen.getByText('在订单明细中搜索'))
      expect(status()).toHaveValue('')
      expect(search()).toHaveValue(id)
      expect(screen.getByLabelText(`查看订单 ${id}`)).toBeVisible()
    }
    fireEvent.change(status(), { target: { value: '已退款' } })
    transfer()
    fireEvent.change(status(), { target: { value: '已退款' } })
    fireEvent.change(search(), { target: { value: 'QW' } })
    fireEvent.change(search(), { target: { value: id } })
    expect(status()).toHaveValue('已退款')
    expect(screen.getByText('没有符合条件的订单')).toBeVisible()
    transfer()
  })

  it.each([['channel', '官网'], ['date', '2026-06-18']] as const)('transfers all %s matches across day filters', (field, value) => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    const matches = getReport(30, 'all').orders.filter(order => order[field] === value)
    fireEvent.click(screen.getByRole('slider'))
    expect(screen.getByLabelText('取消日期筛选')).toBeVisible()
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByRole('searchbox'), { target: { value: ` ${value} ` } })
    expect(dialog.getByRole('status')).toHaveTextContent(`匹配 ${matches.length} 笔`)
    fireEvent.click(dialog.getByText('在订单明细中搜索'))
    expect(screen.queryByLabelText('取消日期筛选')).toBeNull()
    expect(screen.getByLabelText('搜索订单')).toHaveValue(value)
    expect(screen.getByText(new RegExp(`^${matches.length} 笔`))).toBeVisible()
    expect(screen.getByLabelText(`查看订单 ${matches[0].id}`)).toBeVisible()
  })

  it('exports only the selected report’s actual daily series', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    fireEvent.change(screen.getByLabelText('统计周期'), { target: { value: '7' } })
    fireEvent.change(screen.getByLabelText('销售渠道'), { target: { value: '天猫' } })
    const link = screen.getByRole('link', { name: '导出每日指标 CSV' })
    expect(link.getAttribute('download')).toContain('天猫')
    const rows = decodeURIComponent(link.getAttribute('href')!.split(',')[1]).trim().split(/\r?\n/)
    expect(rows.slice(1)).toEqual(getReport(7, '天猫').current.map(p =>
      [p.date, '天猫', p.revenue, p.orders, p.average.toFixed(2), p.customers].join(',')))
  })

  it('offers precise day stepping even when the mobile plot has ninety points', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    fireEvent.change(screen.getByLabelText('统计周期'), { target: { value: '90' } })
    fireEvent.click(screen.getByRole('slider'))
    const next = screen.getByRole('button', { name: '后一天' })
    expect(next).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: '前一天' }))
    expect(screen.getByRole('button', { name: /查看当天订单/ })).toHaveTextContent('06/29')
    expect(screen.getByRole('tooltip')).toHaveTextContent('06/29')
    fireEvent.click(next)
    expect(screen.getByRole('button', { name: /查看当天订单/ })).toHaveTextContent('06/30')
    fireEvent.click(screen.getByRole('slider'))
    expect(screen.queryByRole('button', { name: /查看当天订单/ })).toBeNull()
  })

  it('makes the selected trend distinct from the day filter and exposes the comparison text', () => {
    render(<Dashboard config={DEFAULT_ATLAS} />)
    const button = screen.getByRole('button', { name: /查看购买人数趋势/ })
    fireEvent.click(button)
    expect(button).toHaveAccessibleName(/较上期/)
    expect(button).toHaveTextContent('趋势')
    expect(screen.queryByRole('button', { name: '取消按日筛选' })).toBeNull()
  })

  it('keeps side-by-side gradients local and avoids promising order interaction in samples', () => {
    const { container } = render(<>
      <Dashboard config={DEFAULT_ATLAS} readOnly />
      <Dashboard config={{ ...DEFAULT_ATLAS, grid: 'off', curve: 'step', compare: false, fill: 0 }} onSelect={() => {}} />
    </>)
    const gradients = [...container.querySelectorAll('linearGradient')]
    expect(gradients).toHaveLength(10)
    expect(new Set(gradients.map(node => node.id)).size).toBe(10)
    for (const gradient of gradients) {
      expect(gradient.closest('svg')!.querySelector(`[fill="url(#${gradient.id})"]`)).not.toBeNull()
    }
    expect(container.querySelector('[data-atlas-target="curve"] line')).toBeNull()
    expect(screen.queryAllByText('点击图表按日筛选订单')).toHaveLength(0)
  })
})
