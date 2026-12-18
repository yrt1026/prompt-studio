import type { ComponentProps } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG } from '../prompt-engine'
import ProductPreview from './ProductPreview'

function product(props: Partial<ComponentProps<typeof ProductPreview>> = {}) {
  return (
    <ProductPreview
      config={DEFAULT_CONFIG}
      presetId="neutral"
      highlightedElement={null}
      onSelect={vi.fn()}
      testId="product"
      style={{}}
      {...props}
    />
  )
}

const title = '让每一程，都有自己的节奏。'
const ids = ['hero', 'content', 'description', 'action', 'visual', 'details'] as const

describe('FORMA AUDIO product page', () => {
  it('preserves the title and features in the finished, non-inspectable document', () => {
    const { container } = render(product({ mode: 'preview' }))
    expect(screen.getByText('FORMA AUDIO')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: title })).toBe(screen.getByTestId('preview-content'))
    for (const feature of ['轻巧贴合', '主动聆听', '随身收纳']) expect(screen.getByText(feature)).toBeInTheDocument()
    expect(container.querySelector('[data-preview-element]')).toBeNull()
  })

  it('does not reopen a stale dialog after switching modes', () => {
    const { rerender } = render(product({ mode: 'preview' }))
    fireEvent.click(screen.getByRole('button', { name: '探索静听一号' }))
    rerender(product({ mode: 'map' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    rerender(product({ mode: 'preview' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('changes the finish of the earbuds and case without selecting a region', () => {
    const onSelect = vi.fn()
    render(product({ mode: 'preview', onSelect }))
    const finishes = within(screen.getByRole('group', { name: '选择配色' }))
    for (const name of ['雾松绿', '陶土红', '石墨黑']) {
      const option = finishes.getByRole('button', { name })
      fireEvent.click(option)
      expect(option).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('img', { name: `${name}无线耳机与充电盒` })).toBeInTheDocument()
    }
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('opens product details instead of inspecting the CTA, and restores focus on Escape', () => {
    const onSelect = vi.fn()
    const { container } = render(product({ mode: 'preview', highlightedElement: 'hero', onSelect }))
    expect(container.querySelector('[data-highlighted="true"]')).toBeNull()
    const explore = screen.getByRole('button', { name: '探索静听一号' })
    explore.focus()
    fireEvent.click(explore)
    const dialog = screen.getByRole('dialog', { name: '静听一号' })
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
    fireEvent.click(within(dialog).getByRole('button', { name: '佩戴指南' }))
    expect(dialog).toHaveTextContent('耳塞尺寸')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(explore).toHaveFocus()
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('opens each navigation topic without changing the current route', () => {
    render(product({ mode: 'preview' }))
    const hash = window.location.hash
    const nav = screen.getByRole('navigation', { name: '商品页导航' })
    for (const topic of ['声音设计', '佩戴指南', '包装清单']) {
      fireEvent.click(within(nav).getByRole('button', { name: topic }))
      const dialog = within(screen.getByRole('dialog'))
      expect(dialog.getByRole('button', { name: topic })).toHaveAttribute('aria-pressed', 'true')
      fireEvent.click(dialog.getByRole('button', { name: '关闭' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(window.location.hash).toBe(hash)
    }
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('article')).not.toHaveTextContent(/DEMO|演示|样例|设计样机/i)
  })
})

describe('ProductPreview inspection', () => {
  it('keeps product colors and SVG lighting independent across comparisons', () => {
    const { container } = render(<>
      {product({ mode: 'map', presetId: 'neutral' })}
      {product({ testId: 'before', presetId: 'editorial' })}
      {product({ testId: 'after', presetId: 'technical' })}
    </>)
    expect(screen.queryByRole('group', { name: '选择配色' })).toBeNull()
    for (const name of ['雾松绿', '陶土红', '石墨黑']) {
      const artwork = screen.getByRole('img', { name: `${name}无线耳机与充电盒` })
      const localIds = [...artwork.querySelectorAll('[id]')].map((node) => node.id)
      const references = [...artwork.innerHTML.matchAll(/url\(#([^)]+)\)/g)]
      expect(references.length).toBeGreaterThan(0)
      for (const [, id] of references) expect(localIds).toContain(id)
    }
    const svgIds = [...container.querySelectorAll('svg [id]')].map((node) => node.id)
    expect(new Set(svgIds).size).toBe(svgIds.length)
  })

  it.each(['studio', 'map'] as const)('selects and highlights each %s region once, not its parent', (mode) => {
    const onSelect = vi.fn()
    const { rerender } = render(product({ mode, onSelect }))
    const root = screen.getByTestId('product')
    expect(root.querySelectorAll('[data-preview-element]')).toHaveLength(ids.length)
    expect(screen.getByTestId('preview-content')).toHaveTextContent(title)
    expect(screen.getByTestId('preview-content')).toHaveAttribute('data-preview-element', 'content')
    for (const id of ids) {
      const region = root.querySelector<HTMLElement>(`[data-preview-element="${id}"]`)!
      expect(region.tabIndex).toBe(0)
      expect(region).toHaveAccessibleName()
      onSelect.mockClear()
      fireEvent.click(region.firstElementChild ?? region)
      fireEvent.keyDown(region, { key: 'Enter' })
      fireEvent.keyDown(region, { key: ' ' })
      fireEvent.keyDown(region, { key: 'Tab' })
      expect(onSelect.mock.calls).toEqual([[id], [id], [id]])
      rerender(product({ mode, onSelect, highlightedElement: id }))
      expect(root.querySelectorAll('[data-highlighted="true"]')).toHaveLength(1)
      expect(region).toHaveAttribute('data-highlighted', 'true')
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('only frames studio samples, defaulting to studio and honoring all four devices', () => {
    const { rerender } = render(product())
    const root = screen.getByTestId('product')
    expect(root).toHaveClass('frame-browser')
    expect(root).toHaveAttribute('data-preset', 'neutral')
    expect(root.querySelector('.browser-chrome')).toBeInTheDocument()
    for (const deviceFrame of ['iphone', 'pixel', 'none', 'browser'] as const) {
      const config = { ...DEFAULT_CONFIG, deviceFrame }
      rerender(product({ config }))
      expect(root).toHaveClass(`frame-${deviceFrame}`)
      for (const mode of ['map', 'preview'] as const) {
        rerender(product({ config, mode }))
        expect(root.querySelector('.browser-chrome, .device-notch, .device-camera')).toBeNull()
        expect(root).not.toHaveClass('device-frame')
      }
    }
  })
})
