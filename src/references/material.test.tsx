import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { defaultSample, describe, entries, parseRef, refHash } from './catalog'
import ReferenceLibrary from './ReferenceLibrary'
import Specimen from './Specimen'

const button = (name: string) => screen.getByRole('button', { name })

afterEach(() => {
  vi.restoreAllMocks()
  history.replaceState(null, '', '/')
})

it('reports a swatch click without shadowing the reference owner’s selection', () => {
  const entry = entries.find(item => item.key === 'hero')!
  const sample = defaultSample(entry)
  const change = vi.fn()
  const { rerender } = render(<Specimen entry={entry} sample={sample} onSampleChange={change} />)
  fireEvent.click(button('陶土红'))
  expect(change).toHaveBeenCalledWith({ ...sample, finish: 'editorial' })
  expect(button('雾松绿')).toHaveAttribute('aria-pressed', 'true')
  const next = change.mock.calls[0][0]
  rerender(<Specimen entry={entry} sample={next} onSampleChange={change} />)
  expect(screen.getByRole('img')).toHaveAccessibleName(/陶土红/)
  expect(describe(entry, next).colors).toMatchObject({ 主体: '#c77657', 纸面: '#f7f8f3' })
})

it.each(['visual', 'hero'] as const)('shares the actual %s artwork finish independently of the page preset', key => {
  const entry = entries.find(item => item.key === key)!
  const path = refHash(entry)
  history.replaceState(null, '', path)
  const writes = vi.spyOn(Storage.prototype, 'setItem')
  const { unmount } = render(<ReferenceLibrary hash={path} />)
  const graphite = button('石墨黑')
  graphite.focus()
  fireEvent.click(graphite)
  expect(graphite).toHaveFocus()
  expect(screen.getByRole('img')).toHaveAccessibleName(/石墨黑/)
  expect(screen.getByTestId(`product-${key}`)).toHaveAttribute('data-preset', 'neutral')
  const { sample } = parseRef(location.hash)!
  expect(sample).toEqual({ ...defaultSample(entry), finish: 'technical' })
  const brief = describe(entry, sample)
  expect(brief.colors).toMatchObject({ 图底: '#2e3534', 主体: '#383f40' })
  if (key === 'hero') expect(brief.colors).toMatchObject({ 纸面: '#f7f8f3', 强调: '#54685d' })
  else expect(brief.colors).toMatchObject({ 环境光: '#747e7d', 高光: '#c5cfce', 落影: '#010504', 图注: '#f3f7f3' })
  expect(screen.getByLabelText('配色')).toHaveTextContent('#383f40')
  fireEvent.click(button('仅复制配色'))
  expect(screen.getByLabelText('手动复制配色')).toHaveValue(brief.palettePrompt)
  expect(brief.palettePrompt).toContain('主体 #383f40')
  expect(brief.markdown).toContain(brief.palettePrompt)
  expect(JSON.parse(brief.json)).toMatchObject({ presetId: 'neutral', finish: 'technical', colors: brief.colors })
  expect(brief.markdown + brief.json).not.toContain('#849e8b')

  unmount()
  render(<ReferenceLibrary hash={location.hash} />)
  expect(button('石墨黑')).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(button('恢复默认'))
  expect(location.hash).toBe(path)
  expect(button('雾松绿')).toHaveAttribute('aria-pressed', 'true')
  expect(writes).not.toHaveBeenCalled()
})

it('keeps a shared finish through local edits but resets it on a whole-preset change', () => {
  const entry = entries.find(item => item.key === 'hero')!
  const initial = { ...defaultSample(entry), finish: 'technical' } as const
  history.replaceState(null, '', refHash(entry, initial))
  render(<ReferenceLibrary hash={location.hash} />)
  fireEvent.change(screen.getByLabelText('标题字号'), { target: { value: '45' } })
  expect(parseRef(location.hash)?.sample).toMatchObject({ finish: 'technical', config: { titleSize: 45 } })
  expect(button('石墨黑')).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(button('温暖编辑'))
  expect(button('陶土红')).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('配色')).toHaveTextContent('#c77657')
  const { sample } = parseRef(location.hash)!
  expect(sample).toMatchObject({ presetId: 'editorial', config: { titleSize: 45 } })
  expect(sample).not.toHaveProperty('finish')
})

it.each(['hero', 'action'] as const)('renders the exported %s CTA contrast even without CSS contrast-color()', key => {
  const entry = entries.find(item => item.key === key)!
  render(<ReferenceLibrary hash={refHash(entry)} />)
  const accent = screen.getByLabelText('主色十六进制')
  const cta = button('探索静听一号')
  for (const [background, ink] of [['#ffffff', '#000000'], ['#757575', '#ffffff'], ['#767676', '#000000']]) {
    fireEvent.change(accent, { target: { value: background } })
    const { sample } = parseRef(location.hash)!
    const brief = describe(entry, sample)
    expect(brief.colors[key === 'hero' ? '按钮文字' : '文字与箭头']).toBe(ink)
    expect(screen.getByTestId(`product-${key}`).style.getPropertyValue('--product-accent')).toBe(background)
    expect(cta).toHaveStyle({ color: ink })
  }
})
