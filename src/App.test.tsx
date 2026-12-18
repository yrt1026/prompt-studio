import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const storageKey = 'prompt-studio:settings:v1'

beforeEach(() => {
  // Node 26 exposes a disabled global localStorage; use an isolated Web Storage instance.
  window.sessionStorage.clear()
  vi.stubGlobal('localStorage', window.sessionStorage)
})

afterEach(() => {
  Reflect.deleteProperty(document.documentElement, 'requestFullscreen')
  Reflect.deleteProperty(document, 'exitFullscreen')
  Reflect.deleteProperty(document, 'fullscreenElement')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
})

function goTo(hash: string) {
  history.replaceState(null, '', hash)
  fireEvent(window, new HashChangeEvent('hashchange'))
}

describe('Prompt Studio views', () => {
  it('opens the teaching plate by default, with hash links to the other views', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    render(<App />)
    expect(location.hash).toBe('#map')
    expect(screen.getByRole('heading', { name: '提示词爆炸图' })).toBeVisible()
    expect(screen.getByRole('link', { name: '工作台' })).toHaveAttribute('href', '#studio')
    expect(screen.getByRole('link', { name: '完整预览' })).toHaveAttribute('href', '#preview')
    expect(screen.queryByLabelText('元素检查器')).not.toBeInTheDocument()
    expect(screen.queryByText('运行历史')).not.toBeInTheDocument()

    goTo('#missing')
    expect(location.hash).toBe('#map')
    expect(screen.getByRole('heading', { name: '提示词爆炸图' })).toBeVisible()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('uses the same six numbered elements on the map and in the inspector', () => {
    render(<App />)
    const labels = screen.getAllByRole('button', { name: /^选择.+提示词$/ })
    const references = labels.map((label) => label.textContent)
    expect(references).toEqual(['01主标题', '02正文', '03行动按钮', '04版式结构', '05产品视觉', '06卖点区'])
    goTo('#studio')
    const options = screen.getAllByRole('option')
    expect(options.map((option) => option.textContent?.replace(/\s/g, ''))).toEqual(references)
    expect(options.map((option) => option.getAttribute('value'))).toEqual(labels.map((label) => label.dataset.plateLabel))
  })

  it('responds to hash changes between inspector and clean preview', () => {
    goTo('#studio')
    render(<App />)
    expect(screen.getByLabelText('元素检查器')).toBeVisible()
    expect(screen.queryByRole('heading', { name: '提示词爆炸图' })).not.toBeInTheDocument()
    goTo('#preview')
    expect(screen.getByRole('link', { name: '返回爆炸图' })).toHaveAttribute('href', '#map')
    expect(screen.getByRole('link', { name: '工作台' })).toHaveAttribute('href', '#studio')
    expect(screen.queryByLabelText('元素检查器')).not.toBeInTheDocument()
    expect(screen.queryByText('运行历史')).not.toBeInTheDocument()
    goTo('#studio')
    expect(screen.getByLabelText('元素检查器')).toBeVisible()
  })

  it('updates typography, selected target and live product without losing framing or alignment', () => {
    goTo('#studio')
    render(<App />)
    const button = (name: string) => screen.getByRole('button', { name })
    const title = screen.getByRole('slider', { name: '标题字号' })
    const body = screen.getByRole('slider', { name: '正文字号' })
    expect([title, body].map((slider) => ['min', 'max', 'value'].map((key) => slider.getAttribute(key))))
      .toEqual([['36', '72', '56'], ['14', '22', '18']])
    fireEvent.click(button('Pixel'))
    fireEvent.click(button('右对齐'))
    fireEvent.change(title, { target: { value: '68' } })
    expect(screen.getByLabelText('当前元素')).toHaveValue('content')
    fireEvent.change(body, { target: { value: '21' } })
    expect(screen.getByLabelText('当前元素')).toHaveValue('description')
    fireEvent.click(screen.getByRole('button', { name: /温暖编辑/ }))
    expect(button('Pixel')).toHaveAttribute('aria-pressed', 'true')
    expect(button('右对齐')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('主色十六进制')).toHaveValue('#b65b3f')
    const page = screen.getByTestId('preview-page-current')
    expect(page).toHaveAttribute('data-preset', 'editorial')
    expect(page.style.getPropertyValue('--product-title-size')).toBe('68px')
    expect(page.style.getPropertyValue('--product-body-size')).toBe('21px')
    expect(page.style.getPropertyValue('--product-radius')).toBe('8px')
    expect(page.style.getPropertyValue('--product-accent')).toBe('#b65b3f')

    fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'content' } })
    expect(screen.getByText(/人文衬线.*68px/)).toBeVisible()
    goTo('#preview')
    expect(screen.getByTestId('preview-page-current').style.getPropertyValue('--product-title-size')).toBe('68px')
    goTo('#studio')
    expect(screen.getByLabelText('当前元素')).toHaveValue('content')
  })

  it('never propagates a partial hex value into the product or its prompt', () => {
    goTo('#studio')
    render(<App />)
    const color = screen.getByLabelText('主色十六进制')
    const page = screen.getByTestId('preview-page-current')
    fireEvent.change(color, { target: { value: '#zz' } })
    expect(color).toHaveAttribute('aria-invalid', 'true')
    expect(page.style.getPropertyValue('--product-accent')).toBe('#54685d')
    fireEvent.blur(color)
    expect(color).toHaveValue('#54685d')
    fireEvent.change(color, { target: { value: '#ff1ea0' } })
    expect(screen.getByLabelText('当前元素')).toHaveValue('action')
    expect(page.style.getPropertyValue('--product-accent')).toBe('#ff1ea0')
    expect(screen.getByText(/主色 #ff1ea0/)).toBeVisible()
  })

  it('compares against a neutral reference only in studio', () => {
    goTo('#studio')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /暗色技术/ }))
    fireEvent.click(screen.getByRole('button', { name: '对比样式' }))
    const before = screen.getByTestId('preview-page-before')
    expect(before).toHaveAttribute('data-preset', 'neutral')
    expect(before.querySelector('[data-highlighted="true"]')).toBeNull()
    expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'technical')
    expect(screen.getByText('调整前')).toBeVisible()
    expect(screen.getByText('当前版本')).toBeVisible()
    goTo('#preview')
    expect(screen.queryByTestId('preview-page-before')).not.toBeInTheDocument()
    expect(screen.getByTestId('preview-page-current').querySelector('[data-highlighted="true"]')).toBeNull()
    goTo('#studio')
    fireEvent.click(screen.getByRole('button', { name: '退出对比' }))
    expect(screen.queryByTestId('preview-page-before')).not.toBeInTheDocument()
  })

  it('keeps the baseline read-only while the current sample remains selectable', () => {
    goTo('#studio')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '对比样式' }))
    const baseline = screen.getByTestId('preview-page-before')
    const current = screen.getByTestId('preview-page-current')
    expect(baseline.querySelector('[data-preview-element], [tabindex], [role="button"], button, a[href]')).toBeNull()
    fireEvent.click(within(baseline).getByText('探索静听一号'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByLabelText('当前元素')).toHaveValue('hero')
    fireEvent.click(within(current).getByRole('button', { name: '探索静听一号' }))
    expect(screen.getByLabelText('当前元素')).toHaveValue('action')
  })

  it('edits only the selected prompt wording and keeps live parameters current', () => {
    goTo('#studio')
    render(<App />)
    fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'content' } })
    fireEvent.click(screen.getByRole('button', { name: '修正提示词' }))
    expect(screen.getByText(/仅修改提示词，不改变商品页/)).toBeVisible()
    const input = screen.getByLabelText('修正主标题提示词')
    expect(input).toHaveValue('标题用「让每一程，都有自己的节奏。」')
    fireEvent.change(input, { target: { value: '标题改为「清晨」。' } })
    fireEvent.change(screen.getByRole('slider', { name: '标题字号' }), { target: { value: '62' } })
    expect(screen.getByText(/标题改为「清晨」。.*62px/)).toBeVisible()
    expect(screen.getByTestId('preview-page-current')).not.toHaveTextContent('清晨')
    fireEvent.click(screen.getByRole('button', { name: '还原自动文案' }))
    expect(screen.getByText(/让每一程，都有自己的节奏。.*62px/)).toBeVisible()
  })

  it('restores the settings and copy on reload and clears both on confirmed reset', () => {
    goTo('#studio')
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /温暖编辑/ }))
    fireEvent.change(screen.getByRole('slider', { name: '正文字号' }), { target: { value: '22' } })
    fireEvent.click(screen.getByRole('button', { name: '修正提示词' }))
    fireEvent.change(screen.getByLabelText('修正正文提示词'), { target: { value: '为跑步场景写一句话。' } })
    unmount()
    const saved = JSON.parse(localStorage.getItem(storageKey)!)
    expect(saved).toMatchObject({ version: 1, presetId: 'editorial', selectedElement: 'description',
      config: { bodySize: 22 }, manualEdits: { description: '为跑步场景写一句话。' } })
    expect(saved).not.toHaveProperty('runs')
    render(<App />)
    expect(screen.getByText(/为跑步场景写一句话。.*22px/)).toBeVisible()
    expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'editorial')
    fireEvent.click(screen.getByRole('button', { name: '恢复默认' }))
    fireEvent.click(screen.getByRole('button', { name: '确认重置' }))
    expect(screen.getByRole('slider', { name: '正文字号' })).toHaveValue('18')
    expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'neutral')
    expect(JSON.parse(localStorage.getItem(storageKey)!)).toMatchObject({ selectedElement: 'hero', manualEdits: {} })
  })

  it('keeps the studio usable when the browser blocks Web Storage', () => {
    goTo('#studio')
    const blocked = vi.fn(() => { throw new DOMException('Access denied', 'SecurityError') })
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /温暖编辑/ }))
    expect(screen.getByText(/无法保存/)).toBeVisible()
    expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'editorial')
  })

  it('keeps the site visible and the switcher dismissible if fullscreen is unavailable or denied', async () => {
    goTo('#preview')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '全屏' }))
    expect(await screen.findByText(/已切换为专注预览/)).toBeVisible()
    expect(screen.queryByRole('link', { name: '工作台' })).not.toBeInTheDocument()
    expect(screen.getByTestId('preview-page-current')).toBeVisible()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('link', { name: '工作台' })).toBeVisible()

    const request = vi.fn().mockRejectedValue(new Error('not allowed'))
    Object.assign(document.documentElement, { requestFullscreen: request })
    Object.assign(document, { exitFullscreen: vi.fn() })
    fireEvent.click(screen.getByRole('button', { name: '全屏' }))
    fireEvent.click(await screen.findByRole('button', { name: '退出专注预览' }))
    expect(request).toHaveBeenCalledOnce()
    expect(screen.getByRole('link', { name: '工作台' })).toBeVisible()
  })

  it('uses native fullscreen from the preview and tracks browser exit and navigation', async () => {
    goTo('#preview')
    const setFullscreen = (node: Element | null) => {
      Object.assign(document, { fullscreenElement: node })
      document.dispatchEvent(new Event('fullscreenchange'))
    }
    const request = vi.fn(async () => setFullscreen(document.documentElement))
    const exit = vi.fn(async () => setFullscreen(null))
    Object.assign(document.documentElement, { requestFullscreen: request })
    Object.assign(document, { exitFullscreen: exit })
    render(<App />)
    expect(request).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '全屏' }))
    expect(screen.queryByRole('link', { name: '工作台' })).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: '退出全屏' }))
    expect(exit).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: '全屏' }))
    Object.assign(document, { fullscreenElement: null })
    fireEvent(document, new Event('fullscreenchange'))
    expect(screen.getByRole('link', { name: '工作台' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '全屏' }))
    goTo('#studio')
    expect(exit).toHaveBeenCalledTimes(2)
  })

  it('discards malformed, unknown or out-of-range browser settings instead of displaying them', () => {
    goTo('#studio')
    const start = render(<App />)
    start.unmount()
    const valid = { ...JSON.parse(localStorage.getItem(storageKey)!), presetId: 'technical' }
    const errors = [
      'not JSON', '[]', 'null',
      ...[
        { version: 2 }, { presetId: 'constructor' }, { selectedElement: 'made-up' },
        { manualEdits: { visual: 'x'.repeat(65) } }, { manualEdits: { visual: 54 } },
        { manualEdits: { unknown: 'text' } }, { runs: ['forbidden'] },
        ...[{ titleSize: 73 }, { bodySize: 13 }, { cornerRadius: 3 }, { primaryColor: 'red' },
          { density: [] }, { deviceFrame: 'unknown' }, { typography: null }, { shadow: false }, { heroAlignment: 0 }]
          .map((partial) => ({ config: { ...valid.config, ...partial } })),
      ].map((change) => JSON.stringify({ ...valid, ...change })),
    ]
    for (const raw of errors) {
      localStorage.setItem(storageKey, raw)
      const { unmount } = render(<App />)
      expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'neutral')
      expect(localStorage.getItem(storageKey)).not.toContain('forbidden')
      unmount()
    }
  })

  it('reveals the related wording on explicit selection without jumping on every slider tick', () => {
    goTo('#studio')
    render(<App />)
    const inspector = screen.getByLabelText('元素检查器')
    inspector.scrollTop = 250
    fireEvent.change(screen.getByRole('slider', { name: '正文字号' }), { target: { value: '20' } })
    expect(inspector.scrollTop).toBe(250)
    fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'visual' } })
    expect(inspector.scrollTop).toBe(0)
    expect(screen.getByText(/展示一对无线耳机与充电盒/)).toBeVisible()
  })
})
