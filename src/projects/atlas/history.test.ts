import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_ATLAS } from './model'
import { initial, load, reduce, save, STORAGE_KEY } from './history'

beforeEach(() => {
  // Node 26 supplies a disabled global localStorage. Use jsdom's isolated Web Storage instead.
  window.sessionStorage.clear()
  vi.stubGlobal('localStorage', window.sessionStorage)
})
afterEach(() => { vi.unstubAllGlobals() })

describe('ATLAS design history', () => {
  it('round-trips only the current design, focus and named snapshots on a separate key', () => {
    localStorage.setItem('prompt-studio:settings:v1', 'FORMA')
    const base = reduce(initial, { type: 'select', id: 'sparkline' })
    const state = reduce(reduce(base, { type: 'change', patch: { fontSize: 16 } }), { type: 'snapshot', name: '大字' })
    expect(save(state)).toBe(true)
    expect(load()).toEqual({ ...state, past: [] })
    expect(localStorage.getItem('prompt-studio:settings:v1')).toBe('FORMA')
    expect(STORAGE_KEY).toBe('prompt-studio:atlas:v1')
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(data).not.toHaveProperty('past')
    const invalid = [null, { version: 2 }, { selected: 'constructor' }, { present: { ...state.present, edits: { unknown: '' } } },
      { snapshots: [...data.snapshots, ...data.snapshots] }, { snapshots: [{ name: '', design: data.present }] },
      { snapshots: [{ name: '无效', design: { config: {}, edits: {} } }] }]
    for (const item of invalid) {
      localStorage.setItem(STORAGE_KEY, item ? JSON.stringify({ ...data, ...item }) : 'unreadable')
      expect(load()).toEqual(initial)
    }
    vi.stubGlobal('localStorage', undefined)
    expect(save(state)).toBe(false)
    expect(load()).toEqual(initial)
  })

  it('keeps focus out of undo, groups a slider drag, branches after undo and snapshots the prose as well', () => {
    const drag = Symbol()
    let s = reduce(initial, { type: 'select', id: 'curve' })
    s = reduce(s, { type: 'change', patch: { lineWidth: 4 }, group: drag })
    s = reduce(s, { type: 'change', patch: { lineWidth: 5 }, group: drag })
    expect(s.past).toHaveLength(1)
    expect(reduce(s, { type: 'undo' }).present.config.lineWidth).toBe(3)
    s = reduce(s, { type: 'edit', id: 'curve', prose: '描边' })
    s = reduce(s, { type: 'snapshot', name: '粗线' })
    s = reduce(s, { type: 'reset' })
    expect(s.present).toEqual(initial.present)
    expect(s.selected).toBe('curve')
    s = reduce(s, { type: 'undo' })
    expect(s.present.edits.curve).toBe('描边')
    expect(reduce(s, { type: 'redo' }).present).toEqual(initial.present)
    s = reduce(s, { type: 'change', patch: { trendRadius: 0 } })
    expect(s.future).toHaveLength(0)
    s = reduce(s, { type: 'restore', name: '粗线' })
    expect(s.present).toEqual({ config: { ...DEFAULT_ATLAS, lineWidth: 5 }, edits: { curve: '描边' } })
    expect(reduce(s, { type: 'delete', name: '粗线' }).snapshots).toEqual([])
    expect(reduce(s, { type: 'snapshot', name: ' 粗线 ' })).toBe(s)
    expect(reduce(s, { type: 'snapshot', name: '  ' })).toBe(s)
  })
})
