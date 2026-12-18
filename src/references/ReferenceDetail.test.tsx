import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { entries, parseRef, refHash } from './catalog'
import ReferenceLibrary from './ReferenceLibrary'

const initial = refHash(entries[0])

function throttled() {
  throw new DOMException('Too many history updates', 'SecurityError')
}

function setup(firstWrite: () => void = throttled) {
  vi.useFakeTimers()
  history.replaceState({ visit: 1 }, '', `/studio/?private=1${initial}`)
  const view = render(<ReferenceLibrary hash={initial} />)
  const replace = vi.spyOn(history, 'replaceState').mockImplementationOnce(firstWrite)
  const width = screen.getByLabelText('曲线线宽')
  const edit = (value: number) => fireEvent.change(width, { target: { value: String(value) } })
  return { ...view, replace, edit }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
})

it.each([
  { mode: 'throws', write: throttled },
  { mode: 'silently ignores the edit', write: () => undefined },
])('warns and retries on the same history entry when replaceState $mode', ({ write }) => {
  const { container, edit, replace } = setup(write)
  const length = history.length
  edit(5)
  expect(container.querySelector('[data-atlas-trace]')).toHaveAttribute('stroke-width', '5')
  expect(location.hash).toBe(initial)
  expect(screen.queryByRole('alert')).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent(/地址栏.*复制参考链接/)

  act(() => { vi.advanceTimersByTime(1000) })
  expect(parseRef(location.hash)?.sample.config).toMatchObject({ lineWidth: 5 })
  expect(history.length).toBe(length)
  expect(history.state).toEqual({ visit: 1 })
  expect(screen.queryByRole('alert')).toBeNull()
  expect(replace).toHaveBeenCalledTimes(2)
})

it('bounds retries but keeps the warning and copies the live sample while the address stays stale', async () => {
  const { edit, replace } = setup()
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  replace.mockImplementation(throttled)
  edit(5)
  act(() => { vi.advanceTimersByTime(60_000) })
  expect(replace.mock.calls.length).toBeGreaterThan(2)
  expect(replace.mock.calls.length).toBeLessThan(10)
  expect(vi.getTimerCount()).toBe(0)

  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '复制参考链接' })) })
  const copied = new URL(writeText.mock.calls[0][0])
  expect(copied.href).toBe(`${location.origin}/studio/${copied.hash}`)
  expect(parseRef(copied.hash)?.sample.config).toMatchObject({ lineWidth: 5 })
  expect(location.hash).toBe(initial)
  expect(screen.getByRole('alert')).toBeVisible()

  replace.mockRestore()
  edit(4)
  expect(parseRef(location.hash)?.sample.config).toMatchObject({ lineWidth: 4 })
  expect(screen.queryByRole('alert')).toBeNull()
})

it.each([true, false])('discards the previous retry when a new edit arrives (throttled again: %s)', again => {
  const { edit, replace } = setup()
  edit(4)
  if (again) replace.mockImplementationOnce(throttled)
  edit(5)
  if (again) {
    expect(screen.getByRole('alert')).toBeVisible()
    expect(location.hash).toBe(initial)
  } else {
    expect(screen.queryByRole('alert')).toBeNull()
    expect(parseRef(location.hash)?.sample.config).toMatchObject({ lineWidth: 5 })
  }
  act(() => { vi.runAllTimers() })
  expect(replace).toHaveBeenCalledTimes(again ? 3 : 2)
  expect(parseRef(location.hash)?.sample.config).toMatchObject({ lineWidth: 5 })
  expect(screen.queryByRole('alert')).toBeNull()
})

it('clears the warning without writing when reset matches the unchanged address', () => {
  const { edit, replace } = setup()
  replace.mockImplementation(throttled)
  edit(5)
  fireEvent.click(screen.getByRole('button', { name: '恢复默认' }))
  expect(screen.queryByRole('alert')).toBeNull()
  act(() => { vi.runAllTimers() })
  expect(replace).toHaveBeenCalledTimes(1)
  expect(location.hash).toBe(initial)
})

it('does not overwrite navigation even before the router unmounts the previous detail', () => {
  const { edit, replace } = setup()
  edit(5)
  history.replaceState(null, '', '#references')
  replace.mockClear()
  act(() => { vi.runAllTimers() })
  expect(location.hash).toBe('#references')
  expect(replace).not.toHaveBeenCalled()
})

it.each(['hashchange', 'popstate'])('cancels retries on %s even if the address changes back before remount', event => {
  const { edit, replace } = setup()
  edit(5)
  history.replaceState(null, '', '#references')
  fireEvent(window, new Event(event))
  history.replaceState(null, '', initial)
  replace.mockClear()
  act(() => { vi.runAllTimers() })
  expect(replace).not.toHaveBeenCalled()
  expect(location.hash).toBe(initial)
})

it('cancels retries on unmount even when the new visit has the same address', () => {
  const { edit, replace, rerender } = setup()
  edit(5)
  rerender(<ReferenceLibrary hash={initial} visit={1} />)
  act(() => { vi.runAllTimers() })
  expect(replace).toHaveBeenCalledTimes(1)
  expect(location.hash).toBe(initial)
  expect(screen.queryByRole('alert')).toBeNull()
})
