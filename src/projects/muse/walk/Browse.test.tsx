import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Browse from './Browse'

const works = ['湖上', '松树', '秋日', '灯下'].map((title, i) => ({
  id: `art-${i}`, title, original: `Original ${i}`, artist: `画家${i}`, year: `190${i}`,
  src: `/${i}.jpg`, width: i ? 600 : 900, height: 700, genre: '风景',
  note: `${title}的导览`, source: `https://example.org/${i}`,
}))

function mount({ focus = 0, detail = null, picks = [] }: {
  focus?: number; detail?: number | null; picks?: number[]
} = {}) {
  const arrange = vi.fn()
  const visit = vi.fn()
  const toggle = vi.fn()
  const inspect = vi.fn()
  function Gallery() {
    const [focusId, setFocus] = useState(works[focus].id)
    const [detailId, setDetail] = useState(detail === null ? null : works[detail].id)
    const [selected, setSelected] = useState(picks.map(i => works[i].id))
    return <Browse works={works.map(work => ({ ...work }))} focusId={focusId} detailId={detailId} selected={selected}
      onArrange={arrange} onFocus={id => { visit(id); setFocus(id) }}
      onDetail={id => { inspect(id); setDetail(id) }} onToggle={id => {
        toggle(id)
        setSelected(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id])
      }} />
  }
  render(<Gallery />)
  return { arrange, visit, toggle, inspect }
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))

it('从当前一幅起步，只有主动前后移动才会换画，走到底可以绕回', () => {
  const { visit } = mount({ focus: 2 })
  expect(visit).not.toHaveBeenCalled()
  expect(screen.getByRole('img')).toHaveAttribute('src', '/2.jpg')
  expect(screen.getByRole('heading')).toHaveTextContent('秋日')
  click('下一幅')
  expect(visit).toHaveBeenLastCalledWith('art-3')
  expect(screen.getByRole('img')).toHaveAccessibleName('灯下')
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  expect(screen.getByRole('img')).toHaveAccessibleName('湖上')
  click('上一幅')
  expect(screen.getByRole('img')).toHaveAccessibleName('灯下')
})

it('选画后留在原作，刻度可回看已选，也可直接取消', () => {
  const { toggle, visit } = mount()
  click('选入展览')
  expect(visit).not.toHaveBeenCalled()
  expect(button(/已选入/)).toHaveAttribute('aria-pressed', 'true')
  click('下一幅')
  click(/第 1 幅，湖上，已选/)
  expect(visit).toHaveBeenLastCalledWith('art-0')
  click(/已选入/)
  expect(button('选入展览')).toHaveAttribute('aria-pressed', 'false')
  expect(toggle.mock.calls).toEqual([['art-0'], ['art-0']])
})

it('满三幅后可以调整原选择再选新作，布展须本人确认', () => {
  const { arrange, toggle } = mount({ focus: 2, picks: [1, 0] })
  click('选入展览')
  expect(arrange).not.toHaveBeenCalled()
  click('下一幅')
  click('调整已选')
  const list = screen.getByRole('dialog', { name: '已选满三幅' })
  expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('松树')
  expect(toggle).toHaveBeenCalledTimes(1)
  fireEvent.keyDown(list, { key: 'Escape' })
  expect(button('调整已选')).toHaveFocus()
  click('调整已选')
  click('移除松树')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '去布展' })).not.toBeInTheDocument()
  click('选入展览')
  expect(toggle.mock.calls).toEqual([['art-2'], ['art-1'], ['art-3']])
  click('去布展')
  expect(arrange).toHaveBeenCalledOnce()
})

it('细看和画签使用同一幅藏品，合上后回到原位置并保留选择和焦点', () => {
  const { inspect } = mount({ focus: 1 })
  const enter = button('细看')
  enter.focus()
  fireEvent.click(enter)
  expect(inspect).toHaveBeenCalledWith('art-1')
  expect(screen.getByText('松树的导览')).toBeVisible()
  expect(screen.getByRole('link', { name: '馆藏出处' })).toHaveAttribute('href', works[1].source)
  click('画签')
  expect(screen.queryByText('松树的导览')).not.toBeInTheDocument()
  click('选入展览')
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(inspect).toHaveBeenLastCalledWith(null)
  expect(screen.getByRole('img')).toHaveAccessibleName('松树')
  expect(button(/已选入/)).toBeVisible()
  expect(enter).toHaveFocus()
})

it('直达任意作品可放大、键盘还原全画；方向键不会切掉正在看的局部', () => {
  const { visit, toggle } = mount({ detail: 3 })
  expect(screen.getByRole('img')).toHaveAccessibleName('灯下')
  expect(button('缩小')).toBeDisabled()
  click('放大')
  expect(screen.getByRole('img')).toHaveStyle({ transform: 'translate(0px, 0px) scale(1.5)' })
  fireEvent.keyDown(window, { key: 'ArrowLeft' })
  expect(visit).not.toHaveBeenCalled()
  fireEvent.keyDown(window, { key: '+' })
  expect(screen.getByText('2.0×')).toBeVisible()
  fireEvent.keyDown(window, { key: '0' })
  expect(screen.getByText('1.0×')).toBeVisible()
  click('选入展览')
  expect(toggle).toHaveBeenCalledWith('art-3')
  click('返回展厅')
  expect(screen.getByRole('img')).toHaveAccessibleName('湖上')
})

it('点画直达两倍局部，能看回全画、滚轮再靠近和退回同一个画框', () => {
  const { inspect } = mount()
  const frame = button('靠近看湖上')
  fireEvent.click(screen.getByRole('img'))
  expect(inspect).toHaveBeenCalledWith('art-0')
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  expect(screen.getByText('2.0×')).toBeVisible()
  click('全画')
  expect(screen.getByText('1.0×')).toBeVisible()
  fireEvent.wheel(screen.getByRole('img'), { deltaY: -100 })
  expect(screen.getByText('1.5×')).toBeVisible()
  click('返回展厅')
  expect(frame).toHaveFocus()
})

it('点按放大后单指拖动有边界，双指捏合调整倍率，不会触发点按复位', () => {
  mount({ detail: 0 })
  const picture = button('放大湖上')
  Object.defineProperties(picture, { clientWidth: { value: 900 }, clientHeight: { value: 700 } })
  const point = (type: string, id: number, x: number) => fireEvent(picture,
    Object.assign(new MouseEvent(`pointer${type}`, { bubbles: true, clientX: x }), { pointerId: id }))
  fireEvent.click(picture)
  expect(screen.getByText('2.0×')).toBeVisible()
  point('down', 1, 100)
  point('move', 1, 800)
  expect(screen.getByRole('img')).toHaveStyle({ transform: 'translate(450px, 0px) scale(2)' })
  point('down', 2, 600)
  point('move', 2, 500)
  point('up', 2, 500)
  point('up', 1, 800)
  fireEvent.click(picture, { detail: 1 })
  expect(screen.getByText('3.0×')).toBeVisible()
})

it('横向轻扫换画，不误开细看，垂直滑动不换画', () => {
  const { visit, inspect } = mount()
  const image = screen.getByRole('img')
  const start = () => fireEvent.touchStart(image, { touches: [{ clientX: 220, clientY: 60 }] })
  start()
  fireEvent.touchEnd(image, { changedTouches: [{ clientX: 135, clientY: 260 }] })
  expect(visit).not.toHaveBeenCalled()
  start()
  fireEvent.touchEnd(image, { changedTouches: [{ clientX: 135, clientY: 50 }] })
  expect(screen.getByRole('img')).toHaveAccessibleName('松树')
  expect(inspect).not.toHaveBeenCalled()
})

it('在放大的笔触前选画时，即使外层重建作品列表，也不改变视距', () => {
  mount()
  click('靠近看湖上')
  click('放大')
  expect(screen.getByText('2.5×')).toBeVisible()
  click('选入展览')
  expect(screen.getByText('2.5×')).toBeVisible()
  click('画签')
  expect(screen.getByText('2.5×')).toBeVisible()
})

it('键盘只需一次 Tab 经过刻度，方向键移动时焦点跟着当前画走', () => {
  mount()
  const first = button('第 1 幅，湖上')
  const second = button('第 2 幅，松树')
  expect(second.tabIndex).toBe(-1)
  first.focus()
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  expect(second).toHaveFocus()
  expect(second.tabIndex).toBe(0)
  expect(first.tabIndex).toBe(-1)
})
