import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Magnifier } from '../projects/atlas/ChartBench'
import { Trend } from '../projects/atlas/DashboardCharts'
import { getReport } from '../projects/atlas/data'
import { DEFAULT_ATLAS, presets } from '../projects/atlas/model'
import { atlasBrief } from './atlas-brief'
import { describe, entries, parseRef, refHash } from './catalog'
import ReferenceLibrary from './ReferenceLibrary'

it.each([
  ['precision', 16, 16, '3.4% 减 1.75px'],
  ['obsidian', 17, 22, '3.4%，'],
  ['editorial', 18, 27, '3.4% 加 2.1px'],
] as const)('describes %s title and panel padding by specimen width, but ticks by chart content width', (theme, title, pad, narrow) => {
  const config = { ...DEFAULT_ATLAS, ...presets[theme].settings }
  for (const key of ['trend', 'linkage'] as const) {
    const { specs } = atlasBrief(key, config)
    expect(specs.标题).toContain(`宽屏 ${title}px`)
    expect(specs.标题).toMatch(/画布宽度小于 625px.*16px/)
    expect(specs.面板内距).toContain(`宽屏 ${pad}px`)
    expect(specs.面板内距).toMatch(/画布宽度小于 525px.*3\.4%.*10px.*18px/)
    expect(specs.面板内距).toContain(narrow)
    expect(specs.日期刻度).toMatch(/7 个.*面板内容宽度小于 485px.*4 个.*首尾/)
  }
})

it('names Monotone X and explains its effect only for the smooth trace', () => {
  expect(atlasBrief('trend', DEFAULT_ATLAS).specs.主线).toMatch(/平滑.*Monotone X.*不引入新峰谷/i)
  for (const curve of ['linear', 'step'] as const) {
    expect(atlasBrief('trend', { ...DEFAULT_ATLAS, curve }).specs.主线).not.toMatch(/Monotone X|峰谷/i)
  }
})

it('lets the inline switch request a comparison edit without overriding the shared chart setting', () => {
  const onCompareChange = vi.fn()
  const report = getReport(30, 'all')
  const chart = (compare: boolean) => <Trend config={{ ...DEFAULT_ATLAS, compare }} report={report}
    metric="revenue" interactive mark={() => undefined} day={null} onDay={() => {}} onCompareChange={onCompareChange} />
  const { rerender } = render(chart(true))
  const toggle = screen.getByRole('button', { name: '对比上期' })
  fireEvent.click(toggle)
  expect(onCompareChange).toHaveBeenCalledWith(false)
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  rerender(chart(false))
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByRole('slider')).not.toHaveAttribute('aria-valuetext', expect.stringContaining('上期'))
  fireEvent.click(toggle)
  expect(onCompareChange).toHaveBeenLastCalledWith(true)
})

it('reports comparison visibility in the palette handoff without changing its color-only prompt', () => {
  const entry = entries.find(item => item.key === 'palette')!
  const brief = (compare: boolean) => describe(entry, { project: 'atlas', config: { ...DEFAULT_ATLAS, compare } })
  const shown = brief(true)
  const hidden = brief(false)
  expect(shown.specs.上期对比).toMatch(/默认显示/)
  expect(hidden.markdown).toContain('上期对比 默认隐藏')
  expect(hidden.palettePrompt).toBe(shown.palettePrompt)
})

it.each(['trend', 'linkage', 'palette'])('syncs the %s inline switch with the reference link, specs and export', key => {
  const entry = entries.find(item => item.key === key)!
  const hash = refHash(entry)
  history.replaceState(null, '', hash)
  const { container } = render(<ReferenceLibrary hash={hash} />)
  const toggle = screen.getByRole('button', { name: '对比上期' })
  fireEvent.click(toggle)
  expect(container.querySelector('.at-plot path[stroke-dasharray]')).toBeNull()
  const { sample } = parseRef(location.hash)!
  expect(JSON.parse(describe(entry, sample).json).config.compare).toBe(false)
  expect(screen.getByRole('region', { name: '规格' })).toHaveTextContent('默认隐藏')
  expect(screen.getByRole('region', { name: '提示词预览' })).toHaveTextContent('上期对比 默认隐藏')
  const control = key === 'palette' ? toggle : screen.getByLabelText('默认对比上期')
  if (key !== 'palette') expect(control).not.toBeChecked()
  fireEvent.click(control)
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(location.hash).toBe(hash)
})

it('moves the dashboard selection marker in the magnifier without changing the trace', () => {
  const { container, rerender } = render(<Magnifier config={DEFAULT_ATLAS} selected="trend" onSelect={() => {}} />)
  const trace = () => container.querySelector('[data-atlas-trace]')!.getAttribute('d')
  const original = trace()
  for (const selected of ['trend', 'grid', 'curve'] as const) {
    rerender(<Magnifier config={DEFAULT_ATLAS} selected={selected} onSelect={() => {}} />)
    const active = container.querySelectorAll('[data-atlas-active="true"]')
    expect(active).toHaveLength(1)
    expect(active[0]).toHaveAttribute('data-atlas-target', selected)
    expect(active[0]).toHaveAttribute('aria-pressed', 'true')
    expect(trace()).toBe(original)
  }
})
