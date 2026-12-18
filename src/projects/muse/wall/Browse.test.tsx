import { useState, type ComponentProps } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Browse from './Browse'

type Props = ComponentProps<typeof Browse>
const records: [string, string, string, number, number][] = [
  ['a', '河岸', '风景', 620, 440],
  ['b', '花瓶', '静物', 430, 560],
  ['c', '草地', '风景', 520, 520],
  ['d', '山丘', '风景', 780, 400],
]
const works = records.map(([id, title, genre, width, height]) => ({
  id, title, genre, width, height,
  artist: `作者 ${id}`, year: '1902', original: `Original ${id}`, note: `导览 ${id}`,
  src: `/${id}.jpg`, source: `https://museum.example/${id}`,
}))

function Desk(overrides: Partial<Props>) {
  const [selected, select] = useState<string[]>([])
  const [detailId, inspect] = useState<string | null>(null)
  const [focusId, focus] = useState('a')
  return <Browse works={works} focusId={focusId} onFocus={focus} detailId={detailId} onDetail={inspect}
    selected={selected} onToggle={id => select(ids => ids.includes(id)
      ? ids.filter(art => art !== id) : [...ids, id].slice(0, 3))} onArrange={() => {}} {...overrides} />
}

const button = (name: string) => screen.getByRole('button', { name })
const click = (name: string) => fireEvent.click(button(name))

it('直接铺开馆藏，能把题材和画幅叠加筛选，再一键恢复', () => {
  const focus = vi.fn()
  render(<Desk onFocus={focus} />)
  expect(screen.getAllByRole('button', { name: /^细看/ })).toHaveLength(works.length)
  click('风景')
  expect(screen.queryByText('花瓶')).not.toBeInTheDocument()
  fireEvent.change(screen.getByRole('combobox', { name: '画幅' }), { target: { value: 'wide' } })
  expect(screen.getAllByRole('button', { name: /^细看/ })).toHaveLength(2)
  click('静物')
  expect(screen.getByText(/没有/)).toBeVisible()
  click('显示全部馆藏')
  expect(screen.getAllByRole('button', { name: /^细看/ })).toHaveLength(works.length)
  expect(focus).not.toHaveBeenCalled()
})

it('跨筛选留住入选顺序，满三幅仍能从底栏撤回并改选，再去布展', () => {
  const arrange = vi.fn()
  render(<Desk onArrange={arrange} />)
  const tray = within(screen.getByRole('region', { name: '入选作品' }))
  click('选入《花瓶》')
  click('风景')
  click('选入《河岸》')
  expect(button('去布展')).toBeDisabled()
  click('选入《草地》')
  expect(button('选入《山丘》')).toBeDisabled()
  expect(button('移出《草地》')).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(tray.getByRole('button', { name: '撤下《花瓶》' }))
  expect(button('去布展')).toBeDisabled()
  click('选入《山丘》')
  expect(tray.getAllByRole('button', { name: /^撤下/ }).map(b => b.getAttribute('aria-label')))
    .toEqual(['撤下《河岸》', '撤下《草地》', '撤下《山丘》'])
  click('去布展')
  expect(arrange).toHaveBeenCalledOnce()
})

it('细看可跳到其他作品，勾选后返回仍在原题材、位置与键盘焦点', () => {
  const focus = vi.fn()
  render(<Desk onFocus={focus} />)
  click('风景')
  const open = button('细看《河岸》')
  const list = screen.getByRole('region', { name: '馆藏作品' })
  list.scrollTop = 123
  open.focus()
  const restoreFocus = vi.spyOn(open, 'focus')
  fireEvent.click(open)
  expect(focus).toHaveBeenLastCalledWith('a')
  expect(screen.getByText('导览 a')).toBeVisible()
  expect(screen.getByRole('link', { name: '馆藏出处' })).toHaveAttribute('href', works[0].source)
  expect(button('返回选画桌')).toHaveFocus()
  click('查看《花瓶》')
  expect(focus).toHaveBeenLastCalledWith('b')
  expect(screen.getByText('Original b')).toBeVisible()
  click('选入《花瓶》')
  fireEvent.keyDown(button('移出《花瓶》'), { key: 'Escape' })
  expect(open).toHaveFocus()
  expect(restoreFocus).toHaveBeenCalledWith({ preventScroll: true })
  expect(list.scrollTop).toBe(123)
  expect(button('风景')).toHaveAttribute('aria-pressed', 'true')
  expect(button('撤下《花瓶》')).toBeEnabled()
})

it('任一作品可直达、放大、键盘翻看，关闭时回到原画卡', () => {
  const focus = vi.fn()
  function Direct() {
    const [id, setId] = useState<string | null>('d')
    return <Desk detailId={id} onDetail={setId} onFocus={focus} />
  }
  render(<Direct />)
  expect(focus).not.toHaveBeenCalled()
  expect(screen.getByRole('heading', { name: '山丘' })).toBeVisible()
  click('放大原作')
  fireEvent.keyDown(button('还原原作'), { key: 'Escape' })
  expect(button('放大原作')).toBeVisible()
  fireEvent.keyDown(button('下一幅'), { key: 'ArrowRight' })
  expect(screen.getByRole('heading', { name: '河岸' })).toBeVisible()
  click('上一幅')
  expect(screen.getByRole('heading', { name: '山丘' })).toBeVisible()
  click('返回选画桌')
  expect(button('细看《山丘》')).toHaveFocus()
})

it('能跨题材夹起一对、互换与替换，在比较中细看勾选后原位返回', () => {
  render(<Desk />)
  click('并排比较')
  click('比较《河岸》')
  click('静物')
  click('比较《花瓶》')
  const pair = within(screen.getByRole('region', { name: '并排比较' }))
  const titles = () => pair.getAllByRole('button', { name: /^细看/ }).map(b => b.getAttribute('aria-label'))
  expect(titles()).toEqual(['细看《河岸》', '细看《花瓶》'])
  click('交换位置')
  click('换右图')
  click('查看《山丘》')
  expect(titles()).toEqual(['细看《花瓶》', '细看《山丘》'])
  click('细看《山丘》')
  click('选入《山丘》')
  click('返回比较')
  expect(button('细看《山丘》')).toHaveFocus()
  expect(button('移出《山丘》')).toBeVisible()
  click('返回选画桌')
  expect(button('静物')).toHaveAttribute('aria-pressed', 'true')
  expect(button('细看《花瓶》')).toHaveFocus()
  expect(button('撤下《山丘》')).toBeVisible()
})

it('父级刷新同一批馆藏时，重复点同一幅不会拿它与自身作比较', () => {
  const { rerender } = render(<Desk />)
  click('并排比较')
  click('比较《河岸》')
  rerender(<Desk works={works.map(art => ({ ...art }))} />)
  expect(button('比较《河岸》')).toHaveAttribute('aria-pressed', 'true')
  click('比较《河岸》')
  expect(button('比较《河岸》')).toHaveAttribute('aria-pressed', 'false')
  fireEvent.keyDown(button('取消比较'), { key: 'Escape' })
  expect(button('细看《河岸》')).toBeEnabled()
})

it('从细看直接拿这幅去比较，选择任一侧都会记作当前作品', () => {
  const focus = vi.fn()
  render(<Desk onFocus={focus} />)
  click('细看《草地》')
  click('并排比较')
  expect(button('比较《草地》')).toHaveAttribute('aria-pressed', 'true')
  click('比较《花瓶》')
  click('选入《草地》')
  expect(focus).toHaveBeenLastCalledWith('c')
  click('返回选画桌')
  click('选入《山丘》')
  expect(focus).toHaveBeenLastCalledWith('d')
})

it('比较提示和取消按钮分开，不会把“再选一幅”做成退出动作', () => {
  render(<Desk />)
  click('并排比较')
  click('比较《河岸》')
  const instruction = screen.getByText('再点一幅画')
  expect(instruction.closest('button')).toBeNull()
  click('取消比较')
  expect(button('细看《河岸》')).toBeEnabled()
})