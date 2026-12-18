import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App'
import { defaultSample, describe, entries, parseRef, refHash } from './catalog'
import ReferenceLibrary from './ReferenceLibrary'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
  document.documentElement.scrollTop = 0
})

it('returns from the VELA map to the exact library entry on Back, Forward and reload', async () => {
  vi.stubGlobal('localStorage', window.sessionStorage)
  const writes = vi.spyOn(Storage.prototype, 'setItem')
  history.pushState({ unrelated: 1 }, '', '/studio/?private=1#references')
  const length = history.length
  const address = location.href
  const query = '  汽车  VELA  '
  const link = () => screen.getByRole('link', { name: /参数排布：带我去图上看看/ })
  const view = render(<App />)
  await screen.findByRole('searchbox')
  fireEvent.click(screen.getByRole('button', { name: 'VELA' }))
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: query } })
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '页面结构' } })
  link().focus()
  document.documentElement.scrollTop = 456
  fireEvent.click(link(), { detail: 0 })
  await screen.findByRole('heading', { level: 2, name: '参数排布' })
  expect(location.href).toBe(address.replace('#references', '#vela/map/facts'))
  expect(document.documentElement.scrollTop).toBe(0)
  expect(history.length).toBe(length + 1)

  async function expectLibrary() {
    expect(await screen.findByRole('searchbox')).toHaveValue(query)
    expect(screen.getByRole('button', { name: 'VELA' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('combobox')).toHaveValue('页面结构')
    expect(screen.getByRole('status')).toHaveTextContent('3 条参考')
    expect(link()).toHaveFocus()
    expect(document.documentElement.scrollTop).toBe(456)
    expect(location.href).toBe(address)
    expect(history.state).toMatchObject({ unrelated: 1 })
  }
  history.back()
  await expectLibrary()
  history.forward()
  await screen.findByRole('heading', { level: 2, name: '参数排布' })
  history.back()
  await expectLibrary()
  view.unmount()
  document.documentElement.scrollTop = 0
  render(<App />)
  await expectLibrary()
  expect(history.length).toBe(length + 1)
  expect(JSON.stringify(writes.mock.calls)).not.toContain(query)
})

async function jumpToShelf(delta: number) {
  await act(async () => {
    const popped = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }))
    history.go(delta)
    await popped
  })
  expect(location.hash).toBe('#references')
}

it('restores each shelf on direct history jumps between identical #references fragments', async () => {
  vi.stubGlobal('localStorage', window.sessionStorage)
  history.pushState(null, '', '#references')
  render(<App />)
  const search = await screen.findByRole('searchbox')
  fireEvent.click(screen.getByRole('button', { name: 'VELA' }))
  fireEvent.change(search, { target: { value: '像海报' } })
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '页面结构' } })
  document.documentElement.scrollTop = 230
  fireEvent.click(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ }))
  await screen.findByRole('heading', { level: 2, name: '首屏构图' })
  fireEvent.click(screen.getByRole('link', { name: '参考库' }))
  const next = await screen.findByRole('searchbox')
  expect(next).toHaveValue('')
  fireEvent.change(next, { target: { value: '冷雾蓝灰' } })
  document.documentElement.scrollTop = 420
  fireEvent.click(screen.getByRole('link', { name: /影像色调：带我去图上看看/ }))
  await screen.findByRole('heading', { level: 2, name: '影像色调' })
  history.back()
  expect(await screen.findByRole('searchbox')).toHaveValue('冷雾蓝灰')

  await jumpToShelf(-2)
  expect(screen.getByRole('searchbox')).toHaveValue('像海报')
  expect(screen.getByRole('button', { name: 'VELA' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('combobox')).toHaveValue('页面结构')
  expect(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ })).toHaveFocus()
  expect(document.documentElement.scrollTop).toBe(230)
  await jumpToShelf(2)
  expect(screen.getByRole('searchbox')).toHaveValue('冷雾蓝灰')
  expect(screen.getByRole('button', { name: '全部' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('combobox')).toHaveValue('')
  expect(screen.getByRole('link', { name: /影像色调：带我去图上看看/ })).toHaveFocus()
  expect(document.documentElement.scrollTop).toBe(420)
})

it.each(['trend', 'hero'])('supersedes a VELA return point only on same-tab %s activation', async key => {
  vi.stubGlobal('localStorage', window.sessionStorage)
  const writes = vi.spyOn(Storage.prototype, 'setItem')
  history.pushState({ other: 1 }, '', '#references')
  const view = render(<App />)
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: '像海报' } })
  fireEvent.click(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ }))
  await screen.findByRole('heading', { level: 2, name: '首屏构图' })
  history.back()
  const search = await screen.findByRole('searchbox')
  expect(search).toHaveValue('像海报')

  const entry = entries.find(item => item.key === key)!
  const query = `  ${entry.title}  `
  const link = () => screen.getByRole('link', { name: entry.title })
  fireEvent.change(search, { target: { value: query } })
  fireEvent.change(screen.getByRole('combobox'), { target: { value: entry.category } })
  fireEvent.click(screen.getByRole('button', { name: entry.project.toUpperCase() }))
  for (const modifier of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    document.addEventListener('click', event => event.preventDefault(), { once: true })
    fireEvent.click(link(), modifier)
    expect(history.state.referenceShelf.query).toBe('像海报')
  }
  document.documentElement.scrollTop = 180
  fireEvent.click(link(), { detail: 0 })
  await screen.findByRole('link', { name: '返回参考库' })
  expect(location.hash).toBe(refHash(entry))
  history.back()
  async function expectSpecimenShelf() {
    expect(await screen.findByRole('searchbox')).toHaveValue(query)
    expect(screen.getByRole('combobox')).toHaveValue(entry.category)
    expect(screen.getByRole('button', { name: entry.project.toUpperCase() })).toHaveAttribute('aria-pressed', 'true')
    expect(link()).toHaveFocus()
    expect(document.documentElement.scrollTop).toBe(180)
    expect(location.hash).toBe('#references')
    expect(history.state).toMatchObject({ other: 1 })
  }
  await expectSpecimenShelf()
  view.unmount()
  render(<App />)
  await expectSpecimenShelf()
  expect(JSON.stringify(writes.mock.calls)).not.toContain(query)
})

function scrollShelfTo(top: number) {
  document.documentElement.scrollTop = top
  fireEvent.scroll(document, { bubbles: true })
}

it('keeps live filters and scroll on Forward to a specimen and Back without refocusing an obsolete card', async () => {
  history.pushState(null, '', '#references')
  render(<App />)
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: '折线图' } })
  fireEvent.click(screen.getByRole('link', { name: entries[0].title }))
  await screen.findByRole('link', { name: '返回参考库' })
  history.back()
  const search = await screen.findByRole('searchbox')
  expect(search).toHaveValue('折线图')
  expect(screen.getByRole('link', { name: entries[0].title })).toHaveFocus()
  const length = history.length
  const replace = vi.spyOn(history, 'replaceState')
  fireEvent.change(search, { target: { value: 'FORMA' } })
  fireEvent.click(screen.getByRole('button', { name: 'FORMA' }))
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '交互' } })
  scrollShelfTo(55)
  expect(replace).not.toHaveBeenCalled()
  history.forward()
  await screen.findByRole('link', { name: '返回参考库' })
  expect(document.documentElement.scrollTop).toBe(0)
  history.back()
  expect(await screen.findByRole('searchbox')).toHaveValue('FORMA')
  expect(screen.getByRole('button', { name: 'FORMA' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('combobox')).toHaveValue('交互')
  expect(screen.getByRole('article')).toHaveTextContent('带箭头的主按钮')
  expect(document.activeElement).toBe(document.body)
  expect(location.hash).toBe('#references')
  expect(history.length).toBe(length)
  expect(document.documentElement.scrollTop).toBe(55)
})

it('keeps current filters when leaving and returning after a legacy specimen handoff', async () => {
  history.pushState(null, '', '#references')
  render(<App />)
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: '折线图' } })
  fireEvent.click(screen.getByRole('link', { name: entries[0].title }))
  await screen.findByRole('link', { name: '返回参考库' })
  history.back()
  const search = await screen.findByRole('searchbox')
  expect(search).toHaveValue('折线图')
  fireEvent.change(search, { target: { value: 'FORMA' } })
  fireEvent.click(screen.getByRole('link', { name: '项目档案' }))
  expect(await screen.findByRole('heading', { name: '项目档案' })).toBeVisible()
  history.back()
  expect(await screen.findByRole('searchbox')).toHaveValue('FORMA')
  expect(screen.getByRole('link', { name: '图文双栏首屏' })).toBeInTheDocument()
  expect(document.activeElement).toBe(document.body)
})

it('keeps the filtered legacy handoff through its in-app return link and later traversal', async () => {
  history.pushState(null, '', '#references')
  render(<App />)
  const query = '折线图'
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: query } })
  document.documentElement.scrollTop = 345
  fireEvent.click(screen.getByRole('link', { name: entries[0].title }))
  fireEvent.click(await screen.findByRole('link', { name: '返回参考库' }))
  const search = await screen.findByRole('searchbox')
  expect(search).toHaveValue(query)
  expect(screen.getByRole('link', { name: entries[0].title })).toHaveFocus()
  expect(document.documentElement.scrollTop).toBe(345)

  const replace = vi.spyOn(history, 'replaceState')
  fireEvent.change(search, { target: { value: 'FORMA' } })
  fireEvent.click(screen.getByRole('button', { name: 'FORMA' }))
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '交互' } })
  expect(replace).not.toHaveBeenCalled()
  history.back()
  await screen.findByRole('link', { name: '返回参考库' })
  history.forward()
  expect(await screen.findByRole('searchbox')).toHaveValue('FORMA')
  expect(screen.getByRole('combobox')).toHaveValue('交互')
  expect(screen.getByRole('link', { name: '带箭头的主按钮' })).toBeInTheDocument()
  expect(document.activeElement).toBe(document.body)
  history.back()
  await screen.findByRole('link', { name: '返回参考库' })
  history.forward()
  expect(await screen.findByRole('searchbox')).toHaveValue('FORMA')
  expect(document.activeElement).toBe(document.body)
})

it('keeps fresh filters and scroll through Back and Forward after returning from a direct specimen', async () => {
  history.pushState(null, '', refHash(entries[0]))
  const writes = vi.spyOn(Storage.prototype, 'setItem')
  render(<App />)
  fireEvent.click(await screen.findByRole('link', { name: '返回参考库' }))
  const search = await screen.findByRole('searchbox')
  const length = history.length
  const replace = vi.spyOn(history, 'replaceState')
  fireEvent.change(search, { target: { value: 'FORMA' } })
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '交互' } })
  scrollShelfTo(55)
  expect(replace).not.toHaveBeenCalled()
  expect(JSON.stringify(history.state ?? {})).not.toContain('FORMA')
  history.back()
  await screen.findByRole('link', { name: '返回参考库' })
  expect(document.documentElement.scrollTop).toBe(0)
  history.forward()
  expect(await screen.findByRole('searchbox')).toHaveValue('FORMA')
  expect(screen.getByRole('combobox')).toHaveValue('交互')
  expect(location.hash).toBe('#references')
  expect(document.activeElement).toBe(document.body)
  expect(writes).not.toHaveBeenCalled()
  expect(history.length).toBe(length)
  expect(document.documentElement.scrollTop).toBe(55)
})

it('scopes sibling return links and live drafts to their own shelves, even beside an empty visit', async () => {
  history.pushState(null, '', '#references')
  history.pushState(null, '', '#projects')
  history.pushState(null, '', '#references')
  render(<App />)
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: '折线图' } })
  fireEvent.click(screen.getByRole('link', { name: entries[0].title }))
  fireEvent.click(await screen.findByRole('link', { name: '返回参考库' }))
  const second = await screen.findByRole('searchbox')
  expect(second).toHaveValue('折线图')
  expect(screen.getByRole('link', { name: entries[0].title })).toHaveFocus()
  fireEvent.change(second, { target: { value: 'FORMA' } })
  await jumpToShelf(-2)
  expect(screen.getByRole('searchbox')).toHaveValue('折线图')
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'KPI' } })
  await jumpToShelf(-2)
  expect(screen.getByRole('searchbox')).toHaveValue('')
  expect(document.activeElement).toBe(document.body)
  await jumpToShelf(2)
  expect(screen.getByRole('searchbox')).toHaveValue('KPI')
  await jumpToShelf(2)
  expect(screen.getByRole('searchbox')).toHaveValue('FORMA')
})

it('corrects the small scroll shift from loading fonts on reload but respects later scrolling', async () => {
  const referenceShelf = { project: 'vela', category: '', query: '汽车', top: 828, part: 'facts' }
  history.replaceState({ referenceShelf }, '', '#references')
  try {
    for (const [shifted, expected] of [[826, 828], [450, 450]]) {
      const ready = Promise.resolve()
      Object.defineProperty(document, 'fonts', { configurable: true, value: { status: 'loading', ready } })
      const view = render(<ReferenceLibrary hash="#references" />)
      document.documentElement.scrollTop = shifted
      await ready
      expect(document.documentElement.scrollTop).toBe(expected)
      view.unmount()
    }
  } finally {
    Reflect.deleteProperty(document, 'fonts')
  }
})

it('restores only the saved entry when traversing between a specimen and different library visits', () => {
  const detail = refHash(entries[0])
  history.replaceState(null, '', detail)
  const { rerender } = render(<ReferenceLibrary hash={detail} />)
  const referenceShelf = { project: 'vela', category: '', query: '像海报', top: 250, part: 'hero' }
  history.replaceState({ referenceShelf }, '', '#references')
  rerender(<ReferenceLibrary hash="#references" visit={1} />)
  expect(screen.getByRole('searchbox')).toHaveValue('像海报')
  expect(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ })).toHaveFocus()
  expect(document.documentElement.scrollTop).toBe(250)

  history.replaceState(null, '', detail)
  rerender(<ReferenceLibrary hash={detail} visit={2} />)
  document.documentElement.scrollTop = 0
  history.replaceState(null, '', '#references')
  rerender(<ReferenceLibrary hash="#references" visit={3} />)
  expect(screen.getByRole('searchbox')).toHaveValue('')
  expect(document.activeElement).toBe(document.body)
  expect(document.documentElement.scrollTop).toBe(0)
})

it('writes a bounded return point only on same-tab VELA activation, not while searching', () => {
  history.replaceState({ other: 1 }, '', '#references')
  const { unmount } = render(<ReferenceLibrary hash="#references" />)
  const query = 'VELA'.padEnd(1000)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: query + ' ' } })
  const link = screen.getByRole('link', { name: /首屏构图：带我去图上看看/ })
  expect(history.state).toMatchObject({ other: 1 })
  // Keep jsdom on this entry after React handles the anchor click.
  document.addEventListener('click', event => event.preventDefault(), { once: true })
  fireEvent.click(link)
  expect(history.state.referenceShelf.query.length).toBe(1000)
  unmount()
  render(<ReferenceLibrary hash="#references" />)
  const search = screen.getByRole('searchbox')
  expect(search).toHaveValue(query)
  search.focus()
  document.documentElement.scrollTop = 18
  fireEvent.change(search, { target: { value: '像海报' } })
  document.addEventListener('click', event => event.preventDefault(), { once: true })
  fireEvent.click(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ }), { ctrlKey: true })
  expect(history.state.referenceShelf.query).toBe(query)
  expect(document.documentElement.scrollTop).toBe(18)
  expect(search).toHaveFocus()
})

it('falls back to the same in-memory navigation entry when history writes are blocked', async () => {
  history.replaceState(null, '', '#references')
  const navigation = { currentEntry: {} }
  vi.stubGlobal('navigation', navigation)
  const view = render(<ReferenceLibrary hash="#references" />)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '像海报' } })
  vi.spyOn(history, 'replaceState').mockImplementationOnce(() => { throw new DOMException('Blocked', 'SecurityError') })
  const navigated = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }))
  fireEvent.click(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ }))
  await navigated
  expect(location.hash).toBe('#vela/map/hero')
  view.unmount()
  const returned = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }))
  history.back()
  await returned
  const back = render(<ReferenceLibrary hash="#references" />)
  expect(screen.getByRole('searchbox')).toHaveValue('像海报')
  expect(screen.getByRole('link', { name: /首屏构图：带我去图上看看/ })).toHaveFocus()
  back.unmount()
  navigation.currentEntry = {}
  render(<ReferenceLibrary hash="#references" />)
  expect(screen.getByRole('searchbox')).toHaveValue('')
  expect(document.activeElement).toBe(document.body)
})

it('ignores malformed or mismatched library snapshots instead of applying filters, focus or scroll', () => {
  const valid = { project: 'vela', category: '页面结构', query: '参数排布', top: 300, part: 'facts' }
  for (const invalid of [
    { project: 'atlas' }, { category: null }, { query: '参数排布'.padEnd(1001) }, { query: [] },
    { top: -1 }, { top: Infinity }, { part: 'hero' }, { part: '"' },
  ]) {
    history.replaceState({ referenceShelf: { ...valid, ...invalid } }, '', '#references')
    const view = render(<ReferenceLibrary hash="#references" />)
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.getByRole('button', { name: '全部' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('combobox')).toHaveValue('')
    expect(document.activeElement).toBe(document.body)
    expect(document.documentElement.scrollTop).toBe(0)
    view.unmount()
  }
})

it('features six beginner VELA terms while keeping legacy v1 references canonical', () => {
  const { container } = render(<ReferenceLibrary hash="#references" />)
  const velaCards = [...container.querySelectorAll<HTMLElement>('[data-vela-term]')]
  expect(velaCards.map(card => card.dataset.velaTerm)).toEqual(['nav', 'hero', 'type', 'tone', 'story', 'facts'])
  expect(screen.getAllByRole('article')).toHaveLength(entries.length + 6)
  expect(screen.getAllByRole('article')[0]).toBe(velaCards[0])
  expect(within(velaCards[0]).getByRole('link', { name: /带我去图上看看/ })).toHaveAttribute('href', '#vela/map/nav')
  expect(velaCards[0]).toHaveTextContent('上面一排')
  expect(velaCards[1]).toHaveTextContent('像海报')
  const trend = container.querySelector<HTMLElement>('.rl-plate[data-key="trend"]')!
  expect(trend.querySelector('[inert][aria-hidden="true"] [data-atlas-trace]')).toBeInTheDocument()
  expect(trend).toHaveTextContent('精密白')
  expect(within(trend).getByRole('link')).toHaveAttribute('href', '#ref/PS-ATLAS-CHART-001/v1')
  const hrefs = [...container.querySelectorAll<HTMLElement>('.rl-plate')]
    .map(card => within(card).getByRole('link').getAttribute('href'))
  expect(hrefs.sort()).toEqual(entries.map(entry => refHash(entry)).sort())
})

it('illustrates each part in its own non-interactive example and links to the matching map selection', () => {
  const { container } = render(<ReferenceLibrary hash="#references" />)
  function example(part: string) {
    const card = container.querySelector<HTMLElement>(`[data-vela-term="${part}"]`)!
    expect(within(card).getByRole('link')).toHaveAttribute('href', `#vela/map/${part}`)
    expect(card).toHaveTextContent('相关说法')
    return card.querySelector<HTMLElement>('[aria-hidden="true"][data-part]')!
  }
  const nav = example('nav')
  expect(nav).toHaveTextContent(/VELA.*设计叙事.*概念参数/)
  expect(nav.querySelector('img')).toBeInTheDocument()
  const hero = example('hero')
  expect(hero).toHaveTextContent('VELA GT')
  expect(hero.querySelector('img')).toHaveAttribute('src', '/vela/front.webp')
  expect(within(example('type')).getAllByText('VELA GT')).toHaveLength(2)
  const tone = example('tone')
  expect(tone).toHaveTextContent(/暖色暮光.*冷雾蓝灰/)
  const photos = tone.querySelectorAll('img')
  expect(photos).toHaveLength(2)
  expect(photos[0].src).toBe(photos[1].src)
  const story = example('story')
  expect(story).toHaveTextContent('一线微光')
  expect(story.querySelector('img')).toBeInTheDocument()
  expect(example('facts')).toHaveTextContent(/4,960.*车身长度.*2,120.*车身宽度.*800.*概念电气架构/)
  expect(container.querySelector('[data-vela-term] [data-part] :is(button, a, [tabindex])')).toBeNull()
})

it('finds VELA by source and matches everyday descriptions or workbench choices within that source', () => {
  const { container } = render(<ReferenceLibrary hash="#references" />)
  const search = screen.getByRole('searchbox')
  function find(value: string) {
    fireEvent.change(search, { target: { value } })
    return [...container.querySelectorAll<HTMLElement>('[data-vela-term]')].map(card => card.dataset.velaTerm)
  }
  for (const source of ['VELA GT', '汽车', '纯电概念车']) {
    expect(find(source), source).toEqual(['nav', 'hero', 'type', 'tone', 'story', 'facts'])
  }
  for (const phrase of ['上面那排', '上面那一排', '顶上那排', '透明', '磨砂', '柔雾玻璃', '实色横栏']) {
    expect(find(phrase), phrase).toEqual(['nav'])
  }
  expect(find('车型')).toContain('type')
  expect(find('vela  GT 冷雾蓝灰')).toEqual(['tone'])
  expect(find('汽车 大图在上')).toEqual(['story'])
  expect(find('逐项阅读')).toEqual(['facts'])
  fireEvent.click(screen.getByRole('button', { name: 'ATLAS' }))
  expect(find('上面那排')).toEqual([])
})

it('searches related phrases and combines VELA project and category filters', () => {
  const { container } = render(<ReferenceLibrary hash="#references" />)
  const search = screen.getByRole('searchbox', { name: '搜索参考' })
  const type = screen.getByRole('combobox', { name: '参考类型' })
  fireEvent.change(search, { target: { value: '毛玻璃' } })
  expect(container.querySelectorAll('[data-vela-term]')).toHaveLength(1)
  expect(container.querySelector('[data-vela-term="nav"]')).toBeInTheDocument()
  fireEvent.change(search, { target: { value: '像海报' } })
  expect(container.querySelector('[data-vela-term="hero"]')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'VELA' }))
  fireEvent.change(search, { target: { value: '' } })
  fireEvent.change(type, { target: { value: '氛围与色调' } })
  expect(container.querySelectorAll('[data-vela-term]')).toHaveLength(1)
  expect(container.querySelector('[data-vela-term="tone"]')).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('1 条')
  expect(within(container.querySelector('[data-vela-term="tone"]')!).getByRole('link'))
    .toHaveAttribute('href', '#vela/map/tone')
})

it('combines tag or ID searches with project and type, and clears the empty state', () => {
  render(<ReferenceLibrary hash="#references" />)
  const search = screen.getByRole('searchbox', { name: '搜索参考' })
  const type = screen.getByRole('combobox', { name: '参考类型' })
  const query = (value: string) => fireEvent.change(search, { target: { value } })
  query('  ps-atlas-chart-001 ')
  expect(screen.getAllByRole('article')).toHaveLength(1)
  expect(screen.getByRole('article')).toHaveTextContent(entries[0].title)
  query('精密白 折线图')
  expect(screen.getByRole('article')).toHaveTextContent(entries[0].title)
  query('')
  fireEvent.change(type, { target: { value: '交互' } })
  fireEvent.click(screen.getByRole('button', { name: 'FORMA' }))
  expect(screen.getByRole('article')).toHaveTextContent(entries.find(item => item.key === 'action')!.title)
  expect(screen.getByRole('status')).toHaveTextContent('1 条')
  query('KPI')
  expect(screen.queryByRole('article')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '清除筛选' }))
  expect(screen.getAllByRole('article')).toHaveLength(entries.length + 6)
  expect(search).toHaveFocus()
})

it('opens a working sample with source and restores the filtered shelf on return', () => {
  const { rerender } = render(<ReferenceLibrary hash="#references" />)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '折线图' } })
  const first = entries[0]
  const link = screen.getByRole('link', { name: first.title })
  fireEvent.click(link)
  rerender(<ReferenceLibrary hash={link.getAttribute('href')!} />)
  expect(screen.queryByText(first.id)).toBeInTheDocument()
  expect(screen.getByText('v1')).toBeVisible()
  expect(screen.getByRole('heading', { name: first.title })).toHaveFocus()
  expect(screen.getByRole('slider', { name: /销售额逐日数据/ })).toBeVisible()
  expect(screen.getByRole('link', { name: /ATLAS.*本机设置/ })).toHaveAttribute('href', '#atlas/map')
  rerender(<ReferenceLibrary hash="#references" />)
  expect(screen.getByRole('searchbox')).toHaveValue('折线图')
  expect(screen.getByRole('link', { name: first.title })).toHaveFocus()
})

it('edits the actual precision chart, its resolved brief and the same history entry', () => {
  const entry = entries[0]
  const path = refHash(entry)
  history.replaceState(null, '', path)
  const length = history.length
  const { container } = render(<ReferenceLibrary hash={path} />)
  const control = (name: string) => screen.getByLabelText(name)
  const set = (name: string, value: string) => fireEvent.change(control(name), { target: { value } })
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  expect(screen.queryByLabelText('曲线线宽')).toBeVisible()
  click('曜石黑')
  expect(container.querySelector('[data-theme="obsidian"]')).toBeVisible()
  set('主色十六进制', '#aa')
  expect(control('主色十六进制')).toHaveAttribute('aria-invalid', 'true')
  set('主色十六进制', '#af40ef')
  set('曲线线宽', '5')
  set('趋势圆角', '21')
  set('填充峰值', '31')
  click('阶梯')
  click('隐藏')
  fireEvent.click(control('默认对比上期'))
  expect(container.querySelector('[data-atlas-trace]')).toHaveAttribute('stroke-width', '5')
  expect(container.querySelector('.at-plot stop')).toHaveAttribute('stop-opacity', '0.31')
  expect(container.querySelector('.at-plot line')).toBeNull()
  const { sample } = parseRef(location.hash)!
  expect(sample.config).toMatchObject({ theme: 'obsidian', trendAccent: '#af40ef', trendRadius: 21,
    fill: 31, lineWidth: 5, curve: 'step', grid: 'off', compare: false })
  expect(history.length).toBe(length)
  const brief = describe(entry, sample)
  const specs = screen.getByRole('region', { name: '规格' })
  const colors = screen.getByRole('region', { name: '配色' })
  for (const value of Object.values(brief.specs)) expect(specs).toHaveTextContent(value)
  for (const color of Object.values(brief.colors)) expect(colors).toHaveTextContent(color)
  click('恢复默认')
  expect(location.hash).toBe(path)
  expect(parseRef(location.hash)?.sample).toEqual(defaultSample(entry))
  expect(container.querySelector('[data-theme="precision"]')).toBeVisible()
})

it('exposes dials for the selected element only, across both source projects', () => {
  const { rerender } = render(<ReferenceLibrary hash="#references" />)
  for (const [key, label, value, property] of [
    ['channels', '环带宽度', 29, 'ringWidth'], ['metrics', '微图线宽', 4, 'sparkWidth'],
    ['orders', '最小行高', 60, 'rowHeight'], ['drawer', '基础字号', 16, 'fontSize'],
    ['palette', '填充峰值', 18, 'fill'], ['navigation', '展开宽度', 228, 'navWidth'],
    ['linkage', '趋势圆角', 17, 'trendRadius'], ['hero', '标题字号', 44, 'titleSize'],
    ['content', '正文字号', 21, 'bodySize'], ['visual', '圆角', 20, 'cornerRadius'],
    ['action', '圆角', 10, 'cornerRadius'],
  ] as const) {
    const entry = entries.find(item => item.key === key)!
    rerender(<ReferenceLibrary hash={refHash(entry)} />)
    const controls = within(screen.getByRole('region', { name: '调整样例' }))
    const slider = controls.queryByRole('slider', { name: label })
    expect(slider, key).toBeVisible()
    fireEvent.change(slider!, { target: { value: String(value) } })
    expect(parseRef(location.hash)).toMatchObject({ entry, sample: { config: { [property]: value } } })
    if (key !== 'linkage') expect(controls.queryByText('曲线线宽')).toBeNull()
    if (key === 'visual') expect(controls.queryByLabelText('主色十六进制')).toBeNull()
  }
  const details = entries.find(item => item.key === 'details')!
  rerender(<ReferenceLibrary hash={refHash(details)} />)
  fireEvent.click(screen.getByRole('button', { name: '暗色技术' }))
  fireEvent.click(screen.getByRole('button', { name: '宽松' }))
  expect(parseRef(location.hash)).toMatchObject({ entry: details, sample: { presetId: 'technical', config: { density: 'airy' } } })
})
