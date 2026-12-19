import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { compose, initial } from './phrases'
import PosteProject from './PosteProject'

const brief = '在海边小邮局挑一封旅人的来信，拆开读，收藏喜欢的信。'
const day = '窗外是晴天，窗框的影子斜斜落在桌上。'
const scattered = '让信随手散在桌上，我想凭邮票和字迹挑一封。'
const whole = '把信纸摊开，让我一口气读完。'
const lamp = '海边已经入夜，只留一盏灯照着信，桌角没入夜色。'
const byDate = '像翻邮局的收信簿，按日期排好，让我顺着日子找。'
const paced = '像有人坐在对面慢慢讲，我点一下，他才继续。'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

it('starts with a sunny, scattered desk and a brief for reading whole letters', () => {
  expect(initial.letter).toBeNull()
  expect(compose(initial)).toBe([brief, day, scattered, whole].join('\n'))
})

it('expresses exactly the three live choices in ordinary text, independent of the open letter', () => {
  for (const night of [true, false]) for (const ordered of [true, false]) for (const slow of [true, false]) {
    expect(compose({ ...initial, letter: 2, night, ordered, slow })).toBe(
      [brief, night ? lamp : day, ordered ? byDate : scattered, slow ? paced : whole].join('\n'),
    )
  }
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const useLine = (text: string) => button(new RegExp(`换成这句.*${text}`))

it('compares daylight with lamplight on the very same desk and can switch back immediately', () => {
  render(<PosteProject />)
  expect(screen.getByRole('link', { name: /返回项目档案/ })).toHaveAttribute('href', '#projects')
  const envelope = button(/^拆开.*镰仓/)
  expect(envelope).toBeVisible()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText(day)).toBeVisible()
  const change = useLine(lamp)
  change.focus()
  fireEvent.click(change)
  expect(button(/^光线.*夜/)).toHaveAttribute('aria-pressed', 'true')
  expect(button(/^挑信.*散放/)).toBeVisible()
  expect(button(/^读信.*整封/)).toBeVisible()
  expect(button(/^拆开.*镰仓/)).toBe(envelope)
  expect(useLine(day)).toHaveFocus()
  fireEvent.click(useLine(day))
  expect(button(/^光线.*晴天/)).toHaveAttribute('aria-pressed', 'true')
  expect(useLine(lamp)).toHaveFocus()
})

it('takes the visitor to the relevant scene before changing the sentence, then reopens the last letter', () => {
  render(<PosteProject />)
  fireEvent.click(button(/^读信.*整封/))
  expect(screen.getByRole('article')).toHaveTextContent('镰仓')
  expect(screen.queryByRole('button', { name: '继续读' })).toBeNull()
  fireEvent.click(useLine(paced))
  expect(button('继续读')).toBeVisible()
  fireEvent.click(button(/^挑信.*散放/))
  expect(button(/^拆开.*威尼斯/)).toBeVisible()
  expect(screen.queryByRole('heading', { name: '收信簿' })).toBeNull()
  fireEvent.click(useLine(byDate))
  expect(screen.getByRole('heading', { name: '收信簿' })).toBeVisible()
  fireEvent.click(button(/^拆开.*威尼斯/))
  expect(button(/^读信.*逐段/)).toHaveAttribute('aria-pressed', 'true')
  expect(useLine(whole)).toBeVisible()
  fireEvent.click(button('回到桌面'))
  expect(button(/^挑信.*按日期/)).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(useLine(scattered))
  fireEvent.click(button(/^读信.*逐段/))
  expect(screen.getByRole('article')).toHaveTextContent('威尼斯')
  expect(button('继续读')).toBeVisible()
})

it('preserves the live reading and bookmark when changing light or hiding the entire proof', () => {
  render(<PosteProject />)
  fireEvent.click(button(/^拆开.*鼓浪屿/))
  fireEvent.click(useLine(paced))
  fireEvent.click(button('继续读'))
  fireEvent.click(button('收藏'))
  const letter = screen.getByRole('article')
  const reading = letter.textContent
  fireEvent.click(button(/^光线/))
  fireEvent.click(useLine(lamp))
  fireEvent.click(button('只看作品'))
  expect(screen.queryByText(lamp)).toBeNull()
  expect(screen.queryByRole('group', { name: '换哪一句' })).toBeNull()
  fireEvent.click(button('换一句'))
  expect(useLine(day)).toBeVisible()
  expect(screen.getByRole('article')).toBe(letter)
  expect(letter.textContent).toBe(reading)
  expect(button('收藏')).toHaveAttribute('aria-pressed', 'true')
})

it('copies just the active line or the exact combination, separate from explanation', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  render(<PosteProject />)
  fireEvent.click(useLine(lamp))
  fireEvent.click(button('复制这句'))
  expect(await screen.findByText('已复制')).toBeVisible()
  expect(writeText).toHaveBeenLastCalledWith(lamp)
  fireEvent.click(button(/^挑信/))
  expect(screen.queryByText('已复制')).toBeNull()
  fireEvent.click(useLine(byDate))
  fireEvent.click(button('看整段'))
  expect(screen.getByText(/事先做好的示例，不是实时生成/)).toBeVisible()
  const text = [brief, lamp, byDate, whole].join('\n')
  expect(screen.getByRole('textbox', { name: '当前组合' })).toHaveValue(text)
  fireEvent.click(button('复制整段'))
  expect(await screen.findByText('已复制')).toBeVisible()
  expect(writeText).toHaveBeenLastCalledWith(text)
})

it('selects a visible field for manual copy on LAN, without leaking a stale line after a swap', async () => {
  vi.stubGlobal('navigator', {})
  render(<PosteProject />)
  fireEvent.click(button('复制这句'))
  expect(await screen.findByText(/请手动复制/)).toBeVisible()
  const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '当前这句' })
  expect(field).toHaveFocus()
  expect(field.value.slice(field.selectionStart, field.selectionEnd)).toBe(day)
  fireEvent.click(useLine(lamp))
  expect(field).not.toBeInTheDocument()
  fireEvent.click(button('看整段'))
  fireEvent.click(button('复制整段'))
  const full = screen.getByRole<HTMLTextAreaElement>('textbox', { name: '当前组合' })
  expect(full).toHaveFocus()
  expect(full.value.slice(full.selectionStart, full.selectionEnd)).toBe([brief, lamp, scattered, whole].join('\n'))
})

it('keeps a separate tab manuscript without changing the work, losing edits, or exposing prose in the URL', async () => {
  const url = location.href
  const { unmount } = render(<PosteProject />)
  fireEvent.click(button('看整段'))
  fireEvent.click(button('用自己的话改写'))
  const field = screen.getByRole('textbox', { name: '我的手稿' })
  expect(field).toHaveValue(compose(initial))
  expect(screen.getByText(/只作手稿，不改变作品/)).toBeVisible()
  const draft = '让灯光聚在信纸上，像一个很小的舞台。'
  fireEvent.change(field, { target: { value: draft } })
  fireEvent.keyDown(field, { key: 'Escape', isComposing: true })
  expect(field).toBeInTheDocument()
  fireEvent.keyDown(field, { key: 'Escape' })
  expect(button('看整段')).toHaveFocus()
  expect(screen.getByText(day)).toBeVisible()
  fireEvent.click(useLine(lamp))
  fireEvent.click(button('看整段'))
  expect(screen.getByRole('textbox', { name: '当前组合' })).toHaveValue([brief, lamp, scattered, whole].join('\n'))
  fireEvent.click(button('我的手稿'))
  expect(screen.getByRole('textbox', { name: '我的手稿' })).toHaveValue(draft)
  expect(location.href).toBe(url)
  unmount()
  render(<PosteProject />)
  fireEvent.click(button('看整段'))
  fireEvent.click(button('我的手稿'))
  const saved = screen.getByRole('textbox', { name: '我的手稿' })
  expect(saved).toHaveValue(draft)
  vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('denied')) } })
  fireEvent.click(button('复制手稿'))
  expect(await screen.findByText(/请手动复制/)).toBeVisible()
  expect(saved).toHaveFocus()
})

it('keeps edits locally and warns before leaving if tab storage is blocked', () => {
  vi.stubGlobal('sessionStorage', undefined)
  render(<PosteProject />)
  fireEvent.click(button('看整段'))
  fireEvent.click(button('用自己的话改写'))
  const field = screen.getByRole('textbox', { name: '我的手稿' })
  fireEvent.change(field, { target: { value: '要有海风。' } })
  expect(screen.getByText(/离开前请复制/)).toBeVisible()
  fireEvent.click(button('收起整段'))
  fireEvent.click(button('看整段'))
  fireEvent.click(button('我的手稿'))
  expect(screen.getByRole('textbox', { name: '我的手稿' })).toHaveValue('要有海风。')
})

it('gets the long text out of the way on a new comparison, but keeps the work-only view when opening mail', () => {
  render(<PosteProject />)
  fireEvent.click(button('看整段'))
  fireEvent.click(useLine(lamp))
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(button('看整段'))
  fireEvent.click(button(/^读信/))
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(button('只看作品'))
  fireEvent.click(button('回到桌面'))
  fireEvent.click(button(/^拆开.*马赛/))
  expect(screen.queryByRole('group', { name: '换哪一句' })).toBeNull()
  expect(screen.getByRole('article')).toHaveTextContent('马赛')
  fireEvent.click(button('换一句'))
  expect(button(/^读信/)).toHaveAttribute('aria-pressed', 'true')
})
