import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { domToBlob } from 'modern-screenshot'
import { describe, entries, parseRef, refHash } from './catalog'
import ReferenceLibrary from './ReferenceLibrary'

vi.mock('modern-screenshot', () => ({ domToBlob: vi.fn() }))

const entry = entries[0]

function setup() {
  history.replaceState(null, '', `/studio/?private=1${refHash(entry)}`)
  render(<ReferenceLibrary hash={location.hash} />)
  fireEvent.change(screen.getByLabelText('主色十六进制'), { target: { value: '#7a4321' } })
  const { sample } = parseRef(location.hash)!
  return describe(entry, sample)
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'execCommand')
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
  history.replaceState(null, '', '/')
})

it('copies exactly the selected scope or a portable v1 link without page query parameters', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const brief = setup()
  expect(screen.queryByText('复制完整提示词')).toBeVisible()
  for (const [name, content] of [
    ['复制完整提示词', brief.prompt], ['仅复制配色', brief.palettePrompt],
    ['复制参考链接', `${location.origin}/studio/${location.hash}`],
  ]) {
    fireEvent.click(screen.getByRole('button', { name }))
    expect(writeText).toHaveBeenLastCalledWith(content)
    expect(await screen.findByText(`已${name.replace('仅', '')}`)).toBeVisible()
  }
  expect(brief.prompt).toContain('#7a4321')
  expect(screen.getByLabelText('提示词预览')).toHaveTextContent(brief.prompt.replaceAll('\n', ' '))
  fireEvent.click(screen.getByRole('button', { name: '仅配色' }))
  expect(screen.getByLabelText('提示词预览').querySelector('p')?.textContent).toBe(brief.palettePrompt)
})

it('uses the synchronous LAN fallback, returning focus when it succeeds', async () => {
  vi.stubGlobal('navigator', {})
  const brief = setup()
  const execCommand = vi.fn(() => (document.activeElement as HTMLTextAreaElement).value === brief.palettePrompt)
  Object.assign(document, { execCommand })
  const button = screen.getByRole('button', { name: '仅复制配色' })
  fireEvent.click(button)
  expect(execCommand).toHaveBeenCalledWith('copy')
  expect(await screen.findByText('已复制配色')).toBeVisible()
  expect(button).toHaveFocus()
})

it('leaves only the requested text selected when both copy paths are denied', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
  const brief = setup()
  fireEvent.click(screen.getByRole('button', { name: '仅复制配色' }))
  const field = await screen.findByLabelText<HTMLTextAreaElement>('手动复制配色')
  expect(field).toHaveFocus()
  expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(brief.palettePrompt)
  fireEvent.keyDown(field, { key: 'Escape' })
  expect(screen.getByRole('button', { name: '仅复制配色' })).toHaveFocus()
})

it('downloads the current self-contained description, not a link to this browser', async () => {
  const brief = setup()
  const createObjectURL = vi.fn((_blob: Blob) => 'blob:reference')
  Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
  const names: string[] = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.href).toBe('blob:reference')
    names.push(this.download)
  })
  for (const [label, text, extension] of [['Markdown', brief.markdown, 'md'], ['JSON', brief.json, 'json']]) {
    const button = screen.queryByRole('button', { name: `下载 ${label}` })
    expect(button).toBeVisible()
    fireEvent.click(button!)
    expect(names.at(-1)).toBe(`${entry.id}-v1.${extension}`)
    expect(await screen.findByText(`已请求下载 ${entry.id}-v1.${extension}`)).toHaveAttribute('role', 'status')
    const reader = new FileReader()
    const body = new Promise(resolve => { reader.onload = () => resolve(reader.result) })
    reader.readAsText(createObjectURL.mock.calls.at(-1)![0])
    expect(await body).toBe(text)
  }
})

it('only captures the live specimen and recovers from a failed PNG without implying success', async () => {
  setup()
  const capture = vi.mocked(domToBlob).mockRejectedValueOnce(new Error('Canvas denied'))
  const button = screen.queryByRole('button', { name: '下载 PNG' })
  expect(button).toBeVisible()
  fireEvent.click(button!)
  expect(await screen.findByRole('alert')).toHaveTextContent('PNG 生成失败')
  expect(button).toBeEnabled()
  const node = capture.mock.calls[0][0] as unknown as HTMLElement
  expect(node.querySelector('[data-atlas-trace]')).toBeInTheDocument()
  expect(node).not.toHaveTextContent(/复制|调整样例|下载/)

  const png = new Blob(['image'], { type: 'image/png' })
  capture.mockResolvedValueOnce(png)
  const createObjectURL = vi.fn(() => 'blob:png')
  Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  fireEvent.click(button!)
  expect(await screen.findByText(`已请求下载 ${entry.id}-v1.png`)).toHaveAttribute('role', 'status')
  expect(createObjectURL).toHaveBeenCalledWith(png)
  expect(screen.queryByRole('alert')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '恢复默认' }))
  expect(screen.queryByText(/已请求下载/)).toBeNull()
})
