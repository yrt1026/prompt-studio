import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ComponentProps } from 'react'
import App from '../../App'
import type Browse from './walk/Browse'
import type Lens from './Lens'

// Only substitute the four child surfaces and their art data; drive the real App and hash router.
vi.mock('./collection', () => ({
  works: ['山', '云', '月', '海'].map((title, index) => ({
    id: `a${index}`, title, artist: `画家${index}`, year: '1900', original: `Work ${index}`,
    note: `导览${index}`, src: `/${index}.webp`, source: `https://example.org/${index}`, width: 200, height: 150,
  })),
}))

function surface(mode: string) {
  return function TestSurface({ selected, focusId, detailId, works, onFocus, onDetail, onToggle, onArrange }: ComponentProps<typeof Browse>) {
    return (
      <main aria-label={mode}>
        <span>当前：{focusId}</span><span>细看：{detailId}</span><span>入选：{selected.join(',')}</span>
        {works.map(work => (
          <div key={work.id}>
            <button onClick={() => onFocus(work.id)}>看{work.title}</button>
            <button onClick={() => onToggle(work.id)}>选{work.title}</button>
            <button onClick={() => onDetail(work.id)}>细看{work.title}</button>
          </div>
        ))}
        <button onClick={() => onDetail(null)}>返回馆藏</button>
        <button onClick={onArrange}>去布展</button>
      </main>
    )
  }
}
vi.mock('./walk/Browse', () => ({ default: surface('walk') }))
vi.mock('./wall/Browse', () => ({ default: surface('wall') }))
vi.mock('./pair/Browse', () => ({ default: surface('pair') }))
vi.mock('./Lens', () => ({
  default: ({ mode, onSwitch, onClose }: ComponentProps<typeof Lens>) => (
    <div role="dialog" aria-label={mode}>
      <button onClick={() => onSwitch('pair')}>切到二选一</button>
      <button onClick={onClose}>关提示词</button>
    </div>
  ),
}))

beforeEach(() => {
  window.sessionStorage.clear()
  vi.stubGlobal('localStorage', window.sessionStorage)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
})

function visit(hash: string) {
  history.replaceState(null, '', hash)
  fireEvent(window, new HashChangeEvent('hashchange'))
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const follow = (name: string | RegExp) => fireEvent.click(screen.getByRole('link', { name }))

it('walks straight in from the archive, keeping selections and the open work across modes and the lens', async () => {
  render(<App />)
  fireEvent.click(within(screen.getByRole('article', { name: /MUSE/ })).getByRole('link', { name: /漫游/ }))
  await screen.findByRole('main', { name: 'walk' }, { timeout: 3000 })
  expect(document.title).toContain('MUSE')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  click('选月')
  click('选山')
  click('看云')
  follow('画墙')
  expect(await screen.findByRole('main', { name: 'wall' })).toHaveTextContent('当前：a1')
  document.documentElement.scrollTop = 123
  click('细看海')
  await screen.findByText('细看：a3')
  expect(location.hash).toBe('#muse/wall/art/a3')
  expect(document.documentElement.scrollTop).toBe(123)
  click('看提示词')
  expect(screen.getByRole('dialog', { name: 'wall' })).toBeVisible()
  click('切到二选一')
  const pair = await screen.findByRole('main', { name: 'pair' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(pair).toHaveTextContent('细看：a3')
  expect(pair).toHaveTextContent('入选：a2,a0')
  click('返回馆藏')
  await waitFor(() => expect(location.hash).toBe('#muse/pair'))
  expect(pair).toHaveTextContent('当前：a3')
  expect(screen.getByRole('link', { name: '布展 2/3' })).toBeVisible()
  follow(/项目档案/)
  await screen.findByRole('heading', { name: '项目档案' })
})

const key = 'prompt-studio:muse:v1'

it('does not let a stale instance overwrite a newer exhibition when it only changes focus', async () => {
  visit('#muse/walk')
  const first = render(<App />)
  const second = render(<App />)
  const firstSurface = await within(first.container).findByRole('main', { name: 'walk' })
  const secondSurface = await within(second.container).findByRole('main', { name: 'walk' })
  fireEvent.click(within(secondSurface).getByRole('button', { name: '选山' }))
  fireEvent.click(within(secondSurface).getByRole('button', { name: '选云' }))
  fireEvent.click(within(secondSurface).getByRole('button', { name: '选月' }))
  await waitFor(() => expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ selected: ['a0', 'a1', 'a2'] }))
  fireEvent.click(within(firstSurface).getByRole('button', { name: '看海' }))
  await waitFor(() => expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ selected: ['a0', 'a1', 'a2'] }))
})

it('重新进入时优先采用存储里的新展览，不让失败写入留下的旧草稿覆盖它', async () => {
  const storage = window.sessionStorage
  storage.setItem(key, JSON.stringify({ version: 1, focusId: 'a0', selected: [], title: '' }))
  let allowWrite = false
  vi.stubGlobal('localStorage', {
    getItem: storage.getItem.bind(storage),
    setItem: vi.fn((name: string, value: string) => {
      if (!allowWrite) throw new DOMException('quota', 'QuotaExceededError')
      storage.setItem(name, value)
    }),
  })
  visit('#muse/walk')
  const app = render(<App />)
  const first = await within(app.container).findByRole('main', { name: 'walk' })
  fireEvent.click(within(first).getByRole('button', { name: '选山' }))
  expect(first).toHaveTextContent('入选：a0')
  visit('#projects')
  await within(app.container).findByRole('heading', { name: '项目档案' })
  allowWrite = true
  storage.setItem(key, JSON.stringify({ version: 1, focusId: 'a1', selected: ['a1', 'a2'], title: '另一场展' }))
  visit('#muse/walk')
  const reopened = await within(app.container).findByRole('main', { name: 'walk' })
  expect(reopened).toHaveTextContent('入选：a1,a2')
  expect(reopened).not.toHaveTextContent('入选：a0')
})

it('写入失败时焦点变化不会丢掉仍在内存中的选画', async () => {
  const storage = window.sessionStorage
  storage.setItem(key, JSON.stringify({ version: 1, focusId: 'a0', selected: [], title: '' }))
  const failingSet = vi.fn(() => { throw new DOMException('quota', 'QuotaExceededError') })
  vi.stubGlobal('localStorage', {
    getItem: storage.getItem.bind(storage),
    setItem: failingSet,
  })
  visit('#muse/walk')
  const { container } = render(<App />)
  const surface = await within(container).findByRole('main', { name: 'walk' })
  fireEvent.click(within(surface).getByRole('button', { name: '选山' }))
  expect(surface).toHaveTextContent('入选：a0')
  fireEvent.click(within(surface).getByRole('button', { name: '看云' }))
  expect(surface).toHaveTextContent('入选：a0')
})

it('restores the current art and up to three distinct works on a new visit, ignoring an attempted fourth', async () => {
  visit('#muse/wall/art/a1')
  const { unmount } = render(<App />)
  await screen.findByText('细看：a1')
  click('选云')
  click('选山')
  click('选月')
  click('选海')
  expect(screen.getByText(/已选满/)).toBeVisible()
  expect(screen.getByText('入选：a1,a0,a2')).toBeVisible()
  click('选山')
  expect(screen.queryByText(/已选满/)).not.toBeInTheDocument()
  unmount()
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ version: 1, selected: ['a1', 'a2'], focusId: 'a1' })
  visit('#muse/pair')
  render(<App />)
  expect(await screen.findByText('当前：a1')).toBeVisible()
  expect(screen.getByText('入选：a1,a2')).toBeVisible()
})

it('keeps blocked-storage changes in this App only, including across the archive', async () => {
  const blocked = vi.fn(() => { throw new DOMException('blocked') })
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  visit('#muse/pair')
  const { unmount } = render(<App />)
  await screen.findByText('选海')
  click('选海')
  visit('#projects')
  visit('#muse/walk')
  expect(await screen.findByText('入选：a3')).toBeVisible()
  unmount()
  render(<App />)
  expect(await screen.findByText('入选：')).toBeVisible()
})

it('edits the hanging order and name, removes a work, then fills its place in another mode', async () => {
  visit('#muse/walk')
  const { unmount } = render(<App />)
  await screen.findByText('选山')
  click('选山')
  click('选云')
  click('去布展')
  await screen.findByRole('heading', { name: '布展' })
  expect(location.hash).toBe('#muse/walk/arrange')
  expect(screen.getByRole('button', { name: '开幕' })).toBeDisabled()
  const order = () => within(screen.getByRole('list', { name: '展序' })).getAllByRole('img').map(img => img.getAttribute('alt'))
  expect(order()).toEqual(['山', '云'])
  expect(screen.getByRole('button', { name: '前移《山》' })).toBeDisabled()
  fireEvent.change(screen.getByRole('textbox', { name: '展名' }), { target: { value: '黄昏以后' } })
  click('前移《云》')
  expect(order()).toEqual(['云', '山'])
  click('后移《云》')
  expect(order()).toEqual(['山', '云'])
  click('移除《山》')
  expect(order()).toEqual(['云'])
  follow('返回选画')
  await screen.findByRole('main', { name: 'walk' })
  follow('二选一')
  await screen.findByRole('main', { name: 'pair' })
  click('选海')
  click('选月')
  follow('布展 3/3')
  await screen.findByRole('heading', { name: '布展' })
  expect(screen.getByRole('button', { name: '开幕' })).toBeEnabled()
  expect(order()).toEqual(['云', '海', '月'])
  expect(location.hash).toBe('#muse/pair/arrange')
  unmount()
  render(<App />)
  expect(await screen.findByRole('textbox', { name: '展名' })).toHaveValue('黄昏以后')
  expect(order()).toEqual(['云', '海', '月'])
})

it('opens the three works in the chosen order, pages with the keyboard, and edits without leaking the name', async () => {
  visit('#muse/wall')
  const { unmount } = render(<App />)
  await screen.findByText('选月')
  click('选月')
  click('选云')
  click('选海')
  follow('布展 3/3')
  const input = await screen.findByRole('textbox', { name: '展名' })
  fireEvent.change(input, { target: { value: '一场私人的雨' } })
  click('前移《云》')
  click('开幕')
  expect(await screen.findByRole('heading', { name: '一场私人的雨' })).toBeVisible()
  expect(location.hash).toBe('#muse/wall/show')
  expect(document.title).not.toContain('一场私人的雨')
  expect(screen.getByRole('img', { name: '云' })).toBeVisible()
  expect(screen.getByRole('button', { name: '上一幅' })).toBeDisabled()
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  await screen.findByRole('img', { name: '月' })
  click('下一幅')
  await screen.findByRole('img', { name: '海' })
  expect(screen.getByText('导览3')).toBeVisible()
  expect(screen.getByRole('link', { name: /馆藏原页/ })).toHaveAttribute('href', 'https://example.org/3')
  expect(screen.getByRole('button', { name: '下一幅' })).toBeDisabled()
  expect(location.hash).toBe('#muse/wall/show/3')
  unmount()
  render(<App />)
  expect(await screen.findByRole('img', { name: '海' })).toBeVisible()
  follow('修改布展')
  expect(await screen.findByRole('textbox', { name: '展名' })).toHaveValue('一场私人的雨')
  click('移除《云》')
  visit('#muse/wall/show')
  expect(screen.getByRole('button', { name: '开幕' })).toBeDisabled()
  expect(location.hash).toBe('#muse/wall/arrange')
})

it('does not import a show or name from a link, or open a show with malformed saved data', async () => {
  visit('#muse/pair/show/2')
  const valid = { version: 1, selected: ['a0','a1','a2'], focusId: 'a0', title: '原名' }
  for (const bad of [{ version: 2 }, { selected: ['a1', 'a1', 'a1'] }, { selected: ['a0', 'a3', 'wrong'] },
    { selected: ['a0', 'a3', 'a1', 'a2'] }, { focusId: '__proto__' }, { title: 'x'.repeat(25) }]) {
    localStorage.setItem(key, JSON.stringify({ ...valid, ...bad }))
    const { unmount } = render(<App />)
    expect(await screen.findByRole('textbox', { name: '展名' })).toHaveValue('')
    expect(screen.getByRole('link', { name: '布展 0/3' })).toBeVisible()
    unmount()
  }
  localStorage.setItem(key, JSON.stringify(valid))
  visit('#muse/pair/show?title=theirs&selected=a3')
  render(<App />)
  expect(await screen.findByRole('main', { name: 'pair' })).toHaveTextContent('入选：a0,a1,a2')
  expect(location.hash).toBe('#muse/pair')
  visit('#muse/wall/art/%bad')
  expect(location.hash).toBe('#muse/wall')
  visit('#muse/wall/show/8')
  expect(location.hash).toBe('#muse/wall')
  follow('布展 3/3')
  expect(await screen.findByRole('textbox', { name: '展名' })).toHaveValue('原名')
})

it('opens credits, studies an enlarged work and only clears this exhibition on confirmation', async () => {
  // jsdom has the element but no native top layer.
  const proto = HTMLDialogElement.prototype
  Object.defineProperty(proto, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true } })
  Object.defineProperty(proto, 'close', { configurable: true, value(this: HTMLDialogElement) {
    this.open = false
    this.dispatchEvent(new Event('close'))
  } })
  localStorage.setItem('other-project', 'untouched')
  localStorage.setItem(key, JSON.stringify({ version: 1, selected: ['a0','a1','a2'], focusId: 'a2', title: '留白' }))
  visit('#muse/walk/arrange')
  render(<App />)
  await screen.findByRole('heading', { name: '布展' })
  click('来源与致谢')
  const credits = screen.getByRole('dialog', { name: '来源与致谢' })
  expect(within(credits).getAllByRole('link')).toHaveLength(4)
  expect(within(credits).getByRole('link', { name: /海/ })).toHaveAttribute('href', 'https://example.org/3')
  click('关闭')
  click('开幕')
  await screen.findByRole('heading', { name: '留白' })
  click('放大《山》')
  expect(within(screen.getByRole('dialog')).getByRole('img', { name: '山' })).toHaveAttribute('src', '/0.webp')
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  expect(location.hash).toBe('#muse/walk/show')
  click('关闭')
  click('再策一展')
  click('取消')
  expect(screen.getByRole('heading', { name: '留白' })).toBeVisible()
  click('再策一展')
  click('清空并开始')
  await screen.findByText('入选：')
  expect(location.hash).toBe('#muse/walk')
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ selected: [], title: '' })
  expect(localStorage.getItem('other-project')).toBe('untouched')
  Reflect.deleteProperty(proto, 'showModal')
  Reflect.deleteProperty(proto, 'close')
})

it('supports swiping between works but leaves vertical scrolling and browser history intact', async () => {
  localStorage.setItem(key, JSON.stringify({ version: 1, selected: ['a0', 'a2', 'a1'], focusId: 'a2', title: '' }))
  visit('#muse/pair/show')
  render(<App />)
  const image = await screen.findByRole('img', { name: '山' })
  function swipe(x: number, y: number) {
    fireEvent.touchStart(image, { touches: [{ clientX: 160, clientY: 150 }] })
    fireEvent.touchEnd(image, { changedTouches: [{ clientX: x, clientY: y }] })
  }
  swipe(90, 320)
  expect(location.hash).toBe('#muse/pair/show')
  swipe(45, 159)
  await screen.findByRole('img', { name: '月' })
  history.back()
  await screen.findByRole('img', { name: '山' })
  history.forward()
  await screen.findByRole('img', { name: '月' })
})

it('keeps the next keyboard action within reach when a work moves or leaves the wall', async () => {
  visit('#muse/walk/arrange')
  localStorage.setItem(key, JSON.stringify({ version: 1, selected: ['a0','a1','a2'], focusId: 'a1', title: '' }))
  render(<App />)
  const move = await screen.findByRole('button', { name: '后移《山》' })
  move.focus()
  fireEvent.click(move)
  expect(screen.getByRole('button', { name: '后移《山》' })).toHaveFocus()
  click('后移《山》')
  expect(screen.getByRole('button', { name: '前移《山》' })).toHaveFocus()
  const remove = screen.getByRole('button', { name: '移除《山》' })
  remove.focus()
  fireEvent.click(remove)
  expect(screen.getByRole('link', { name: '选第三幅' })).toHaveFocus()
})
