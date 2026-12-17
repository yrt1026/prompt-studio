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
    const config = { ...DEFAULT_CONFIG, primaryColor: '#187d70', heroAlignment: 'center' as const }
    const blocks = generatePromptBlocks(config, 'neutral')

    expect(blocks.map(({ id, elementId }) => [id, elementId])).toEqual([
      ['layout', 'hero'],
      ['visual', 'visual'],
      ['content', 'content'],
      ['details', 'details'],
    ])
    expect(blocks[0]?.text).toContain('居中对齐')
    expect(blocks[1]?.text).toContain('#187d70')
  })

  it('assembles exact prompt text while keeping manual block corrections', () => {
    const blocks = generatePromptBlocks(DEFAULT_CONFIG, 'neutral').map((block) =>
      block.id === 'content' ? { ...block, text: '手动修正：标题使用「静听，自有节奏」。' } : block,
    )
    const prompt = assemblePrompt(blocks)

    expect(prompt).toContain('手动修正：标题使用「静听，自有节奏」。')
    expect(prompt).not.toContain('为日常通勤与专注时刻设计')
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
