import type { PresetId, PreviewElementId, PromptBlock, StudioConfig } from './prompt-engine'

export type WorkerMode = 'local-demo' | 'niuma-1'

export interface WorkerRunInput {
  pageType: string
  layout: string
  style: PresetId
  config: StudioConfig
  presetId: PresetId
  promptBlocks: PromptBlock[]
  /** The exact prompt shown in Studio and sent to the worker. */
  prompt: string
}

export interface PageAsset {
  id: string
  type: string
  url: string
  name?: string
}

export interface PageElement {
  id: string
  type: string
  label: string
  assetId?: string
}

export interface WorkerRun {
  id: string
  model: 'niuma-1'
  status: 'completed' | 'failed'
  mode: WorkerMode
  createdAt: string
  prompt: string
  resultLabel: string
  assets: PageAsset[]
  metadata: Record<string, unknown>
  elements: PageElement[]
  promptBlockMapping: Record<string, string[]>
  error?: string
}

export interface WorkerAdapter {
  run(input: WorkerRunInput): Promise<WorkerRun>
}

const elementTypes: Record<PreviewElementId, string> = {
  hero: 'section', content: 'heading', description: 'paragraph',
  visual: 'visual', action: 'button', details: 'details',
}

function mappingFor(blocks: PromptBlock[]): Record<string, string[]> {
  return Object.fromEntries(blocks.map((block) => [block.id, [block.elementId]]))
}

/** Deterministic fixture adapter: local only, no network calls. */
export class LocalDemoAdapter implements WorkerAdapter {
  private runCount = 0

  async run(input: WorkerRunInput): Promise<WorkerRun> {
    this.runCount += 1
    return {
      id: `local-${String(this.runCount).padStart(3, '0')}`,
      model: 'niuma-1',
      status: 'completed',
      mode: 'local-demo',
      createdAt: new Date().toISOString(),
      prompt: input.prompt,
      resultLabel: '本地固定演示结果 · 未调用真实模型',
      assets: [],
      metadata: { adapter: 'local-demo', pageType: input.pageType },
      elements: input.promptBlocks.map(({ elementId, title }) => ({
        id: elementId, type: elementTypes[elementId], label: title,
      })),
      promptBlockMapping: mappingFor(input.promptBlocks),
    }
  }
}

export class WorkerAdapterError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message)
    this.name = 'WorkerAdapterError'
  }
}

type WorkerResponse = Partial<WorkerRun> & { runId?: string; assets?: PageAsset[] }

function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

/**
 * HTTP bridge for the niuma-1 worker. The endpoint should be a same-origin
 * server route/proxy so browser code never contains a model secret.
 */
export class NiumaWorkerAdapter implements WorkerAdapter {
  constructor(
    private readonly endpoint: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async run(input: WorkerRunInput): Promise<WorkerRun> {
    if (!this.endpoint) throw new WorkerAdapterError('未配置 niuma-1 worker 地址')
    let response: Response
    try {
      response = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageType: input.pageType,
          layout: input.layout,
          style: input.style,
          config: input.config,
          presetId: input.presetId,
          promptBlocks: input.promptBlocks,
          prompt: input.prompt,
        }),
      })
    } catch (error) {
      throw new WorkerAdapterError(`无法连接 niuma-1 worker：${error instanceof Error ? error.message : '网络错误'}`)
    }
    const rawBody = await response.json().catch(() => ({}))
    const body = rawBody && typeof rawBody === 'object' ? rawBody as WorkerResponse : {}
    if (!response.ok) {
      throw new WorkerAdapterError(typeof body.error === 'string' ? body.error : `worker 请求失败（${response.status}）`, response.status)
    }
    const runId = typeof body.runId === 'string' ? body.runId : typeof body.id === 'string' ? body.id : undefined
    if (!runId) throw new WorkerAdapterError('worker 响应缺少运行 ID')
    if (body.status !== undefined && body.status !== 'completed' && body.status !== 'failed') {
      throw new WorkerAdapterError('worker 响应包含无效运行状态')
    }
    return {
      id: runId,
      model: 'niuma-1',
      status: body.status ?? 'completed',
      mode: 'niuma-1',
      createdAt: isValidDateString(body.createdAt) ? body.createdAt : new Date().toISOString(),
      prompt: typeof body.prompt === 'string' ? body.prompt : input.prompt,
      resultLabel: typeof body.resultLabel === 'string' ? body.resultLabel : 'niuma-1 真实运行',
      assets: body.assets ?? [],
      metadata: body.metadata ?? {},
      elements: body.elements ?? [],
      promptBlockMapping: body.promptBlockMapping ?? mappingFor(input.promptBlocks),
      error: body.error,
    }
  }
}

export function createWorkerAdapter(): WorkerAdapter {
  const endpoint = import.meta.env.VITE_NIUMA_WORKER_URL ?? ''
  return endpoint ? new NiumaWorkerAdapter(endpoint) : new LocalDemoAdapter()
}
