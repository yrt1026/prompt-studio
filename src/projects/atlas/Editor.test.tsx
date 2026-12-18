import { useReducer, useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Editor } from './Editor'
import { initial, reduce } from './history'
import { assemble, instruction, targets, type Section } from './prompts'

function Harness() {
  const [state, send] = useReducer(reduce, initial)
  const [tab, setTab] = useState<'local' | 'global' | 'diff'>('local')
  function focus(id: Section) {
    setTab(id === 'global' ? 'global' : 'local')
    if (id !== 'global') send({ type: 'select', id })
  }
  return <Editor state={state} send={send} tab={tab} setTab={setTab} focus={focus} saved base={initial.present} />
}

it('brings controls back into view when the short-screen inspector is the scroll container', () => {
  render(<Harness />)
  const pane = screen.getByLabelText('参数检查器')
  pane.scrollTop = 240
  fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'curve' } })
  expect(pane.scrollTop).toBe(0)
})

it('links each target to a relevant control and keeps the generated parameters live alongside edited prose', () => {
  render(<Harness />)
  const expected = ['展开宽度', '指标字号', '微图线宽', '趋势圆角', '曲线线宽', '上期对比线', '环带宽度', '环带宽度', '隔行底色', '最小行高', '状态样式']
  targets.forEach((id, index) => {
    fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: id } })
    expect(screen.getByLabelText(expected[index])).toBeInTheDocument()
  })
  fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'curve' } })
  fireEvent.click(screen.getByText('修正提示词'))
  fireEvent.change(screen.getByLabelText('修正销售曲线提示词'), { target: { value: '着重体现走势。' } })
  fireEvent.change(screen.getByLabelText('曲线线宽'), { target: { value: '5' } })
  fireEvent.click(screen.getByText('阶梯'))
  expect(screen.getByText(/着重体现走势。采用阶梯走线/)).toHaveTextContent('5px')
  fireEvent.click(screen.getByText('还原自动文案'))
  expect(screen.queryByText(/着重体现走势/)).not.toBeInTheDocument()
})

it('exports the displayed global or local paragraph, and only the full prompt from the diff list', () => {
  render(<Harness />)
  fireEvent.change(screen.getByLabelText('当前元素'), { target: { value: 'ring' } })
  const open = () => {
    fireEvent.click(screen.getByText('完整提示词'))
    return within(screen.getByRole('dialog'))
  }
  for (const [tab, id] of [['全局样式', 'global'], ['局部参数', 'ring']] as const) {
    fireEvent.click(screen.getByText(tab))
    const sheet = open()
    fireEvent.click(sheet.getByRole('button', { name: /当前段落/ }))
    expect(sheet.getByRole('textbox')).toHaveValue(instruction(initial.present, id))
    fireEvent.click(sheet.getByLabelText('关闭'))
  }
  fireEvent.click(screen.getByText(/提示词差异/))
  const sheet = open()
  expect(sheet.queryByText(/当前段落/)).not.toBeInTheDocument()
  expect(sheet.getByRole('textbox')).toHaveValue(assemble(initial.present))
})

it('inherits global settings until explicitly pinned; presets preserve local overrides and diffs return to the target', () => {
  render(<Harness />)
  const radius = () => screen.getByLabelText('趋势圆角')
  expect(radius()).toBeDisabled()
  fireEvent.click(screen.getByLabelText('单独设置趋势圆角'))
  fireEvent.change(radius(), { target: { value: '0' } })
  fireEvent.click(screen.getByText('全局样式'))
  fireEvent.click(screen.getByText('精密白'))
  const hex = screen.getByLabelText('全局主色十六进制')
  fireEvent.change(hex, { target: { value: 'red' } })
  expect(hex).toHaveAttribute('aria-invalid', 'true')
  fireEvent.blur(hex)
  expect(hex).toHaveValue('#096fce')
  fireEvent.click(screen.getByRole('button', { name: /提示词差异/ }))
  expect(screen.getAllByText(/#096fce/).length).toBeGreaterThan(0)
  fireEvent.click(screen.getByLabelText('定位：销售趋势'))
  expect(radius()).toHaveValue('0')
  expect(screen.getByLabelText('趋势主色十六进制')).toHaveValue('#096fce')
  fireEvent.click(screen.getByLabelText('单独设置趋势圆角'))
  expect(radius()).toHaveValue('8')
  expect(radius()).toBeDisabled()
})
