import { StrictMode, useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Lens from './Lens'

const brief = '设计一款中文私人美术馆，让第一次策展的人从同一批馆藏里选出三幅画，能细看作品、改变主意，再去布展并开幕。请让选画本身就是一种享受，直接进入真实可操作的作品，不要介绍页或教学面板。'
const directions = {
  漫游: '让人像在闭馆后的美术馆独自漫步，一次只面对一幅画，自己决定何时走向下一幅，想看笔触时可以凑近。',
  画墙: '把馆藏全部铺在策展人的亮色工作桌上，让人按线索筛选，挑两幅贴在一起比，细看和勾选时别让人丢了全局。',
  二选一: '像一场有鲜明海报感的直觉投票，每轮只问两幅画更想留下哪幅，选完自动进入下一轮，犹豫时可以换一组或反悔。',
}

const key = 'prompt-studio:muse-lens:v1'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

function Host() {
  const [mode, setMode] = useState<'walk' | 'wall' | 'pair'>('walk')
  const [open, setOpen] = useState(false)
  return <>
    <button onClick={() => setOpen(true)}>看提示词</button>
    {open && <Lens mode={mode} onClose={() => setOpen(false)} onSwitch={next => {
      setMode(next)
      setOpen(false)
    }} />}
  </>
}

function openLens() {
  const trigger = screen.getByRole('button', { name: '看提示词' })
  trigger.focus()
  fireEvent.click(trigger)
  return screen.getByRole('dialog')
}

it('leads with the added sentence and lets the visitor try a different direction in the work', () => {
  render(<StrictMode><Host /></StrictMode>)
  const walk = openLens()
  expect(walk).toHaveAccessibleName(/漫游/)
  expect(walk.querySelector('blockquote')).toHaveTextContent(directions.漫游)
  for (const label of ['第一眼', '下一步', '取舍']) expect(screen.getByText(label)).toBeVisible()
  expect(screen.getByRole('button', { name: '试试画墙' })).toHaveAccessibleDescription('先把馆藏摊开')
  expect(screen.getByRole('button', { name: '试试二选一' })).toHaveAccessibleDescription('两幅里留一幅')
  fireEvent.click(screen.getByRole('button', { name: /试试画墙/ }))
  expect(screen.queryByRole('dialog')).toBeNull()
  const wall = openLens()
  expect(wall).toHaveAccessibleName(/画墙/)
  expect(wall.querySelector('blockquote')).toHaveTextContent(directions.画墙)
  expect(screen.getByRole('button', { name: '试试漫游' })).toHaveAccessibleDescription('一次只看一幅')
  fireEvent.click(screen.getByRole('button', { name: /试试二选一/ }))
  expect(openLens().querySelector('blockquote')).toHaveTextContent(directions.二选一)
})

it('keeps shortcuts inside the dialog and restores focus on Escape, cancel and close', () => {
  render(<StrictMode><Host /></StrictMode>)
  const trigger = screen.getByRole('button', { name: '看提示词' })
  const dialog = openLens()
  const close = screen.getByRole('button', { name: '关闭提示词' })
  expect(close).toHaveFocus()
  fireEvent.keyDown(close, { key: 'Escape', isComposing: true })
  expect(dialog).toBeVisible()
  fireEvent.keyDown(close, { key: 'Escape' })
  expect(trigger).toHaveFocus()
  fireEvent(openLens(), new Event('cancel', { cancelable: true }))
  expect(trigger).toHaveFocus()
  openLens()
  fireEvent.click(screen.getByRole('button', { name: '关闭提示词' }))
  expect(trigger).toHaveFocus()
})

it.each(['漫游', '画墙', '二选一'] as const)('reveals and copies the two verbatim lines for %s, separate from commentary', async name => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<Host />)
  openLens()
  if (name !== '漫游') {
    fireEvent.click(screen.getByRole('button', { name: `试试${name}` }))
    openLens()
  }
  const disclosure = screen.getByText('完整设计任务原文')
  expect(disclosure.closest('details')).not.toHaveAttribute('open')
  fireEvent.click(disclosure)
  const source = screen.getByRole('textbox', { name: '设计任务原文' })
  const expected = `${brief}\n${directions[name]}`
  expect(source).toHaveValue(expected)
  expect(source).toHaveAttribute('readonly')
  expect(screen.getByText(/布展和开幕/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '复制原文' }))
  expect(await screen.findByText('已复制')).toBeVisible()
  expect(writeText).toHaveBeenCalledWith(expected)
})

it.each([
  ['漫游', '二选一', '看够了再换'],
  ['画墙', '漫游', '自己挑两幅'],
  ['二选一', '画墙', '选完就换组'],
] as const)('uses a real alternative for the hypothetical mismatch in %s', (mode, other, fix) => {
  render(<Host />)
  openLens()
  if (mode !== '漫游') {
    fireEvent.click(screen.getByRole('button', { name: `试试${mode}` }))
    openLens()
  }
  const example = screen.getByText(/却写成/, { selector: 'summary' })
  fireEvent.click(example)
  expect(screen.getByText(directions[other])).toBeVisible()
  expect(example.closest('details')).toHaveTextContent(fix)
  expect(screen.getByText('可以改写成')).toBeVisible()
})

function draft() {
  fireEvent.click(screen.getByText('写下我想要的选法'))
  return screen.getByRole<HTMLTextAreaElement>('textbox', { name: '我的要求' })
}

it('starts neutral, combines likes and dislikes, and copies the edited result', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<Host />)
  openLens()
  const field = draft()
  const copy = screen.getByRole('button', { name: '复制我的要求' })
  expect(copy).toBeDisabled()
  expect(field).toHaveValue('')
  expect(screen.queryByRole('button', { pressed: true })).toBeNull()
  const compare = screen.getByRole('button', { name: '想要两幅并排比较' })
  const avoid = screen.getByRole('button', { name: '不要选完自动换组' })
  fireEvent.click(compare)
  fireEvent.click(avoid)
  expect(field).toHaveValue('让我自己挑两幅画，放在一起比较。\n不要一选完就自动换组，等我看够再走。')
  const custom = '我想从一组蓝色的画开始。'
  fireEvent.change(field, { target: { value: `${custom}\n${field.value}` } })
  fireEvent.click(compare)
  expect(compare).toHaveAttribute('aria-pressed', 'false')
  expect(field).toHaveValue(`${custom}\n不要一选完就自动换组，等我看够再走。`)
  fireEvent.click(screen.getByRole('button', { name: '想要选完自动换组' }))
  expect(avoid).toHaveAttribute('aria-pressed', 'false')
  expect(field).toHaveValue(`${custom}\n每选定一幅画就自动换到下一组。`)
  fireEvent.click(copy)
  expect(await screen.findByText('已复制')).toBeVisible()
  expect(writeText).toHaveBeenCalledWith(field.value)
  fireEvent.change(field, { target: { value: custom } })
  expect(screen.queryByText('已复制')).toBeNull()
  expect(screen.queryByRole('button', { pressed: true })).toBeNull()
})

it('retains only a validated tab draft across switches and clears it independently', () => {
  sessionStorage.setItem('work', 'unrelated')
  sessionStorage.setItem(key, JSON.stringify({ version: 2, text: '过期内容' }))
  render(<Host />)
  openLens()
  expect(draft()).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: '想要凑近看笔触' }))
  fireEvent.click(screen.getByRole('button', { name: '试试二选一' }))
  openLens()
  const field = draft()
  expect(field).toHaveValue('看画时，让我能凑近看清笔触。')
  expect(JSON.parse(sessionStorage.getItem(key)!)).toEqual({ version: 1, text: field.value })
  fireEvent.click(screen.getByRole('button', { name: '清空' }))
  expect(field).toHaveValue('')
  expect(sessionStorage.getItem(key)).toBeNull()
  expect(sessionStorage.getItem('work')).toBe('unrelated')
  fireEvent.click(screen.getByRole('button', { name: '撤销清空' }))
  expect(field).toHaveValue('看画时，让我能凑近看清笔触。')
})

it('keeps editing possible with storage denied and selects the full text for manual copy', async () => {
  vi.stubGlobal('sessionStorage', undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('denied')) } })
  render(<Host />)
  openLens()
  const field = draft()
  fireEvent.change(field, { target: { value: '每幅画先看全貌，再看局部。' } })
  expect(screen.getByText(/关闭前请复制/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '复制我的要求' }))
  expect(await screen.findByText(/请手动复制/)).toBeVisible()
  expect(field).toHaveFocus()
  expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length])
})

it('fits the dialog above a software keyboard while the editor keeps focus', () => {
  const viewport = Object.assign(new EventTarget(), { height: 740, offsetTop: 0, scale: 1 })
  vi.stubGlobal('visualViewport', viewport)
  render(<Host />)
  const dialog = openLens()
  const field = draft()
  field.focus()
  viewport.height = 360
  viewport.offsetTop = 40
  viewport.dispatchEvent(new Event('resize'))
  expect(dialog).toHaveStyle({ height: '360px', top: '40px' })
  expect(field).toHaveFocus()
  fireEvent.keyDown(field, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('reveals expanded controls without forcing the keyboard open', async () => {
  render(<Host />)
  openLens()
  const summary = screen.getByText('写下我想要的选法')
  const panel = summary.closest('details')!
  panel.scrollIntoView = vi.fn()
  summary.focus()
  fireEvent.click(summary)
  await waitFor(() => expect(panel.scrollIntoView).toHaveBeenCalledOnce())
  expect(summary).toHaveFocus()
})
