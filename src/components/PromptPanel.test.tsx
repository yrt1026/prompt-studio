import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PreviewElementId, PromptBlock } from '../prompt-engine'
import PromptPanel from './PromptPanel'

const blocks: PromptBlock[] = [
  { id: 'layout', elementId: 'hero', kicker: 'LAYOUT', title: '首屏布局', text: '首屏左文右图。', effect: '文案与图片并排。' },
  { id: 'content', elementId: 'content', kicker: 'TITLE', title: '主标题', text: '将标题排成两行。', effect: '标题在逗号后换行。' },
  { id: 'description', elementId: 'description', kicker: 'COPY', title: '产品描述', text: '在标题下补充用途。', effect: '小字写明适用场景。' },
  { id: 'visual', elementId: 'visual', kicker: 'ART', title: '产品图', text: '右侧展示耳机。', effect: '耳机占据右半屏。' },
  { id: 'action', elementId: 'action', kicker: 'CTA', title: '行动按钮', text: '用墨绿色填充按钮。', effect: '深色按钮突出购买入口。' },
  { id: 'details', elementId: 'details', kicker: 'DETAILS', title: '功能条', text: '在页底横排三项卖点。', effect: '卖点分成三列。' },
]
const prompt = '制作一个产品页。\n\n' + blocks.map(({ text }) => text).join('\n')

function Diagram({ assembledPrompt = prompt }: { assembledPrompt?: string }) {
  const [selected, select] = useState<PreviewElementId>('content')
  return (
    <PromptPanel blocks={blocks} selectedElement={selected} onSelect={select} assembledPrompt={assembledPrompt}>
      {blocks.map(({ elementId, title }) => (
        <button key={elementId} data-preview-element={elementId} aria-pressed={selected === elementId} onClick={() => select(elementId)}>
          页面：{title}
        </button>
      ))}
    </PromptPanel>
  )
}

describe('PromptPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(document, 'execCommand')
  })

  it('links all six numbered instructions and effects to the supplied sample in both directions', () => {
    render(<Diagram />)
    expect(screen.getByRole('figure', { name: '提示词拆解' })).toBeInTheDocument()
    for (const { title, text, effect } of blocks) {
      const note = screen.getByRole('button', { name: `选择${title}提示词` })
      expect(note).toHaveTextContent(/0[1-6]/)
      expect(note).toHaveAccessibleDescription(`${text} ${effect}`)
      fireEvent.click(note)
      expect(screen.getByRole('button', { name: `页面：${title}` })).toHaveAttribute('aria-pressed', 'true')
    }
    fireEvent.click(screen.getByRole('button', { name: '页面：产品描述' }))
    expect(screen.getByRole('button', { name: '选择产品描述提示词' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '选择功能条提示词' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('uses local coordinates for outward-facing leaders and updates them when the page reflows', () => {
    let resize = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resize = callback }
      observe() {}
      disconnect = disconnect
    })
    let headingTop = 225
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('prompt-plate__drawing')) return new DOMRect(50, 100, 1200, 500)
      if (this.classList.contains('prompt-plate__sample')) return new DOMRect(300, 100, 700, 500)
      if (this.dataset.previewElement === 'content') return new DOMRect(340, headingTop, 240, 80)
      if (this.dataset.previewElement === 'visual') return new DOMRect(680, 200, 300, 260)
      if (this.dataset.plateLabel === 'content') return new DOMRect(50, 130, 190, 30)
      if (this.dataset.plateLabel === 'visual') return new DOMRect(1060, 300, 190, 30)
      return new DOMRect()
    })

    const { container, unmount } = render(<Diagram />)
    const heading = container.querySelector('[data-leader="content"]')
    const visual = container.querySelector('[data-leader="visual"]')
    expect(heading?.querySelector('path')).toHaveAttribute('d', expect.stringMatching(/^M190 45 .*H286$/))
    expect(visual?.querySelector('path')).toHaveAttribute('d', expect.stringMatching(/^M1010 215 .*H934$/))
    expect(heading?.querySelector('circle')).toHaveAttribute('cy', '165')
    expect(visual?.querySelector('circle')).toHaveAttribute('cy', '230')
    expect(visual?.querySelector('text')).toHaveTextContent('05')
    headingTop = 250
    act(() => resize())
    expect(heading?.querySelector('circle')).toHaveAttribute('cy', '190')
    fireEvent.click(screen.getByRole('button', { name: '页面：产品图' }))
    expect(heading).toHaveAttribute('data-active', 'false')
    expect(visual).toHaveAttribute('data-active', 'true')
    unmount()
    expect(disconnect).toHaveBeenCalled()
  })

  it('opens the complete prompt and copies the exact original, including long edits and line breaks', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const edited = `${prompt}\n\n${'手动修正。'.repeat(200)}`
    render(<Diagram assembledPrompt={edited} />)
    const toggle = screen.getByRole('button', { name: '查看完整提示词' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    const field = screen.getByRole('textbox', { name: '完整提示词' })
    expect(field).toHaveAttribute('readonly')
    expect(field).toHaveValue(edited)
    fireEvent.click(screen.getByRole('button', { name: '复制提示词' }))
    expect(writeText).toHaveBeenCalledWith(edited)
    expect(await screen.findByText('已复制')).toBeVisible()
  })

  it('copies on an HTTP LAN using the browser selection without leaving the viewer open', () => {
    vi.stubGlobal('navigator', {})
    const copy = vi.fn(() => {
      const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '完整提示词' })
      return field === document.activeElement && field.value.slice(field.selectionStart, field.selectionEnd) === prompt
    })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: copy })
    render(<Diagram />)
    const button = screen.getByRole('button', { name: '复制提示词' })
    fireEvent.click(button)
    expect(copy).toHaveBeenCalledWith('copy')
    expect(screen.getByRole('status')).toHaveTextContent('已复制')
    expect(button).toHaveFocus()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('leaves the entire prompt selected with manual instructions when clipboard access is denied', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })
    Object.defineProperty(document, 'execCommand', { configurable: true, value: () => false })
    render(<Diagram />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '复制提示词' })) })
    expect(screen.getByRole('status')).toHaveTextContent('请手动复制')
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '完整提示词' })
    expect(field).toHaveFocus()
    expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(prompt)
    fireEvent.click(screen.getByRole('button', { name: '收起完整提示词' }))
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
