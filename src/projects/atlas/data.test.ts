import { describe, expect, it } from 'vitest'
import { CHANNELS, getReport, type DailyPoint, type Order } from './data'

function expectPaidTotals(point: DailyPoint, rows: Order[]) {
  const paid = rows.filter(row => row.status !== '已退款')
  const revenue = paid.reduce((sum, row) => sum + row.amount, 0)
  expect(point).toMatchObject({
    orders: paid.length, revenue, customers: new Set(paid.map(row => row.customer)).size,
    average: paid.length ? revenue / paid.length : 0,
  })
}

describe('栖物研究所 · 示例账期', () => {
  it.each([
    [7, '2026-06-17', '2026-06-23', '2026-06-24'],
    [30, '2026-05-02', '2026-05-31', '2026-06-01'],
    [90, '2026-01-02', '2026-04-01', '2026-04-02'],
  ] as const)('covers two adjacent %i-day blocks including both endpoints', (period, first, end, start) => {
    const report = getReport(period, 'all')
    const dates = [...report.previous, ...report.current].map(point => point.date)
    expect(report.current).toHaveLength(period)
    expect(report.previous).toHaveLength(period)
    expect(new Set(dates).size).toBe(period * 2)
    expect(dates).toEqual([...dates].sort())
    expect([dates[0], dates[period - 1], dates[period], dates.at(-1)])
      .toEqual([first, end, start, '2026-06-30'])
    expect(report.previousTotals.date).toBe(end)
    expect(report.totals.date).toBe('2026-06-30')
  })

  it('reflects the mid-year sale in real orders, including its effect on average spend', () => {
    const june = getReport(30, 'all')
    const peak = june.current.reduce((max, point) => point.revenue > max.revenue ? point : max)
    expect(peak.date).toBe('2026-06-18')
    expect(june.totals.revenue).toBeGreaterThan(june.previousTotals.revenue)
    expect(june.totals.average).toBeLessThan(june.previousTotals.average)
    expect(getReport(7, 'all').orders).toEqual(june.orders.filter(row => row.date >= '2026-06-24'))
    expect(getReport(90, '线下门店').previous).toContainEqual({
      date: '2026-02-17', revenue: 0, orders: 0, average: 0, customers: 0,
    })
  })

  it.each([7, 30, 90] as const)('reconciles each day, customer and channel for %i days', period => {
    const all = getReport(period, 'all')
    const ids = all.orders.map(order => order.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual([...ids].sort().reverse())
    expect(all.orders.some(order => order.status === '已退款')).toBe(true)
    expect(all.orders.every(order => order.customer && order.product && order.amount > 0)).toBe(true)
    expect(all.totals.orders).toBeGreaterThan(all.totals.customers)
    expect(all.channels.map(item => item.channel)).toEqual(['官网', '天猫', '小红书', '线下门店'])
    expect(all.channels.reduce((sum, item) => sum + item.revenue, 0)).toBe(all.totals.revenue)

    for (const channel of ['all', ...CHANNELS] as const) {
      const report = getReport(period, channel)
      if (channel !== 'all') {
        expect(report.orders).toEqual(all.orders.filter(order => order.channel === channel))
        expect(report.channels).toEqual(all.channels)
        expect(report.channels).toContainEqual({ channel, revenue: report.totals.revenue })
      }
      expectPaidTotals(report.totals, report.orders)
      for (const point of report.current) {
        expectPaidTotals(point, report.orders.filter(row => row.date === point.date))
      }
      for (const [points, totals] of [[report.current, report.totals], [report.previous, report.previousTotals]] as const) {
        expect(points.reduce((sum, point) => sum + point.revenue, 0)).toBe(totals.revenue)
        expect(points.reduce((sum, point) => sum + point.orders, 0)).toBe(totals.orders)
        expect(totals.average).toBe(totals.revenue / totals.orders)
        expect(points.reduce((sum, point) => sum + point.customers, 0)).toBeGreaterThanOrEqual(totals.customers)
      }
    }
  })
})
