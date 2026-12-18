import { describe, expect, it } from 'vitest'
import { applyStylePreset, DEFAULT_CONFIG, generatePromptBlocks, assemblePrompt } from './prompt-engine'
import { LocalDemoAdapter } from './worker-adapter'

describe('prompt configuration contract', () => {
  it('applies visual presets without changing page layout controls', () => {
    const configured = { ...DEFAULT_CONFIG, deviceFrame: 'pixel' as const, heroAlignment: 'right' as const }
    const result = applyStylePreset(configured, 'editorial')

    expect(result.primaryColor).toBe('#b65b3f')
    expect(result.typography).toBe('editorial')
    expect(result.deviceFrame).toBe('pixel')
    expect(result.heroAlignment).toBe('right')
  })

  it('regenerates linked prompt blocks from current configuration', () => {
    const config = { ...DEFAULT_CONFIG, primaryColor: '#187d70', heroAlignment: 'center' as const, titleSize: 67, bodySize: 21 }
    const blocks = generatePromptBlocks(config, 'neutral')

    expect(blocks.map(({ id, elementId, title }) => [id, elementId, title])).toEqual([
      ['layout', 'hero', '版式结构'],
      ['content', 'content', '主标题'],
      ['description', 'description', '正文'],
      ['visual', 'visual', '产品视觉'],
      ['action', 'action', '行动按钮'],
      ['details', 'details', '卖点区'],
    ])
    for (const { text, effect } of blocks) {
      expect(effect).toBeTruthy()
      expect(text.length).toBeGreaterThanOrEqual(25)
      expect(text.length).toBeLessThanOrEqual(45)
    }
    expect(blocks[0].text).toMatch(/居中对齐.*舒展/)
    expect(blocks[1].text).toContain('让每一程，都有自己的节奏。')
    expect(blocks[1].text).toMatch(/现代无衬线.*67px/)
    expect(blocks[2].text).toContain('21px')
    expect(blocks[3].text).toMatch(/中性产品.*柔和阴影/)
    expect(blocks[4].text).toMatch(/#187d70.*16px/)
    expect(blocks[5].text).toContain('轻巧贴合、主动聆听、随身收纳')
    expect(generatePromptBlocks({ ...config, deviceFrame: 'pixel' }, 'neutral')).toEqual(blocks)
  })

  it('describes density as vertical padding around the selling points', () => {
    const details = generatePromptBlocks({ ...DEFAULT_CONFIG, density: 'compact' }, 'neutral')
      .find((block) => block.id === 'details')!
    expect(details.text).toMatch(/上下留白.*紧凑/)
    expect(details.effect).toContain('上下留白')
  })

  it('links the accent to the headline, button and feature icons', () => {
    const action = generatePromptBlocks({ ...DEFAULT_CONFIG, primaryColor: '#247ace' }, 'neutral')
      .find((block) => block.id === 'action')!
    expect(action.text).toMatch(/标题后半句.*按钮.*卖点图标.*主色 #247ace/)
    expect(action.effect).toContain('卖点图标')
  })

  it('applies the live radius to both the artwork and the CTA in the prompt', () => {
    const blocks = generatePromptBlocks({ ...DEFAULT_CONFIG, cornerRadius: 26 }, 'neutral')
    const visual = blocks.find((block) => block.id === 'visual')!
    expect(blocks.find((block) => block.id === 'action')?.text).toContain('按钮圆角 26px')
    expect(visual.text).toContain('产品图圆角 26px')
    expect(visual.effect).toContain('圆角')
  })

  it('keeps manual wording independent from regenerated parameters', () => {
    const corrected = { content: '标题写作「静听，自有节奏」。', visual: '只保留耳机特写。' }
    const config = applyStylePreset({ ...DEFAULT_CONFIG, titleSize: 39, bodySize: 14 }, 'technical')
    const blocks = generatePromptBlocks(config, 'technical', corrected)
    const prompt = assemblePrompt(blocks)

    expect(prompt).toContain('FORMA AUDIO')
    expect(prompt).toMatch(/标题写作「静听，自有节奏」。.*技术等宽.*39px/)
    expect(prompt).toMatch(/只保留耳机特写。.*暗色技术.*清晰/)
    expect(prompt).toContain('14px')
    expect(prompt).not.toMatch(/56px|18px|让每一程|niuma/)
    expect(blocks[1].effect).toContain('仅改提示词')
    expect(blocks[2].effect).not.toContain('仅改提示词')
    expect(generatePromptBlocks(config, 'technical', { action: '   ' })).toEqual(generatePromptBlocks(config, 'technical'))
  })
})

describe('local WorkerAdapter demo fixture', () => {
  it('records niuma-1 and the exact assembled prompt without making a remote call', async () => {
    const adapter = new LocalDemoAdapter()
    const prompt = 'exact local prompt fixture'
    const run = await adapter.run({
      pageType: 'product-showcase',
      layout: 'shared-product-showcase',
      style: 'neutral',
      config: DEFAULT_CONFIG,
      presetId: 'neutral',
      promptBlocks: generatePromptBlocks(DEFAULT_CONFIG, 'neutral'),
      prompt,
    })

    expect(run.model).toBe('niuma-1')
    expect(run.mode).toBe('local-demo')
    expect(run.prompt).toBe(prompt)
    expect(run.status).toBe('completed')
  })
})
