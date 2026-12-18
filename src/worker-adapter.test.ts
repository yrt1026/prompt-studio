import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONFIG, generatePromptBlocks } from './prompt-engine'
import { LocalDemoAdapter, NiumaWorkerAdapter, type WorkerRunInput } from './worker-adapter'

const input: WorkerRunInput = {
  pageType: 'product-showcase',
  layout: 'shared-product-showcase',
  style: 'neutral',
  config: DEFAULT_CONFIG,
  presetId: 'neutral',
  promptBlocks: generatePromptBlocks(DEFAULT_CONFIG, 'neutral'),
  prompt: 'assembled prompt',
}

describe('worker adapters', () => {
  it('keeps the deterministic demo output while preserving structured input', async () => {
    const run = await new LocalDemoAdapter().run(input)
    expect(run.mode).toBe('local-demo')
    expect(run.prompt).toBe(input.prompt)
    expect(run.elements.map(({ id, label }) => [id, label])).toEqual(
      input.promptBlocks.map(({ elementId, title }) => [elementId, title]),
    )
    expect(run.promptBlockMapping).toEqual({
      layout: ['hero'], content: ['content'], description: ['description'],
      visual: ['visual'], action: ['action'], details: ['details'],
    })
  })

  it('normalizes a niuma worker response into a Studio run', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      runId: 'run-123',
      status: 'completed',
      assets: [{ id: 'asset-1', type: 'html', url: 'https://example.test/page.html' }],
      prompt: 'actual prompt',
      metadata: { provider: 'niuma-1' },
      elements: [{ id: 'hero', type: 'section', label: 'Hero' }],
      promptBlockMapping: { layout: ['hero'] },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })))

    const run = await new NiumaWorkerAdapter('https://worker.test/run').run(input)
    expect(run.id).toBe('run-123')
    expect(run.mode).toBe('niuma-1')
    expect(run.assets[0].url).toContain('page.html')
    expect(run.promptBlockMapping.layout).toEqual(['hero'])
    expect(fetch).toHaveBeenCalledWith('https://worker.test/run', expect.objectContaining({ method: 'POST' }))
    vi.unstubAllGlobals()
  })

  it('preserves failed worker runs without treating them as successful', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      runId: 'run-failed',
      status: 'failed',
      error: '生成超时',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))

    const run = await new NiumaWorkerAdapter('https://worker.test/run', fetchImpl).run(input)

    expect(run.status).toBe('failed')
    expect(run.error).toBe('生成超时')
  })

  it('falls back safely when the worker sends malformed JSON data', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      runId: 'run-malformed',
      createdAt: 'not-a-date',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))

    const run = await new NiumaWorkerAdapter('https://worker.test/run', fetchImpl).run(input)

    expect(run.id).toBe('run-malformed')
    expect(Number.isNaN(Date.parse(run.createdAt))).toBe(false)
  })

  it('rejects a worker response without an ID', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('null', { status: 200 }))

    await expect(new NiumaWorkerAdapter('https://worker.test/run', fetchImpl).run(input))
      .rejects.toThrow('worker 响应缺少运行 ID')
  })
})
