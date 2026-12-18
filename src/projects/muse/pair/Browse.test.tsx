import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Browse from './Browse'

const works = Array.from({ length: 9 }, (_, i) => ({
  id: `work${i}`, title: `作品${i}`, original: `Title ${i}`, artist: `画家${i}`,
  year: `190${i}`, note: `导览${i}`, src: `/${i}.webp`, width: i % 2 ? 700 : 1300,
  height: 900, genre: '风景', source: `https://example.org/${i}`,
}))

function gallery(initial: string[] = [], direct: string | null = null, focus = works[0].id) {
  const arrange = vi.fn()
  const record = vi.fn()
  let replaceSelected = (_ids: string[]) => {}
  function Gallery() {
    const [selected, setSelected] = useState(initial)
    replaceSelected = ids => setSelected(ids)
    const [detailId, setDetail] = useState(direct)
    const [focusId, setFocus] = useState(focus)
    return <Browse
      works={works} selected={selected} detailId={detailId} focusId={focusId}
      onDetail={setDetail} onFocus={id => { record(id); setFocus(id) }} onArrange={arrange}
      onToggle={(id, restoreAt) => setSelected(ids => {
        if (ids.includes(id)) return ids.filter(item => item !== id)
        const index = restoreAt === undefined ? ids.length : Math.min(restoreAt, ids.length)
        return [...ids.slice(0, index), id, ...ids.slice(index)].slice(0, 3)
      })}
    />
  }
  render(<Gallery />)
  return { arrange, record, replaceSelected: (ids: string[]) => act(() => replaceSelected(ids)) }
}

const button = (name: string) => screen.getByRole('button', { name })
const pair = () => screen.getAllByRole('button', { name: /^留下《/ })

it('每轮只展示两件候选，选后自动换两幅，第三票后按选择顺序带到布展', () => {
  const { arrange, record } = gallery()
  expect(record).not.toHaveBeenCalled()
  expect(pair()).toHaveLength(2)
  fireEvent.click(button('留下《作品1》'))
  expect(button('细看已选《作品1》')).toBeVisible()
  expect(pair()).toEqual([button('留下《作品2》'), button('留下《作品3》')])
  fireEvent.click(button('留下《作品2》'))
  fireEvent.click(button('留下《作品5》'))
  expect(screen.queryByRole('button', { name: /^留下《/ })).not.toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /^细看已选/ })).toEqual(
    [1, 2, 5].map(n => button(`细看已选《作品${n}》`)),
  )
  fireEvent.click(button('去布展'))
  expect(arrange).toHaveBeenCalledOnce()
})

it('从传入焦点开局，换组无遗漏，反悔逐步还原换组前和投票前的原图对', () => {
  const { record } = gallery([], null, 'work8')
  expect(record).not.toHaveBeenCalled()
  expect(button('反悔')).toBeDisabled()
  expect(pair()[0]).toBe(button('留下《作品8》'))
  fireEvent.click(button('留下《作品8》'))
  const first = pair().map(node => node.getAttribute('aria-label'))
  const seen = new Set(first)
  for (let i = 0; i < 3; i++) {
    fireEvent.click(button('换一组'))
    pair().forEach(node => seen.add(node.getAttribute('aria-label')))
  }
  expect(seen.size).toBe(8)
  fireEvent.click(button('换一组'))
  expect(pair().map(node => node.getAttribute('aria-label'))).not.toEqual(first)
  for (let i = 0; i < 4; i++) fireEvent.click(button('反悔'))
  expect(pair().map(node => node.getAttribute('aria-label'))).toEqual(first)
  expect(button('细看已选《作品8》')).toBeVisible()
  fireEvent.click(button('反悔'))
  expect(pair()).toEqual([button('留下《作品8》'), button('留下《作品0》')])
  expect(record).toHaveBeenLastCalledWith('work8')
  expect(button('反悔')).toBeDisabled()
})

it('在换组后细看原作，关闭还原滚动和键盘焦点，在细看中也能投票', () => {
  const { record } = gallery()
  fireEvent.click(button('换一组'))
  const paper = screen.getByRole('region', { name: '直觉选画' })
  paper.scrollTop = 72
  const trigger = button('细看《作品3》')
  trigger.focus()
  fireEvent.click(trigger)
  expect(record).toHaveBeenLastCalledWith('work3')
  const view = within(screen.getByRole('region', { name: '细看《作品3》' }))
  expect(view.getByText('导览3')).toBeVisible()
  expect(view.getByText('Title 3')).toBeVisible()
  expect(view.getByRole('img')).toHaveAttribute('src', '/3.webp')
  expect(view.getByRole('link', { name: '馆藏来源' })).toHaveAttribute('href', works[3].source)
  expect(button('返回选画')).toHaveFocus()
  fireEvent.keyDown(button('返回选画'), { key: 'Escape' })
  expect(paper.scrollTop).toBe(72)
  expect(trigger).toHaveFocus()
  fireEvent.click(trigger)
  fireEvent.click(button('留下《作品3》'))
  expect(button('细看已选《作品3》')).toBeVisible()
  expect(button('留下《作品4》')).toBeVisible()
  expect(screen.queryByRole('button', { name: '返回选画' })).not.toBeInTheDocument()
})

it('直达馆藏任意作品，选满时不多收第四件；可以移出任意一幅再补选', () => {
  const { record } = gallery(['work5', 'work0', 'work2'], 'work7')
  expect(record).not.toHaveBeenCalled()
  expect(screen.getByText('导览7')).toBeVisible()
  expect(screen.getByText('已选满三幅')).toBeVisible()
  expect(screen.queryByRole('button', { name: '留下《作品7》' })).not.toBeInTheDocument()
  fireEvent.click(button('返回选画'))
  fireEvent.click(button('细看已选《作品0》'))
  fireEvent.click(button('移出《作品0》'))
  expect(button('细看已选《作品5》')).toBeVisible()
  expect(button('细看已选《作品2》')).toBeVisible()
  fireEvent.click(pair()[0])
  fireEvent.click(button('移出《作品5》'))
  expect(pair()).toHaveLength(2)
  expect(screen.queryByRole('button', { name: '细看已选《作品5》' })).not.toBeInTheDocument()
  fireEvent.click(button('细看已选《作品2》'))
  fireEvent.click(button('移出《作品2》'))
  expect(screen.getAllByRole('button', { name: /^细看已选/ })).toHaveLength(1)
})

it('直达原作能放大看细节、还原、投票，再从第三票反悔', () => {
  gallery(['work1', 'work2'], 'work8')
  const zoom = button('放大原作')
  fireEvent.click(zoom)
  expect(button('还原原作')).toBe(zoom)
  expect(zoom).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(button('还原原作'))
  expect(button('放大原作')).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(button('留下《作品8》'))
  expect(button('去布展')).toBeVisible()
  fireEvent.click(button('反悔'))
  expect(screen.queryByRole('button', { name: '去布展' })).not.toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /^细看已选/ })).toHaveLength(2)
  expect(button('留下《作品8》')).toBeVisible()
})

it('移出后反悔会找回刚移出的画，并恢复原来的展览顺序', () => {
  gallery(['work0', 'work2', 'work4'])
  fireEvent.click(button('移出《作品2》'))
  fireEvent.click(button('反悔'))
  expect(button('去布展')).toBeVisible()
  expect(screen.getAllByRole('button', { name: /^细看已选/ }).map(node => node.getAttribute('aria-label'))).toEqual([
    '细看已选《作品0》', '细看已选《作品2》', '细看已选《作品4》',
  ])
})

it('外部替换入选后会清掉旧的反悔历史', () => {
  const { replaceSelected } = gallery()
  fireEvent.click(button('留下《作品0》'))
  expect(button('反悔')).toBeEnabled()
  replaceSelected([])
  expect(button('反悔')).toBeDisabled()
})

it('外部替换入选后也会重置旧的换组状态', () => {
  const { replaceSelected } = gallery()
  fireEvent.click(button('换一组'))
  replaceSelected(['work0', 'work1', 'work2'])
  fireEvent.click(button('反悔'))
  expect(button('留下《作品2》')).toBeVisible()
  expect(screen.queryByRole('button', { name: '移出《作品2》' })).not.toBeInTheDocument()
})

it('选画区获得焦点后可以连用 A、B 键投票，忽略长按和浏览器组合键', () => {
  gallery()
  const left = button('细看《作品0》')
  fireEvent.keyDown(left, { key: 'a', ctrlKey: true })
  fireEvent.keyDown(left, { key: 'b', repeat: true })
  expect(button('反悔')).toBeDisabled()
  fireEvent.keyDown(left, { key: 'b' })
  expect(button('细看已选《作品1》')).toBeVisible()
  fireEvent.keyDown(document.activeElement!, { key: 'A' })
  expect(button('细看已选《作品2》')).toBeVisible()
  fireEvent.keyDown(document.activeElement!, { key: 'a' })
  fireEvent.keyDown(document.activeElement!, { key: 'b' })
  expect(button('去布展')).toBeVisible()
})
