import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { defaultSample, describe, entries, parseRef, refHash } from './catalog'
import ReferenceLibrary from './ReferenceLibrary'

it('leads with the precision trend and gives every real miniature exactly one canonical link', () => {
  render(<ReferenceLibrary hash="#references" />)
  const cards = screen.getAllByRole('article')
  expect(cards).toHaveLength(entries.length)
  expect(cards[0].querySelector('[inert][aria-hidden="true"] [data-atlas-trace]')).toBeInTheDocument()
  expect(cards[0]).toHaveTextContent('精密白')
  expect(within(cards[0]).getByRole('link')).toHaveAttribute('href', '#ref/PS-ATLAS-CHART-001/v1')
  const hrefs = cards.map(card => within(card).getByRole('link').getAttribute('href'))
  expect(hrefs.sort()).toEqual(entries.map(entry => refHash(entry)).sort())
})

it('combines tag or ID searches with project and type, and clears the empty state', () => {
  render(<ReferenceLibrary hash="#references" />)
  const search = screen.getByRole('searchbox', { name: '搜索参考' })
  const type = screen.getByRole('combobox', { name: '参考类型' })
  const query = (value: string) => fireEvent.change(search, { target: { value } })
  query('  ps-atlas-chart-001 ')
  expect(screen.getAllByRole('article')).toHaveLength(1)
  expect(screen.getByRole('article')).toHaveTextContent(entries[0].title)
  query('精密白 折线图')
  expect(screen.getByRole('article')).toHaveTextContent(entries[0].title)
  query('')
  fireEvent.change(type, { target: { value: '交互' } })
  fireEvent.click(screen.getByRole('button', { name: 'FORMA' }))
  expect(screen.getByRole('article')).toHaveTextContent(entries.find(item => item.key === 'action')!.title)
  expect(screen.getByRole('status')).toHaveTextContent('1 条')
  query('KPI')
  expect(screen.queryByRole('article')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '清除筛选' }))
  expect(screen.getAllByRole('article')).toHaveLength(entries.length)
  expect(search).toHaveFocus()
})

it('opens a working sample with source and restores the filtered shelf on return', () => {
  const { rerender } = render(<ReferenceLibrary hash="#references" />)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '折线图' } })
  const first = entries[0]
  const link = screen.getByRole('link', { name: first.title })
  fireEvent.click(link)
  rerender(<ReferenceLibrary hash={link.getAttribute('href')!} />)
  expect(screen.queryByText(first.id)).toBeInTheDocument()
  expect(screen.getByText('v1')).toBeVisible()
  expect(screen.getByRole('heading', { name: first.title })).toHaveFocus()
  expect(screen.getByRole('slider', { name: /销售额逐日数据/ })).toBeVisible()
  expect(screen.getByRole('link', { name: /ATLAS.*本机设置/ })).toHaveAttribute('href', '#atlas/map')
  rerender(<ReferenceLibrary hash="#references" />)
  expect(screen.getByRole('searchbox')).toHaveValue('折线图')
  expect(screen.getByRole('link', { name: first.title })).toHaveFocus()
})

it('edits the actual precision chart, its resolved brief and the same history entry', () => {
  const entry = entries[0]
  const path = refHash(entry)
  history.replaceState(null, '', path)
  const length = history.length
  const { container } = render(<ReferenceLibrary hash={path} />)
  const control = (name: string) => screen.getByLabelText(name)
  const set = (name: string, value: string) => fireEvent.change(control(name), { target: { value } })
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  expect(screen.queryByLabelText('曲线线宽')).toBeVisible()
  click('曜石黑')
  expect(container.querySelector('[data-theme="obsidian"]')).toBeVisible()
  set('主色十六进制', '#aa')
  expect(control('主色十六进制')).toHaveAttribute('aria-invalid', 'true')
  set('主色十六进制', '#af40ef')
  set('曲线线宽', '5')
  set('趋势圆角', '21')
  set('填充峰值', '31')
  click('阶梯')
  click('隐藏')
  fireEvent.click(control('默认对比上期'))
  expect(container.querySelector('[data-atlas-trace]')).toHaveAttribute('stroke-width', '5')
  expect(container.querySelector('.at-plot stop')).toHaveAttribute('stop-opacity', '0.31')
  expect(container.querySelector('.at-plot line')).toBeNull()
  const { sample } = parseRef(location.hash)!
  expect(sample.config).toMatchObject({ theme: 'obsidian', trendAccent: '#af40ef', trendRadius: 21,
    fill: 31, lineWidth: 5, curve: 'step', grid: 'off', compare: false })
  expect(history.length).toBe(length)
  const brief = describe(entry, sample)
  const specs = screen.getByRole('region', { name: '规格' })
  const colors = screen.getByRole('region', { name: '配色' })
  for (const value of Object.values(brief.specs)) expect(specs).toHaveTextContent(value)
  for (const color of Object.values(brief.colors)) expect(colors).toHaveTextContent(color)
  click('恢复默认')
  expect(location.hash).toBe(path)
  expect(parseRef(location.hash)?.sample).toEqual(defaultSample(entry))
  expect(container.querySelector('[data-theme="precision"]')).toBeVisible()
})

it('exposes dials for the selected element only, across both source projects', () => {
  const { rerender } = render(<ReferenceLibrary hash="#references" />)
  for (const [key, label, value, property] of [
    ['channels', '环带宽度', 29, 'ringWidth'], ['metrics', '微图线宽', 4, 'sparkWidth'],
    ['orders', '最小行高', 60, 'rowHeight'], ['drawer', '基础字号', 16, 'fontSize'],
    ['palette', '填充峰值', 18, 'fill'], ['navigation', '展开宽度', 228, 'navWidth'],
    ['linkage', '趋势圆角', 17, 'trendRadius'], ['hero', '标题字号', 44, 'titleSize'],
    ['content', '正文字号', 21, 'bodySize'], ['visual', '圆角', 20, 'cornerRadius'],
    ['action', '圆角', 10, 'cornerRadius'],
  ] as const) {
    const entry = entries.find(item => item.key === key)!
    rerender(<ReferenceLibrary hash={refHash(entry)} />)
    const controls = within(screen.getByRole('region', { name: '调整样例' }))
    const slider = controls.queryByRole('slider', { name: label })
    expect(slider, key).toBeVisible()
    fireEvent.change(slider!, { target: { value: String(value) } })
    expect(parseRef(location.hash)).toMatchObject({ entry, sample: { config: { [property]: value } } })
    if (key !== 'linkage') expect(controls.queryByText('曲线线宽')).toBeNull()
    if (key === 'visual') expect(controls.queryByLabelText('主色十六进制')).toBeNull()
  }
  const details = entries.find(item => item.key === 'details')!
  rerender(<ReferenceLibrary hash={refHash(details)} />)
  fireEvent.click(screen.getByRole('button', { name: '暗色技术' }))
  fireEvent.click(screen.getByRole('button', { name: '宽松' }))
  expect(parseRef(location.hash)).toMatchObject({ entry: details, sample: { presetId: 'technical', config: { density: 'airy' } } })
})
