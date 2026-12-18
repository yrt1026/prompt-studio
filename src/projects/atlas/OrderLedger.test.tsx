import { useState, type ComponentProps } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getReport } from './data'
import type { AtlasConfig } from './model'
import OrderLedger from './OrderLedger'

const config: AtlasConfig = {
  theme: 'obsidian', accent: '#60e5bb', radius: 16, density: 'regular', fontSize: 14,
  headingSize: 28, metricSize: 30, navWidth: 208, sparkWidth: 2, lineWidth: 3, curve: 'smooth',
  fill: 24, grid: 'dashed', compare: true, ringWidth: 18, rowHeight: 52, striped: false,
  status: 'dot', trendRadius: null, trendAccent: null,
}
const { orders } = getReport(30, 'all')

function Preview({ initialDay = null, ...props }: Partial<ComponentProps<typeof OrderLedger>> & { initialDay?: string | null }) {
  const [day, setDay] = useState(initialDay)
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState<string | null>(null)
  return (
    <OrderLedger config={config} inspect={false} readOnly={false} orders={orders}
      day={day} onClearDay={() => setDay(null)} query={query} onQueryChange={setQuery}
      openOrderId={order} onOpenOrder={setOrder} onCloseOrder={() => setOrder(null)} {...props} />
  )
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

describe('订单明细', () => {
  it('opens a row from its whole touch surface or keyboard button and closes on cancel', () => {
    render(<Preview />)
    const order = orders[0]
    fireEvent.click(screen.getAllByText(order.product)[0])
    expect(screen.queryByRole('dialog', { name: '订单详情' })).toBeInTheDocument()
    expect(button(`查看订单 ${order.id}`)).toHaveAttribute('aria-expanded', 'true')
    const dialog = screen.getByRole('dialog')
    for (const field of [order.id, order.product, order.status, order.channel, order.customer, order.date]) {
      expect(dialog).toHaveTextContent(field)
    }
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button(`查看订单 ${order.id}`)).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button(`查看订单 ${order.id}`))
    fireEvent.click(button('关闭订单详情'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('qualifies the count when the ledger includes refunds, but not on paid-only results', () => {
    render(<Preview />)
    const count = screen.getByText(new RegExp(`^${orders.length.toLocaleString('zh-CN')} 笔`))
    expect(count).toHaveTextContent('含退款')
    fireEvent.change(screen.getByLabelText('订单状态'), { target: { value: '已完成' } })
    expect(count).not.toHaveTextContent('含退款')
  })

  it('does not carry hidden status or page controls into a static panel', () => {
    const { rerender } = render(<Preview />)
    fireEvent.change(screen.getByRole('combobox', { name: '订单状态' }), { target: { value: '已退款' } })
    fireEvent.click(button('下一页'))
    rerender(<Preview readOnly />)
    expect(rows()[0]).toHaveTextContent(orders[0].id)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('uses the full report for a command result and accounts for a refund exactly once', () => {
    const refund = orders.find(row => row.date !== '2026-06-30' && row.status === '已退款')!
    render(<Preview day="2026-06-30" query="无匹配" openOrderId={refund.id} />)
    expect(screen.queryByRole('dialog')).toBeInTheDocument()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(refund.id)
    expect(dialog).toHaveTextContent(`−¥${refund.amount.toLocaleString('zh-CN')}`)
    expect(dialog).toHaveTextContent('计入销售额¥0')
  })

  it('sorts the full result set and starts at page one after each scope change', () => {
    const { rerender, container } = render(<Preview />)
    expect(container.querySelector('[data-atlas-target]')).toBeNull()
    const pageLength = rows().length
    expect(button('上一页')).toBeDisabled()
    fireEvent.click(button('下一页'))
    expect(rows()[0]).toHaveTextContent(orders[pageLength].id)
    fireEvent.click(button('按订单金额排序'))
    expect(rows()[0]).toHaveTextContent(`¥${Math.max(...orders.map(order => order.amount)).toLocaleString('zh-CN')}`)
    expect(button('上一页')).toBeDisabled()
    fireEvent.click(button('按订单金额排序'))
    expect(rows()[0]).toHaveTextContent(`¥${Math.min(...orders.map(order => order.amount))}`)
    fireEvent.click(button('按下单日期排序'))
    fireEvent.click(button('按下单日期排序'))
    expect(rows()[0]).toHaveTextContent(orders.at(-1)!.id)
    fireEvent.click(button('末页'))
    expect(button('下一页')).toBeDisabled()
    const page = screen.getByLabelText('订单页码')
    fireEvent.change(page, { target: { value: '2' } })
    fireEvent.blur(page)
    expect(rows()[0]).toHaveTextContent(orders.at(-1 - pageLength)!.id)
    fireEvent.change(screen.getByRole('combobox', { name: '订单状态' }), { target: { value: '已退款' } })
    expect(button('上一页')).toBeDisabled()
    expect(rows().every(row => row.textContent?.includes('已退款'))).toBe(true)
    fireEvent.click(button('末页'))
    rerender(<Preview orders={getReport(7, '官网').orders} />)
    expect(button('上一页')).toBeDisabled()
    expect(screen.getByRole('combobox', { name: '订单状态' })).toHaveValue('')
    expect(rows()[0]).toHaveTextContent(getReport(7, '官网').orders[0].id)
  })

  it('intersects day, status and search, and clears all three from an empty state', () => {
    const order = orders.find(row => row.date === '2026-06-18' && row.status === '已完成')!
    render(<Preview initialDay={order.date} />)
    const input = screen.getByRole('searchbox', { name: '搜索订单' })
    const filter = screen.getByRole('combobox', { name: '订单状态' })
    expect(rows().every(row => row.textContent?.includes(order.date))).toBe(true)
    fireEvent.change(filter, { target: { value: '已完成' } })
    for (const value of [order.product, order.customer, ` ${order.id.toLowerCase()} `]) {
      fireEvent.change(input, { target: { value } })
      expect(rows()[0]).toHaveTextContent(order.id)
    }
    expect(rows()).toHaveLength(1)
    fireEvent.change(filter, { target: { value: '已退款' } })
    expect(screen.getByText('没有符合条件的订单')).toBeVisible()
    fireEvent.click(button('清除筛选'))
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByRole('combobox', { name: '订单状态' })).toHaveValue('')
    expect(rows()[0]).toHaveTextContent(orders[0].id)
  })

  it('exposes just the two delegated targets in inspection and no controls in a reference panel', () => {
    const { container, rerender } = render(<Preview inspect />)
    const targets = [...container.querySelectorAll('[data-atlas-target]')]
    expect(targets.map(node => node.getAttribute('data-atlas-target'))).toEqual(['row', 'status'])
    expect(targets[0]).toHaveTextContent(orders[0].id)
    expect(targets[1]).toHaveTextContent(orders[0].status)
    expect(screen.getAllByRole('button')).toEqual(targets)
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(2)
    expect(container.querySelector('button, a, input, select')).toBeNull()
    fireEvent.click(targets[1])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    rerender(<Preview readOnly openOrderId={orders[0].id} />)
    expect(rows()[0]).toHaveTextContent(orders[0].product)
    expect(container.querySelector('[data-atlas-target], [tabindex], [role="button"], button, a, input, select, dialog')).toBeNull()
  })
})
