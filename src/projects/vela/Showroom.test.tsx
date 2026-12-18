import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Showroom from './Showroom'
import { defaultDesign as config, parts } from './model'

it('applies the chosen masthead treatment without fixing it over the page', () => {
  const { container } = render(<Showroom config={{ ...config, nav: 'frost' }} />)
  const masthead = container.querySelector('.vg-site > .vg-header')

  expect(masthead).toHaveClass('vg-header--frost')
  expect(masthead).not.toHaveStyle({ position: 'sticky' })
})

it('switches the same launch scene between the three documented car views', () => {
  render(<Showroom config={config} />)

  expect(screen.getByRole('heading', { level: 1, name: 'VELA GT' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: /车头/ })).toHaveAttribute('src', '/vela/front.webp')

  const sideView = screen.getByRole('button', { name: '切换至侧面视角' })
  fireEvent.click(sideView)
  expect(sideView).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('img', { name: /侧面/ })).toHaveAttribute('src', '/vela/side.webp')
  fireEvent.click(screen.getByRole('button', { name: '切换至车尾视角' }))
  expect(screen.getByRole('img', { name: /车尾/ })).toHaveAttribute('src', '/vela/rear.webp')
})

it('lets the visitor page through the design story without changing the opening view', () => {
  const { container } = render(<Showroom config={config} />)
  const photo = () => container.querySelector('.vg-story img')
  expect(photo()).toHaveAttribute('src', '/vela/detail.webp')
  fireEvent.click(screen.getByRole('button', { name: '下一张细节' }))
  expect(photo()).toHaveAttribute('src', '/vela/side.webp')
  expect(screen.getByRole('img', { name: /车头/ })).toHaveAttribute('src', '/vela/front.webp')
  fireEvent.click(screen.getByRole('button', { name: '上一张细节' }))
  expect(photo()).toHaveAttribute('src', '/vela/detail.webp')
})

it('shows the requested story photograph and caption in a non-interactive scene', () => {
  const presentation = { angle: 'side', slide: 'rear' } as const
  const { container } = render(<Showroom config={config} section="story" presentation={presentation} compact />)
  expect(container.querySelector('img')).toHaveAttribute('src', '/vela/rear.webp')
  expect(container.querySelector('h2')).toHaveTextContent('收束的尾部')
  expect(container.querySelector('button, [tabindex]')).toBeNull()
})

it('selects real scene elements with pins or keyboard, without triggering view actions', () => {
  const onSelect = vi.fn()
  const { container } = render(<Showroom config={config} section="opening" selected="tone" onSelect={onSelect} />)
  const parts = [...container.querySelectorAll<HTMLElement>('[data-vela-part]')].map(target => target.dataset.velaPart).sort()

  expect(parts).toEqual(['hero', 'nav', 'tone', 'type'])
  expect(container.querySelectorAll('.vg-pin')).toHaveLength(4)
  expect(screen.getByRole('button', { name: '影像色调。主视觉照片的整体色调' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('button', { name: /切换至.*视角/ })).not.toBeInTheDocument()

  fireEvent.click(container.querySelector('[data-vela-part="tone"] img')!)
  expect(onSelect).toHaveBeenCalledWith('tone')
  fireEvent.keyDown(container.querySelector('[data-vela-part="hero"]')!, { key: 'Enter' })
  expect(onSelect).toHaveBeenCalledWith('hero')
})

it('renders one responsive scene at a time with its selected visual treatment', () => {
  const variant = { ...config, tone: 'mono', story: 'stack' } as const
  const { container } = render(<Showroom config={variant} section="story" />)

  expect(container.querySelector('.vg-section')).toHaveAttribute('data-tone', 'mono')
  expect(container.querySelector('.vg-story')).toHaveClass('vg-story--stack')
  expect(container.querySelector('.vg-opening, .vg-facts, main')).not.toBeInTheDocument()
  expect(container.querySelector('h1')).not.toBeInTheDocument()
  expect(container.querySelector('.vg-story img')).toHaveAttribute('src', '/vela/detail.webp')
})

it('keeps compact scenes inert and free of focus stops or a page-level title', () => {
  const { container } = render(<Showroom config={config} section="opening" compact />)

  expect(container.querySelector('.vg-compact')).toHaveAttribute('aria-hidden', 'true')
  expect(container.querySelectorAll('button, a, [tabindex], [data-vela-part], .vg-pin')).toHaveLength(0)
  expect(container.querySelector('h1')).not.toBeInTheDocument()
})

it('makes all six parts inspectable on the full page and leaves product controls out of inspection', () => {
  const onSelect = vi.fn()
  const { container } = render(<Showroom config={config} onSelect={onSelect} />)
  const partKeys = [...container.querySelectorAll<HTMLElement>('[data-vela-part]')].map(target => target.dataset.velaPart)

  expect(partKeys).toEqual(parts)
  expect(container.querySelector('a, [role="button"] button, [role="button"] [role="button"]')).toBeNull()
  expect(container.querySelectorAll('.vg-pin')).toHaveLength(6)
  expect(screen.queryByRole('button', { name: /切换至.*视角/ })).not.toBeInTheDocument()
  expect(container.querySelector('details')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '标注 06：参数排布' }))
  expect(onSelect).toHaveBeenCalledWith('facts')
})

it('navigates within the full document without changing the URL hash and links to the surrounding project tools', () => {
  const { container } = render(<Showroom config={config} />)
  const originalHash = window.location.hash
  const story = screen.getByRole('region', { name: '设计叙事' })
  story.scrollIntoView = vi.fn()

  fireEvent.click(screen.getByRole('button', { name: /设计叙事/ }))
  expect(story.scrollIntoView).toHaveBeenCalledOnce()
  expect(story).toHaveFocus()
  const facts = screen.getByRole('region', { name: '概念参数' })
  facts.scrollIntoView = vi.fn()
  fireEvent.click(screen.getByRole('button', { name: '概念参数' }))
  expect(facts.scrollIntoView).toHaveBeenCalledOnce()
  expect(facts).toHaveFocus()
  expect(window.location.hash).toBe(originalHash)
  expect(container.querySelector('a[href="#projects"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="#references"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="#vela/preview"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="#vela/map"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="#vela/studio"]')).toBeInTheDocument()
  expect(container.querySelector('a[href="/vela/CREDITS.txt"]')).toBeInTheDocument()
})

it('labels the next action as the native specification disclosure opens and closes', async () => {
  const { container } = render(<Showroom config={config} />)
  const summary = screen.getByText('展开概念参数')
  fireEvent.click(summary)
  expect(container.querySelector('details')).toHaveAttribute('open')
  expect(screen.getByText('轴距')).toBeVisible()
  expect(await screen.findByText('收起概念参数')).toBe(summary)
  fireEvent.click(summary)
  expect(container.querySelector('details')).not.toHaveAttribute('open')
  expect(await screen.findByText('展开概念参数')).toBe(summary)
})

it('starts keyboard scrolling in the preview and returns above the chapter menu from both footer shortcuts', () => {
  const { container } = render(<Showroom config={config} />)
  const site = container.querySelector<HTMLElement>('.vg-site')!
  const hash = window.location.hash
  site.scrollTo = vi.fn()
  expect(site).toHaveFocus()
  expect(site.tabIndex).toBe(0)
  for (const shortcut of [screen.getByRole('button', { name: 'VELA GT ↑' }), screen.getByRole('link', { name: '完整预览' })]) {
    shortcut.focus()
    fireEvent.click(shortcut)
    expect(site).toHaveFocus()
    expect(window.location.hash).toBe(hash)
  }
  expect(site.scrollTo).toHaveBeenCalledTimes(2)
  expect(site.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
})

it.each([
  ['Ctrl-click', { ctrlKey: true }],
  ['Command-click', { metaKey: true }],
  ['Shift-click', { shiftKey: true }],
  ['Alt-click', { altKey: true }],
  ['middle-click', { button: 1 }],
])('preserves native navigation for a modified %s on the preview link', (_name, modifiers) => {
  const { container } = render(<Showroom config={config} />)
  const site = container.querySelector<HTMLElement>('.vg-site')!
  const link = screen.getByRole('link', { name: '完整预览' })
  const hash = window.location.hash
  site.scrollTo = vi.fn()

  expect(fireEvent.click(link, modifiers)).toBe(true)
  expect(site.scrollTo).not.toHaveBeenCalled()
  expect(window.location.hash).toBe(hash)
})
