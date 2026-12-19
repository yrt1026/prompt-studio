import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Scene from './Scene'
import { letters } from './letters'

const defaults = { night: false, ordered: false, slow: false, letter: null }

it('opens the chosen envelope by its original index and returns to the desk', () => {
  const onLetter = vi.fn()
  const { rerender } = render(<Scene {...defaults} onLetter={onLetter} />)
  const envelopes = screen.getAllByRole('button', { name: /^拆开/ })
  expect(envelopes).toHaveLength(5)
  expect(new Set(envelopes.map(button => button.getAttribute('aria-label'))).size).toBe(5)
  fireEvent.click(screen.getByRole('button', { name: /^拆开.*镰仓/ }))
  expect(onLetter).toHaveBeenCalledWith(0)

  rerender(<Scene {...defaults} letter={0} onLetter={onLetter} />)
  expect(screen.getByRole('article')).toHaveTextContent('镰仓')
  expect(screen.queryByRole('button', { name: /^拆开/ })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '回到桌面' }))
  expect(onLetter).toHaveBeenLastCalledWith(null)
})

it('files the same envelopes in date order without renumbering them', () => {
  const onLetter = vi.fn()
  render(<Scene {...defaults} ordered onLetter={onLetter} />)
  expect(screen.getByRole('heading', { name: '收信簿' })).toBeVisible()
  const entries = screen.getAllByRole('button', { name: /^拆开/ })
  const dates = entries.map(entry => entry.querySelector('time')?.dateTime)
  expect(dates).toEqual(letters.map(item => item.date).sort())
  entries.forEach((entry, position) => {
    const index = letters.findIndex(item => item.date === dates[position])
    expect(entry).toHaveAccessibleName(new RegExp(letters[index].place))
    fireEvent.click(entry)
    expect(onLetter).toHaveBeenLastCalledWith(index)
  })
})

it('reveals a single paragraph per click, signs off only at the end, and can restart', () => {
  const { paragraphs } = letters[0]
  const first = <Scene {...defaults} letter={0} onLetter={vi.fn()} />
  const { rerender } = render(first)
  for (const text of paragraphs) expect(screen.getByText(text)).toBeVisible()
  expect(screen.queryByRole('button', { name: '继续读' })).not.toBeInTheDocument()

  const slow = <Scene {...defaults} slow letter={0} onLetter={vi.fn()} />
  rerender(slow)
  expect(screen.getByText(paragraphs[0])).toBeVisible()
  for (const text of paragraphs.slice(1)) {
    expect(screen.queryByText(text)).not.toBeInTheDocument()
    expect(screen.queryByText(letters[0].from)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '继续读' }))
    expect(screen.getByText(text)).toBeVisible()
  }
  expect(screen.getByText(letters[0].from)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '重读' }))
  expect(screen.queryByText(paragraphs[1])).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '继续读' }))
  rerender(first)
  expect(screen.getByText(paragraphs[3])).toBeVisible()
  rerender(slow)
  expect(screen.queryByText(paragraphs[1])).not.toBeInTheDocument()
})

it('keeps the paragraph when the lamp, sorting and bookmark change, and marks just that letter on both desks', () => {
  const onLetter = vi.fn()
  const reading = { ...defaults, letter: 2, slow: true, onLetter }
  const { rerender } = render(<Scene {...reading} />)
  fireEvent.click(screen.getByRole('button', { name: '继续读' }))
  const bookmark = () => screen.getByRole('button', { name: '收藏' })
  fireEvent.click(bookmark())
  rerender(<Scene {...reading} night ordered />)
  expect(bookmark()).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByText(letters[2].paragraphs[1])).toBeVisible()
  expect(screen.queryByText(letters[2].paragraphs[2])).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '回到桌面' }))

  for (const ordered of [true, false]) {
    rerender(<Scene {...defaults} ordered={ordered} onLetter={onLetter} />)
    const marked = screen.getAllByRole('button', { name: /^拆开.*已收藏/ })
    expect(marked).toHaveLength(1)
    expect(marked[0]).toHaveAccessibleName(/鼓浪屿/)
  }
  rerender(<Scene {...reading} />)
  fireEvent.click(bookmark())
  expect(bookmark()).toHaveAttribute('aria-pressed', 'false')
  rerender(<Scene {...defaults} onLetter={onLetter} />)
  expect(screen.queryByRole('button', { name: /^拆开.*已收藏/ })).not.toBeInTheDocument()
})

it('carries the chosen postmark and stamp from the sunlit pile to the lamplit letter', () => {
  const onLetter = vi.fn()
  const { container, rerender } = render(<Scene {...defaults} onLetter={onLetter} />)
  const envelope = screen.getByRole('button', { name: /^拆开.*镰仓/ })
  expect(envelope.querySelector('img')).toHaveAttribute('src', '/muse/wave.webp')
  expect(envelope).toHaveTextContent('KAMAKURA')
  expect(container.firstChild).toHaveAttribute('data-light', 'sun')
  rerender(<Scene {...defaults} night onLetter={onLetter} />)
  expect(container.firstChild).toHaveAttribute('data-light', 'lamp')
  rerender(<Scene {...defaults} night letter={0} onLetter={onLetter} />)
  expect(container.firstChild).toHaveAttribute('data-light', 'lamp')
  expect(container.querySelector('img')).toHaveAttribute('src', '/muse/wave.webp')
  expect(screen.getByRole('article').querySelector('time')).toHaveAttribute('datetime', letters[0].date)
})

it('resumes each letter separately after visiting the register during a slow read', () => {
  const props = { ...defaults, slow: true, onLetter: vi.fn() }
  const { rerender } = render(<Scene {...props} letter={0} />)
  fireEvent.click(screen.getByRole('button', { name: '继续读' }))
  rerender(<Scene {...props} ordered />)
  rerender(<Scene {...props} ordered letter={1} />)
  expect(screen.queryByText(letters[1].paragraphs[1])).not.toBeInTheDocument()
  rerender(<Scene {...props} ordered letter={0} />)
  expect(screen.getByText(letters[0].paragraphs[1])).toBeVisible()
  expect(screen.queryByText(letters[0].paragraphs[2])).not.toBeInTheDocument()
})

it('returns keyboard focus to the same piece of mail, even if the desk has been sorted', () => {
  const props = { ...defaults, onLetter: vi.fn() }
  const { rerender } = render(<Scene {...props} />)
  const envelope = () => screen.getByRole('button', { name: /^拆开.*济州岛/ })
  envelope().focus()
  fireEvent.click(envelope())
  rerender(<Scene {...props} letter={3} />)
  const back = screen.getByRole('button', { name: '回到桌面' })
  expect(back).toHaveFocus()
  fireEvent.click(back)
  rerender(<Scene {...props} ordered />)
  expect(envelope()).toHaveFocus()
})
