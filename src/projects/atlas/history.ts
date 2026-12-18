import { DEFAULT_ATLAS, isConfig, isRecord, type AtlasConfig, type AtlasTarget } from './model'
import { MAX_PROSE, parts, type Design } from './prompts'

export const STORAGE_KEY = 'prompt-studio:atlas:v1'
export const MAX_NAME = 32
export const MAX_SNAPSHOTS = 20
const HISTORY_LIMIT = 60

export interface Snapshot {
  name: string
  design: Design
}

export interface State {
  selected: AtlasTarget
  present: Design
  past: Design[]
  future: Design[]
  group?: symbol
  snapshots: Snapshot[]
}

export type Action =
  | { type: 'select'; id: AtlasTarget }
  | { type: 'change'; patch: Partial<AtlasConfig>; group?: symbol }
  | { type: 'edit'; id: AtlasTarget; prose: string; group?: symbol }
  | { type: 'undo' | 'redo' | 'reset' }
  | { type: 'snapshot' | 'restore' | 'delete'; name: string }

export const initial: State = {
  present: { config: DEFAULT_ATLAS, edits: {} }, selected: 'trend', past: [], future: [], snapshots: [],
}

function commit(state: State, present: Design, group?: symbol): State {
  if (JSON.stringify(state.present) === JSON.stringify(present)) return state
  // A continuous gesture is one undo step; a second drag on the same dial is another.
  const past = group && group === state.group ? state.past : [...state.past, state.present].slice(-HISTORY_LIMIT)
  return { ...state, past, present, future: [], group }
}

export function reduce(state: State, action: Action): State {
  const { past, present, future, snapshots } = state
  switch (action.type) {
    case 'select': return { ...state, selected: action.id, group: undefined }
    case 'change': return commit(state, { ...present, config: { ...present.config, ...action.patch } }, action.group)
    case 'edit': {
      const edits = { ...present.edits }
      if (action.prose === parts[action.id].prose) delete edits[action.id]
      else edits[action.id] = action.prose
      return commit(state, { ...present, edits }, action.group)
    }
    case 'undo': return past.length ? {
      ...state, present: past[past.length - 1], past: past.slice(0, -1), future: [present, ...future], group: undefined,
    } : state
    case 'redo': return future.length ? {
      ...state, present: future[0], past: [...past, present], future: future.slice(1), group: undefined,
    } : state
    case 'reset': return commit(state, initial.present)
    case 'snapshot': {
      const name = action.name.trim()
      if (!name || name.length > MAX_NAME || snapshots.length >= MAX_SNAPSHOTS || snapshots.some(s => s.name === name)) return state
      return { ...state, snapshots: [{ name, design: present }, ...snapshots], group: undefined }
    }
    case 'restore': {
      const snapshot = snapshots.find(s => s.name === action.name)
      return snapshot ? commit(state, snapshot.design) : state
    }
    case 'delete': return { ...state, snapshots: snapshots.filter(s => s.name !== action.name) }
  }
}

function validDesign(value: unknown): value is Design {
  return isRecord(value) && Object.keys(value).length === 2 && isConfig(value.config) && isRecord(value.edits)
    && Object.entries(value.edits).every(([id, text]) => Object.hasOwn(parts, id) && typeof text === 'string' && text.length <= MAX_PROSE)
}

function validSnapshots(value: unknown): value is Snapshot[] {
  if (!Array.isArray(value) || value.length > MAX_SNAPSHOTS) return false
  const names = new Set<string>()
  for (const item of value) {
    if (!isRecord(item) || Object.keys(item).length !== 2 || !validDesign(item.design)) return false
    const { name } = item
    if (typeof name !== 'string' || !name || name.trim() !== name || name.length > MAX_NAME || names.has(name)) return false
    names.add(name)
  }
  return true
}

export function load(): State {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!isRecord(data) || data.version !== 1 || Object.keys(data).length !== 4 || !validDesign(data.present)
      || !validSnapshots(data.snapshots) || typeof data.selected !== 'string' || !Object.hasOwn(parts, data.selected)) return initial
    return { ...initial, selected: data.selected as AtlasTarget, present: data.present, snapshots: data.snapshots }
  } catch {
    return initial
  }
}

export function save({ selected, present, snapshots }: State) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, selected, present, snapshots }))
    return true
  } catch {
    return false
  }
}
