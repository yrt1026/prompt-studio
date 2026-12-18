import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { initial } from './history'
import { parts, targets } from './prompts'
import type { AtlasTarget } from './model'
import Dashboard from './Dashboard'
import { Plate } from './Plate'

function Example() {
  const [selected, onSelect] = useState<AtlasTarget>('trend')
  return (
    <Plate design={initial.present} selected={selected} onSelect={onSelect}>
      {targets.map(id => <button key={id} data-atlas-target={id} onClick={() => onSelect(id)} aria-pressed={selected === id}>{id}</button>)}
    </Plate>
  )
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('shows a read-only detail cut from the current design, keeping a single set of focus targets', () => {
  const config = { ...initial.present.config, lineWidth: 5, curve: 'linear' as const }
  const focus = { selected: 'curve' as const, onSelect: vi.fn() }
  const { container } = render(<Plate design={{ config, edits: {} }} {...focus}>
    <Dashboard config={config} {...focus} />
  </Plate>)
  const detail = container.querySelector('.atw-detail')
  expect(detail).toHaveAttribute('inert')
  expect(detail?.querySelector('.at-plot path[data-atlas-trace]')).toHaveAttribute('stroke-width', '5')
  expect(detail?.querySelector('button, [tabindex]')).toBeNull()
  expect(container.querySelectorAll('[data-atlas-target]')).toHaveLength(targets.length)
})

it('steps through layers and isolates just the active family without losing canvas selection', () => {
  const { container } = render(<Example />)
  fireEvent.click(screen.getByLabelText('下一处标注'))
  expect(screen.getByLabelText('标注：销售曲线')).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: '仅看本组' }))
  const visible = () => [...container.querySelectorAll('[data-atlas-note]')].map(note => note.getAttribute('data-atlas-note'))
  expect(visible()).toEqual(['trend', 'curve', 'grid'])
  fireEvent.click(screen.getByText('status'))
  expect(visible()).toEqual(['orders', 'row', 'status'])
  fireEvent.click(screen.getByLabelText('上一处标注'))
  fireEvent.click(screen.getByRole('button', { name: '全部标注' }))
  expect(visible()).toEqual(targets)
  expect(screen.getByLabelText('标注：数据行')).toHaveAttribute('aria-pressed', 'true')
})

it('pins the current strokes and the interior of a ring segment in screen space, not the chart boxes', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains('atw-drawing')) return new DOMRect(40, 100, 800, 600)
    if (this.classList.contains('atw-print')) return new DOMRect(120, 120, 600, 560)
    if (this.dataset.atlasNote) return new DOMRect(45, 100, 44, 44)
    return new DOMRect(220, 200, 320, 240)
  })
  const focus = { selected: 'trend' as const, onSelect: vi.fn() }
  const { container } = render(<Plate design={initial.present} {...focus}>
    <Dashboard config={initial.present.config} {...focus} />
  </Plate>)
  let scale = .5
  const getScreenCTM = () => ({ a: scale, b: 0, c: 0, d: scale, e: 400, f: 300 })
  for (const id of ['curve', 'sparkline']) {
    const stroke = container.querySelector(`[data-atlas-target="${id}"] path[stroke="currentColor"]`)!
    Object.assign(stroke, { getScreenCTM, getTotalLength: () => 100, getPointAtLength: (d: number) => ({ x: d, y: 20 }) })
  }
  const slice = container.querySelector('[data-atlas-target="ring"] path[fill]')!
  Object.assign(slice, { getScreenCTM })
  const pin = (id: string) => {
    const dot = container.querySelector(`[data-atlas-leader="${id}"] circle`)!
    return { x: Number(dot.getAttribute('cx')), y: Number(dot.getAttribute('cy')) }
  }
  for (scale of [.5, .8]) {
    fireEvent.resize(window)
    expect(pin('metrics').x).toBe(500)
    expect(pin('trend').x).toBe(180)
    expect(pin('channels').x).toBe(500)
    for (const id of ['curve', 'sparkline']) {
      expect(pin(id).y).toBe(200 + scale * 20)
      expect(pin(id).x).toBeGreaterThan(360)
      expect(pin(id).x).toBeLessThan(360 + scale * 100)
    }
    const { x, y } = pin('ring')
    const bandCenter = 82 - initial.present.config.ringWidth / 2
    expect(Math.hypot(x - 360, y - 200)).toBeCloseTo(bandCenter * scale)
    expect(x).toBeGreaterThan(360)
  }
})

it('selects in both directions and drills into prompt elements while retaining the parent link', () => {
  render(<Example />)
  for (const id of targets) {
    const note = screen.getByRole('button', { name: `标注：${parts[id].title}` })
    expect(note).toHaveTextContent(parts[id].code)
    fireEvent.click(note)
    expect(screen.getByRole('button', { name: id })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(parts[id].effect(initial.present.config))).toBeVisible()
  }
  fireEvent.click(screen.getByText('trend'))
  expect(screen.getByRole('button', { name: '标注：销售趋势' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: '深入：销售曲线' }))
  expect(screen.getByText(/采用平滑走线/)).toHaveTextContent('3px')
  fireEvent.click(screen.getByRole('button', { name: '上一级：销售趋势' }))
  expect(screen.getByRole('button', { name: 'trend' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByLabelText('目录：状态标识'))
  expect(screen.getByRole('button', { name: 'status' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('标注：状态标识')).toHaveAttribute('aria-pressed', 'true')
})

function compactPlate() {
  let top = 300
  const callbacks: (() => void)[] = []
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { callbacks.push(callback) }
    observe() {}
    disconnect() {}
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains('atw-drawing')) return new DOMRect(40, 100, 800, 430)
    if (this.classList.contains('atw-print')) return new DOMRect(120, 120, 600, 390)
    if (this.dataset.atlasTarget) return new DOMRect(220, top, 320, 100)
    if (this.dataset.atlasNote) return new DOMRect(45, 100, 44, 44)
    return new DOMRect()
  })
  const { container } = render(<Example />)
  return {
    container,
    move: (dy: number) => {
      top += dy
      act(() => callbacks.forEach(callback => callback()))
    },
  }
}

it('switches the emphasized family from a pin while leaving the other annotations available', () => {
  const { container } = compactPlate()
  const pins = container.querySelectorAll('[data-atlas-leader]')
  expect(pins).toHaveLength(11)
  const branch = () => [...pins].filter(pin => pin.getAttribute('data-branch') === 'true')
    .map(pin => pin.getAttribute('data-atlas-leader'))
  expect(branch()).toEqual(['trend', 'curve', 'grid'])
  fireEvent.click(container.querySelector('[data-atlas-leader="status"] circle')!)
  expect(branch()).toEqual(['orders', 'row', 'status'])
  expect(screen.getByLabelText('标注：订单明细')).toHaveAttribute('data-branch', 'true')
  expect(screen.getByLabelText('标注：状态标识')).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getAllByRole('button', { name: /^标注：/ })).toHaveLength(11)
})

it('keeps even the selected halo clear of the grid and status text', () => {
  const { container } = compactPlate()
  for (const id of ['grid', 'status'] as const) {
    fireEvent.click(screen.getByLabelText(`标注：${parts[id].title}`))
    const halo = container.querySelector(`[data-atlas-leader="${id}"] circle:last-child`)!
    const x = Number(halo.getAttribute('cx'))
    const radius = Number(halo.getAttribute('r'))
    if (id === 'grid') expect(x + radius).toBeLessThan(180)
    else expect(x - radius).toBeGreaterThan(500)
  }
})

it('projects pins into local drawing coordinates and separates markers on a tight plate after resize', () => {
  const { container, move } = compactPlate()
  const first = container.querySelector('[data-atlas-leader="curve"] circle')!
  expect(first.getAttribute('cx')).toBe('180')
  const before = Number(first.getAttribute('cy'))
  expect(before).toBeGreaterThanOrEqual(200)
  expect(before).toBeLessThanOrEqual(300)
  const labels = [...container.querySelectorAll<HTMLElement>('[data-side="left"][data-atlas-note]')]
  const centres = labels.map(item => parseFloat(item.style.top)).sort((a, b) => a - b)
  expect(centres.length).toBeGreaterThan(3)
  centres.slice(1).forEach((v, i) => expect(v - centres[i]).toBeGreaterThanOrEqual(44))
  move(40)
  expect(Number(first.getAttribute('cy'))).toBe(before + 40)
})
