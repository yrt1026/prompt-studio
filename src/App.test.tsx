import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { parseRef } from './references/catalog'
import { atlas, forma, readRoute, vela } from './projects/routes'
import VelaProject from './projects/vela/VelaProject'

const storageKey = 'prompt-studio:settings:v1'
vi.mock(import('./projects/vela/VelaProject'), async importOriginal => ({
  default: vi.fn((await importOriginal()).default),
}))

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
  it('resolves all VELA views and only accepts known-part learning links without changing old routes', () => {
    for (const view of ['preview', 'map', 'studio'] as const) {
      history.replaceState(null, '', vela.links[view])
      expect(readRoute()).toMatchObject({ project: vela, view })
    }
    history.replaceState(null, '', '#vela/map/tone')
    expect(readRoute()).toMatchObject({ project: vela, view: 'map', focus: 'tone' })
    history.replaceState(null, '', '#vela/map/not-a-part')
    expect(readRoute()).toBeNull()
    history.replaceState(null, '', '#atlas/map')
    expect(readRoute()).toMatchObject({ project: atlas, view: 'map' })
    history.replaceState(null, '', '#preview')
    expect(readRoute()).toMatchObject({ project: forma, view: 'preview' })
  })

  it('keeps one app draft across VELA routes and passes focus only on contextual map links', async () => {
    const shell = vi.mocked(VelaProject).mockImplementation(({ view, focus }) => <div>{view}:{focus ?? 'base'}</div>)
    render(<App />)
    goTo('#vela/map/tone')
    await screen.findByText('map:tone')
    const [contextual] = shell.mock.calls.at(-1)!
    expect(contextual.focus).toBe('tone')

    goTo('#vela/studio')
    await screen.findByText('studio:base')
    const [studio] = shell.mock.calls.at(-1)!
    expect(studio.draft).toBe(contextual.draft)
    expect(Object.hasOwn(studio, 'focus')).toBe(false)

    goTo('#vela/preview')
    await screen.findByText('preview:base')
    expect(shell.mock.calls.at(-1)![0].draft).toBe(contextual.draft)
    expect(screen.getByRole('navigation', { name: '切换视图' })).toBeVisible()
    expect(localStorage.getItem('prompt-studio:vela:v1')).toBeNull()
  })

  it('keeps a contextual VELA address on the selected part without adding visits or changing the plain map', async () => {
    goTo('#vela/map/nav')
    const length = history.length
    const first = render(<App />)
    expect(await screen.findByRole('heading', { name: '顶部导航栏' })).toBeVisible()
    document.documentElement.scrollTop = 125
    fireEvent.click(screen.getByRole('button', { name: '标注 04：影像色调' }))
    expect(location.hash).toBe('#vela/map/tone')
    expect(await screen.findByRole('heading', { name: '影像色调' })).toBeVisible()
    expect(document.documentElement.scrollTop).toBe(125)
    goTo('#vela/map/nav')
    expect(await screen.findByRole('heading', { name: '顶部导航栏' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: '05 图文编排' }))
    expect(location.hash).toBe('#vela/map/story')
    expect(history.length).toBe(length)
    first.unmount()
    localStorage.clear()
    render(<App />)
    expect(await screen.findByRole('heading', { name: '图文编排' })).toBeVisible()
    goTo('#vela/map')
    document.documentElement.scrollTop = 75
    fireEvent.click(screen.getByRole('button', { name: '01 顶部导航栏' }))
    expect(screen.getByRole('heading', { name: '顶部导航栏' })).toBeVisible()
    expect(document.documentElement.scrollTop).toBe(75)
    expect(location.hash).toBe('#vela/map')
    expect(history.length).toBe(length)
  })

  it('leads with one POSTE 05 entrance before MUSE, VELA, ATLAS and FORMA', () => {
    render(<App />)
    const projects = screen.getAllByRole('article')
    expect(projects).toHaveLength(5)
    const poste = within(projects[0])
    expect(poste.getByRole('heading', { name: /POSTE.*海边邮局/ })).toBeVisible()
    expect(poste.getByText('05')).toBeVisible()
    expect(poste.getByRole('link')).toHaveAccessibleName('去挑信')
    expect(poste.getByRole('link')).toHaveAttribute('href', '#poste')
    const muse = within(projects[1])
    expect(muse.getByRole('heading')).toHaveTextContent('MUSE')
    expect(muse.getByText('04')).toBeVisible()
    expect(muse.getByRole('link', { name: /漫游/ })).toHaveAttribute('href', '#muse/walk')
    expect(muse.getByRole('link', { name: '画墙' })).toHaveAttribute('href', '#muse/wall')
    expect(muse.getByRole('link', { name: '二选一' })).toHaveAttribute('href', '#muse/pair')
    const vela = within(projects[2])
    expect(vela.getByRole('heading')).toHaveTextContent('VELA GT')
    expect(vela.getByRole('link', { name: '成品预览' })).toHaveAttribute('href', '#vela/preview')
    expect(vela.getByRole('link', { name: '爆炸图' })).toHaveAttribute('href', '#vela/map')
    expect(vela.getByRole('link', { name: '工作台' })).toHaveAttribute('href', '#vela/studio')
    expect(projects.map(project => project.textContent)).toEqual(expect.arrayContaining([
      expect.stringContaining('ATLAS'), expect.stringContaining('FORMA AUDIO'), expect.stringContaining('VELA GT'),
    ]))
  })

  it('opens POSTE at its own address and returns unknown subpaths to the archive', async () => {
    goTo('#poste')
    expect(readRoute()).toEqual({ view: 'poste' })
    render(<App />)
    const back = await screen.findByRole('link', { name: /返回项目档案/ }, { timeout: 3000 })
    expect(back).toHaveAttribute('href', '#projects')
    expect(location.hash).toBe('#poste')
    expect(document.title).toBe('POSTE · 海边邮局')
    goTo('#poste/studio')
    expect(location.hash).toBe('#projects')
    expect(document.title).toBe('项目档案 — Prompt Studio')
  })

  it('opens the archive without writing FORMA settings and keeps direct ATLAS and FORMA links', async () => {
    const { container } = render(<App />)
    expect(location.hash).toBe('#projects')
    expect(screen.getByRole('heading', { name: '项目档案' })).toBeVisible()
    const projects = screen.getAllByRole('article')
    for (const [name, prefix] of [['ATLAS', '#atlas/'], ['FORMA AUDIO', '#']] as const) {
      const project = projects.find(article => article.textContent?.includes(name))!
      const entry = within(project)
      expect(entry.getByRole('heading')).toHaveTextContent(name)
      expect(entry.getByRole('link', { name: '成品预览' })).toHaveAttribute('href', `${prefix}preview`)
      expect(entry.getByRole('link', { name: '爆炸图' })).toHaveAttribute('href', `${prefix}map`)
      expect(entry.getByRole('link', { name: '工作台' })).toHaveAttribute('href', `${prefix}studio`)
    }
    await waitFor(() => expect(container.querySelector('[inert] .atlas-dashboard')).toBeInTheDocument(), { timeout: 3000 })
    const index = within(screen.getByRole('navigation', { name: '浏览' }))
    expect(index.getByRole('link', { name: '项目档案' })).toHaveAttribute('aria-current', 'page')
    expect(index.getByRole('link', { name: '参考库' })).toHaveAttribute('href', '#references')
    expect(screen.getAllByRole('link')).toHaveLength(15)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(localStorage.getItem(storageKey)).toBeNull()
  })

  it('keeps a broken reference URL visible and offers a path to the library without reading projects', async () => {
    const blocked = vi.fn(() => { throw new Error('blocked') })
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    const broken = '#ref/PS-ATLAS-CHART-001/v99'
    goTo(broken)
    render(<App />)
    expect(location.hash).toBe(broken)
    expect(await screen.findByRole('heading', { name: '无法打开这条参考' }, { timeout: 3000 })).toBeVisible()
    expect(screen.getByRole('link', { name: '返回参考库' })).toHaveAttribute('href', '#references')
    goTo('#references')
    expect(await screen.findByRole('heading', { name: '参考库' })).toBeVisible()
    expect(screen.getByRole('link', { name: '项目档案' })).toHaveAttribute('href', '#projects')
    expect(document.title).toContain('参考库')
    expect(blocked).not.toHaveBeenCalled()
  })

  it('reopens the original v1 address after changing parameters in that history slot', async () => {
    const original = '#ref/PS-ATLAS-CHART-001/v1'
    goTo(original)
    const { container } = render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: '曜石黑' }, { timeout: 3000 }))
    const edited = location.hash
    expect(edited).not.toBe(original)
    expect(container.querySelector('[data-theme="obsidian"]')).toBeVisible()
    goTo(original)
    expect(container.querySelector('[data-theme="precision"]')).toBeVisible()
    goTo(edited)
    expect(container.querySelector('[data-theme="obsidian"]')).toBeVisible()
  })

  it('keeps the FORMA teaching plate at #map and returns to the archive for unknown links', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    goTo('#map')
    render(<App />)
    expect(location.hash).toBe('#map')
    expect(screen.getByRole('heading', { name: '提示词爆炸图' })).toBeVisible()
    expect(screen.getByRole('link', { name: '工作台' })).toHaveAttribute('href', '#studio')
    expect(screen.getByRole('link', { name: '完整预览' })).toHaveAttribute('href', '#preview')
    expect(screen.getByRole('link', { name: '返回项目档案' })).toHaveAttribute('href', '#projects')
    expect(screen.queryByLabelText('元素检查器')).not.toBeInTheDocument()
    expect(screen.queryByText('运行历史')).not.toBeInTheDocument()

    for (const hash of ['#missing', '#atlas/missing', '#studio/more']) {
      goTo(hash)
      expect(location.hash).toBe('#projects')
      expect(screen.getByRole('heading', { name: '项目档案' })).toBeVisible()
    }
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('routes the ATLAS preview dock back to its own tools without touching FORMA edits', async () => {
    goTo('#studio')
    const { container } = render(<App />)
    expect(screen.getByRole('link', { name: '返回项目档案' })).toHaveAttribute('href', '#projects')
    fireEvent.change(screen.getByRole('slider', { name: '标题字号' }), { target: { value: '64' } })
    const saved = localStorage.getItem(storageKey)
    goTo('#projects')
    goTo('#atlas/preview')
    const dock = screen.getByRole('navigation', { name: '切换视图' })
    expect(within(dock).getByRole('link', { name: '返回爆炸图' })).toHaveAttribute('href', '#atlas/map')
    expect(within(dock).getByRole('link', { name: '工作台' })).toHaveAttribute('href', '#atlas/studio')
    await waitFor(() => expect(container.querySelector('.ps-site .atlas-dashboard')).toHaveTextContent('经营概览'), { timeout: 3000 })
    expect(container.querySelectorAll('.ps-site .ps-dock')).toHaveLength(1)
    expect(container.querySelector('.ps-atlas-preview > .ps-dock')).toBe(dock)
    expect(container.querySelector('.ps-atlas-preview > .ps-atlas-scroll > .atlas-dashboard')).toBeInTheDocument()
    for (const [view, title] of [['map', '爆炸图'], ['studio', '工作台']]) {
      goTo(`#atlas/${view}`)
      expect(document.title).toContain(title)
      expect(dock).not.toBeInTheDocument()
      await waitFor(() => expect(container.querySelector('a[href="#projects"]')).toBeInTheDocument())
      expect(container.querySelector('a[href="#atlas/preview"]')).toBeInTheDocument()
    }
    expect(localStorage.getItem(storageKey)).toBe(saved)
    goTo('#studio')
    expect(screen.getByRole('slider', { name: '标题字号' })).toHaveValue('64')
  })

  it('links the selected FORMA part with its design, but not private prose or project writes', async () => {
    goTo('#studio')
    render(<App />)
    fireEvent.change(screen.getByRole('slider', { name: '正文字号' }), { target: { value: '21' } })
    fireEvent.click(screen.getByRole('button', { name: '修正提示词' }))
    fireEvent.change(screen.getByLabelText('修正正文提示词'), { target: { value: 'private' } })
    const link = screen.queryByRole('link', { name: '提取参考' })
    expect(link).toBeVisible()
    const hash = link!.getAttribute('href')!
    expect(decodeURIComponent(hash)).not.toContain('private')
    expect(parseRef(hash)).toMatchObject({ entry: { key: 'content' }, sample: { config: { bodySize: 21 } } })
    goTo('#map')
    expect(screen.getByRole('link', { name: '提取参考' })).toHaveAttribute('href', hash)
    const saved = localStorage.getItem(storageKey)
    goTo(hash)
    expect(await screen.findByText(parseRef(hash)!.entry.id, {}, { timeout: 3000 })).toBeVisible()
    expect(localStorage.getItem(storageKey)).toBe(saved)
    goTo('#studio')
    expect(screen.getByRole('slider', { name: '正文字号' })).toHaveValue('21')
    expect(screen.getByLabelText('当前元素')).toHaveValue('description')
    expect(screen.getByText(/private/)).toBeVisible()
  })

  it('uses the same six numbered elements on the map and in the inspector', () => {
    goTo('#map')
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
    goTo('#projects')
    goTo('#studio')
    expect(blocked.mock.calls.flat()).not.toContain('prompt-studio:atlas:v1')
    expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'editorial')
  })

  it('retains unsaved project edits and snapshots only for this App when storage is blocked', async () => {
    const blocked = vi.fn(() => { throw new DOMException('Access denied', 'SecurityError') })
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    goTo('#projects')
    const { unmount } = render(<App />)
    expect(blocked).not.toHaveBeenCalled()
    goTo('#atlas/studio')
    const target = await screen.findByLabelText('当前元素', {}, { timeout: 3000 })
    fireEvent.change(target, { target: { value: 'curve' } })
    fireEvent.change(screen.getByLabelText('曲线线宽'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: '快照' }))
    fireEvent.change(screen.getByLabelText('快照名称'), { target: { value: '加粗版' } })
    fireEvent.click(screen.getByRole('button', { name: '保存快照' }))
    fireEvent.click(screen.getByRole('button', { name: '关闭' }))
    expect(blocked.mock.calls.flat()).not.toContain(storageKey)

    goTo('#projects')
    expect(target).not.toBeInTheDocument()
    expect(fireEvent.keyDown(window, { ctrlKey: true, key: 'z' })).toBe(true)
    goTo('#studio')
    const title = screen.getByRole('slider', { name: '标题字号' })
    fireEvent.change(title, { target: { value: '64' } })
    goTo('#atlas/studio')
    expect(title).not.toBeInTheDocument()
    expect(await screen.findByLabelText('当前元素')).toHaveValue('curve')
    expect(screen.getByLabelText('曲线线宽')).toHaveValue('5')
    fireEvent.click(screen.getByRole('button', { name: '快照' }))
    expect(screen.getByRole('button', { name: '恢复：加粗版' })).toBeVisible()
    goTo('#projects')
    goTo('#studio')
    expect(screen.getByRole('slider', { name: '标题字号' })).toHaveValue('64')

    unmount()
    render(<App />)
    expect(screen.getByRole('slider', { name: '标题字号' })).toHaveValue('56')
    goTo('#atlas/studio')
    expect(await screen.findByLabelText('当前元素')).toHaveValue('trend')
    fireEvent.click(screen.getByRole('button', { name: '快照' }))
    expect(screen.queryByRole('button', { name: '恢复：加粗版' })).not.toBeInTheDocument()
  })

  it.each(['#preview', '#atlas/preview'])('keeps %s usable if fullscreen is unavailable or denied', async hash => {
    goTo(hash)
    const { container } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '全屏' }))
    expect(await screen.findByText(/已切换为专注预览/)).toBeVisible()
    expect(screen.queryByRole('link', { name: '工作台' })).not.toBeInTheDocument()
    if (hash === '#preview') expect(screen.getByTestId('preview-page-current')).toBeVisible()
    else await waitFor(() => expect(container.querySelector('.ps-site .atlas-dashboard')).toBeVisible(), { timeout: 3000 })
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

  it.each(['#preview', '#atlas/preview'])('uses native fullscreen on %s and tracks browser exit and navigation', async hash => {
    goTo(hash)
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
