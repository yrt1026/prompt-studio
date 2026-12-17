import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Prompt Studio interactions', () => {
  it('applies a style preset while retaining editable style controls', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /温暖编辑/ }))

    expect(screen.getByLabelText('主色十六进制')).toHaveValue('#b65b3f')
    expect(screen.getByTestId('preview-page-current')).toHaveAttribute('data-preset', 'editorial')
  })

  it('highlights the linked preview element when a prompt block is selected', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: '选择产品内容提示词' }))

    expect(screen.getByTestId('preview-content')).toHaveAttribute('data-highlighted', 'true')
  })

  it('shows the before and after preview when comparison mode is enabled', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: '对比样式' }))

    expect(screen.getByText('调整前')).toBeInTheDocument()
    expect(screen.getByText('当前版本')).toBeInTheDocument()
  })
})
