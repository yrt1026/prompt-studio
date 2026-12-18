import { works } from './collection'

const key = 'prompt-studio:muse:v1'
const ids = new Set(works.map(work => work.id))

export type MuseDraft = {
  version: 1
  focusId: string
  selected: string[]
  title: string
}

export function freshDraft(): MuseDraft {
  return { version: 1, focusId: works[0].id, selected: [], title: '' }
}

export function readDraft(): MuseDraft {
  return readStoredDraft() ?? freshDraft()
}

export type StoredDraft = { available: boolean; draft: MuseDraft | null }

export function readStoredDraftState(): StoredDraft {
  try {
    const raw = localStorage.getItem(key)
    const data = raw === null ? null : JSON.parse(raw)
    if (data?.version === 1 && ids.has(data.focusId)
      && Array.isArray(data.selected) && data.selected.length <= 3
      && data.selected.every((id: string) => ids.has(id)) && new Set(data.selected).size === data.selected.length
      && typeof data.title === 'string' && data.title.length <= 24) {
      return {
        available: true,
        draft: { version: 1, focusId: data.focusId, selected: data.selected, title: data.title },
      }
    }
    return { available: true, draft: null }
  } catch { /* blocked or unreadable; keep curating in memory */ }
  return { available: false, draft: null }
}

export function readStoredDraft(): MuseDraft | null {
  return readStoredDraftState().draft
}

export function saveDraft(data: MuseDraft) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
