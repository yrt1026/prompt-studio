// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  STORAGE_KEY,
  choices,
  defaultDesign,
  explain,
  initialState,
  isDesign,
  loadState,
  parts,
  reduceVela,
  saveState,
} from './model'

describe('VELA visual language contract', () => {
  it('keeps the shared scene, order, and everyday names stable', () => {
    expect(defaultDesign).toEqual({
      nav: 'clear', hero: 'bleed', type: 'sans', tone: 'dusk', story: 'spread', facts: 'strip',
    })
    expect(parts).toEqual(['nav', 'hero', 'type', 'tone', 'story', 'facts'])
    expect(parts.map(part => explain(part, defaultDesign).name)).toEqual([
      '顶部导航栏', '首屏构图', '车型标题', '影像色调', '图文编排', '参数排布',
    ])
    expect(parts.map(part => explain(part, defaultDesign).number)).toEqual(['01', '02', '03', '04', '05', '06'])
    expect(parts.map(part => explain(part, defaultDesign).scene)).toEqual([
      'opening', 'opening', 'opening', 'opening', 'story', 'facts',
    ])
  })

  it('matches the instructions to a split hero and narrow parameter layout', () => {
    const strip = explain('facts', defaultDesign)
    expect(strip.phrase).toContain('两行两列')
    expect(strip.detail).toContain('两行两列')
    for (const nav of ['clear', 'frost'] as const) {
      const split = explain('nav', { ...defaultDesign, nav, hero: 'split' })
      const poster = explain('nav', { ...defaultDesign, nav, hero: 'bleed' })
      expect(split.phrase).toMatch(/窄屏.*文字区的底色/)
      expect(split.detail).toMatch(/窄屏.*文字区的底色/)
      expect(poster.phrase).not.toContain('文字区的底色')
      expect(poster.detail).not.toContain('文字区的底色')
      expect(split.phrase).not.toContain('照片上')
      expect(split.detail).not.toContain('照片')
      expect(split.choice).not.toContain('照片')
    }
  })

  it('describes every option accurately in plain Chinese and changes the copyable phrase', () => {
    for (const part of parts) {
      const phrases = choices[part].map(({ value }) => {
        const config = { ...defaultDesign, [part]: value }
        expect(isDesign(config)).toBe(true)
        return explain(part, config).phrase
      })
      expect(new Set(phrases).size).toBe(choices[part].length)
      expect(phrases.every(phrase => phrase.trim().length > 10)).toBe(true)
    }
    expect(explain('nav', { ...defaultDesign, nav: 'frost' }).phrase).toContain('磨砂玻璃')
    expect(explain('hero', { ...defaultDesign, hero: 'split' }).phrase).toContain('文字放在车图旁边')
    expect(explain('type', { ...defaultDesign, type: 'serif' }).phrase).toContain('斜体衬线')
    expect(explain('tone', { ...defaultDesign, tone: 'mono' }).phrase).toContain('黑白')
    expect(explain('story', { ...defaultDesign, story: 'stack' }).phrase).toContain('照片放上方')
    expect(explain('facts', { ...defaultDesign, facts: 'list' }).phrase).toContain('一项一行')
  })
})

describe('VELA draft persistence', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(window, 'localStorage', { configurable: true, value: window.sessionStorage })
    window.localStorage.clear()
  })

  it('validates the complete design and ignores malformed stored drafts', () => {
    expect(isDesign(defaultDesign)).toBe(true)
    expect(isDesign({ ...defaultDesign, tone: 'neon' })).toBe(false)
    expect(isDesign({ ...defaultDesign, surprise: true })).toBe(false)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, config: { ...defaultDesign, tone: 'neon' }, selected: 'tone' }))
    expect(loadState()).toEqual(initialState)
  })

  it('rejects non-string choices even when they stringify to a valid option', () => {
    for (const part of parts) {
      const config = { ...defaultDesign, [part]: [defaultDesign[part]] }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, config, selected: part }))
      expect(loadState()).toEqual(initialState)
      expect(isDesign(config)).toBe(false)
    }
  })

  it('rejects malformed presentation data and unknown keys in either v1 shape', () => {
    const base = { version: 1, config: defaultDesign, selected: 'story' }
    const presentation = { angle: 'rear', slide: 'detail' }
    for (const extra of [
      { surprise: true }, { presentation, surprise: true }, { presentation: null },
      { presentation: { ...presentation, angle: ['rear'] } }, { presentation: { ...presentation, slide: 'front' } },
      { presentation: { ...presentation, surprise: true } }, { presentation: { slide: 'side' } },
      { presentation, version: 2 }, { presentation, selected: 'unknown' },
    ]) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...base, ...extra }))
      expect(loadState()).toEqual(initialState)
    }
  })

  it('round-trips viewing preferences separately from an existing v1 design without touching other projects', () => {
    const legacy = { config: { ...defaultDesign, type: 'serif' }, selected: 'type' } as const
    const key = 'prompt-studio:vela:v1'
    localStorage.setItem(key, JSON.stringify({ version: 1, ...legacy }))
    localStorage.setItem('prompt-studio:atlas:v1', 'ATLAS')
    localStorage.setItem('prompt-studio:settings:v1', 'FORMA')
    expect(loadState()).toEqual(legacy)

    const viewed = { ...legacy, presentation: { angle: 'rear', slide: 'side' } } as const
    expect(saveState(viewed)).toBe(true)
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ version: 1, ...viewed })
    expect(loadState()).toEqual(viewed)
    expect(localStorage.getItem('prompt-studio:atlas:v1')).toBe('ATLAS')
    expect(localStorage.getItem('prompt-studio:settings:v1')).toBe('FORMA')
  })

  it('saves the selected language choice and restores it without history state', () => {
    const changed = reduceVela(initialState, { type: 'change', key: 'tone', value: 'cool' })
    const selected = reduceVela(changed, { type: 'select', part: 'tone' })
    expect(saveState(selected)).toBe(true)
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual({
      version: 1, config: { ...defaultDesign, tone: 'cool' }, selected: 'tone',
    })
    expect(loadState()).toEqual(selected)
  })

  it('reports blocked storage so the app shell can retain an in-memory draft', () => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => { throw new Error('blocked') } })
    expect(saveState(initialState)).toBe(false)
    expect(loadState()).toEqual(initialState)
  })
})
