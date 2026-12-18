import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { initial } from './history'
import { assemble, instruction } from './prompts'
import { PromptSheet } from './PromptSheet'

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'execCommand')
})

it('exports the current whole prompt and the focused part, not the effect notes', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const design = { ...initial.present, edits: { ring: '给弧段留白。' } }
  render(<PromptSheet design={design} selected="ring" />)
  fireEvent.click(screen.getByRole('button', { name: '完整提示词' }))
  fireEvent.click(screen.getByRole('button', { name: '复制提示词' }))
  expect(writeText).toHaveBeenCalledWith(assemble(design))
  expect(await screen.findByText('已复制')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /当前段落/ }))
  expect(screen.getByRole('textbox')).toHaveValue(instruction(design, 'ring'))
  fireEvent.click(screen.getByRole('button', { name: '关闭' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('selects the exact text for LAN copy and preserves the selection when permission is denied', () => {
  vi.stubGlobal('navigator', {})
  const copy = vi.fn(() => false)
  Object.defineProperty(document, 'execCommand', { value: copy, configurable: true })
  render(<PromptSheet design={initial.present} selected="ring" />)
  fireEvent.click(screen.getByRole('button', { name: '完整提示词' }))
  fireEvent.click(screen.getByRole('button', { name: '复制提示词' }))
  expect(copy).toHaveBeenCalledWith('copy')
  const field = screen.getByRole<HTMLTextAreaElement>('textbox')
  expect(field).toHaveFocus()
  expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(assemble(initial.present))
  expect(screen.getByRole('status')).toHaveTextContent('手动复制')
})
