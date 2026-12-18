import { useState, type Dispatch } from 'react'
import { BookmarkPlus, Trash2 } from 'lucide-react'
import { MAX_NAME, MAX_SNAPSHOTS, type Action, type Snapshot } from './history'
import { presets } from './model'
import { Sheet } from './PromptSheet'

interface LibraryProps {
  snapshots: Snapshot[]
  saved: boolean
  send: Dispatch<Action>
  compare: (name: string) => void
  close: () => void
}

export function Snapshots({ snapshots, saved, send, compare, close }: LibraryProps) {
  const [draft, setDraft] = useState('')
  const [deleting, setDeleting] = useState('')
  const name = draft.trim()
  const full = snapshots.length >= MAX_SNAPSHOTS
  const duplicate = snapshots.some(s => s.name === name)
  return (
    <Sheet title="设计快照" close={close}>
      <form className="atw-save" onSubmit={e => {
        e.preventDefault()
        if (!name || duplicate || full) return
        send({ type: 'snapshot', name })
        setDraft('')
        setDeleting('')
      }}>
        <input aria-label="快照名称" placeholder="为当前版本命名" type="text" maxLength={MAX_NAME} value={draft}
          onChange={event => setDraft(event.target.value)} />
        <button type="submit" className="atw-primary" disabled={!name || duplicate || full}>
          <BookmarkPlus size={16} />保存快照
        </button>
      </form>
      <small role="status">
        {full ? '已达上限，请先删除旧快照。' : duplicate ? '该名称已被使用。' : saved
          ? `仅在此浏览器保存参数和提示词。${snapshots.length} / ${MAX_SNAPSHOTS}`
          : '浏览器存储不可用，快照仅在本次编辑期间有效。'}
      </small>
      <ul className="atw-library">
        {snapshots.map(({ name, design }) => (
          <li key={name}>
            <div><strong>{name}</strong><small>{presets[design.config.theme].name} · {design.config.accent}</small></div>
            {deleting === name ? (
              <>
                <button type="button" onClick={() => setDeleting('')}>取消</button>
                <button type="button" className="atw-danger" onClick={() => { send({ type: 'delete', name }); setDeleting('') }}>确认删除</button>
              </>
            ) : (
              <>
                <button type="button" aria-label={`对比：${name}`} onClick={() => { compare(name); close() }}>对比</button>
                <button type="button" aria-label={`恢复：${name}`} onClick={() => { send({ type: 'restore', name }); close() }}>恢复</button>
                <button type="button" className="atw-icon" aria-label={`删除：${name}`} onClick={() => setDeleting(name)}><Trash2 size={16} /></button>
              </>
            )}
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
