import type { PromptBlock, PreviewElementId, PromptBlockId } from '../prompt-engine'

interface PromptPanelProps {
  blocks: PromptBlock[]
  selectedElement: PreviewElementId
  editingBlock: PromptBlockId | null
  manualEdits: Partial<Record<PromptBlockId, string>>
  onSelect: (elementId: PreviewElementId) => void
  onToggleEdit: (blockId: PromptBlockId) => void
  onEdit: (blockId: PromptBlockId, value: string) => void
  onReset: (blockId: PromptBlockId) => void
}

function PromptPanel({ blocks, selectedElement, editingBlock, manualEdits, onSelect, onToggleEdit, onEdit, onReset }: PromptPanelProps) {
  return (
    <aside className="prompt-panel side-panel" aria-label="提示词拆解">
      <div className="panel-heading">
        <div>
          <div className="panel-kicker"><span>01</span> PROMPT MAP</div>
          <h2>指令拆解 <span className="block-count">{String(blocks.length).padStart(2, '0')}</span></h2>
        </div>
        <button className="quiet-icon-button" type="button" aria-label="重新生成提示词" title="配置变化时自动更新">↻</button>
      </div>
      <p className="panel-intro">自动拆分成可独立调整的指令块。选择一块查看它对应的页面元素。</p>
      <div className="prompt-blocks">
        {blocks.map((block, index) => {
          const isSelected = selectedElement === block.elementId
          const isEditing = editingBlock === block.id
          const isManuallyEdited = manualEdits[block.id] !== undefined
          return (
            <article className={`prompt-block ${isSelected ? 'is-selected' : ''} ${isEditing ? 'is-editing' : ''}`} key={block.id}>
              <div className="prompt-block-heading">
                <button
                  className="prompt-select-button"
                  type="button"
                  aria-label={`选择${block.title}提示词`}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(block.elementId)}
                >
                  <span className="prompt-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="prompt-title-group"><strong>{block.title}</strong><small>{block.kicker}</small></span>
                  {isManuallyEdited && <span className="edited-dot" aria-label="已人工修正" title="已人工修正" />}
                  <span className="prompt-chevron">{isSelected ? '↗' : '›'}</span>
                </button>
                <button
                  className={`edit-block-button ${isEditing ? 'is-open' : ''}`}
                  type="button"
                  aria-label={`${isEditing ? '完成' : '人工修正'}${block.title}`}
                  onClick={() => onToggleEdit(block.id)}
                >
                  {isEditing ? '完成' : '编辑'}
                </button>
              </div>
              {isEditing ? (
                <div className="prompt-editor">
                  <label className="sr-only" htmlFor={`prompt-edit-${block.id}`}>人工修正{block.title}提示词</label>
                  <textarea id={`prompt-edit-${block.id}`} value={block.text} onChange={(event) => onEdit(block.id, event.target.value)} rows={4} />
                  {isManuallyEdited && <button type="button" className="reset-edit" onClick={() => onReset(block.id)}>还原自动拆分</button>}
                </div>
              ) : (
                <button className="prompt-block-copy" type="button" onClick={() => onSelect(block.elementId)} tabIndex={-1} aria-hidden="true">
                  {block.text}
                </button>
              )}
            </article>
          )
        })}
      </div>
      <div className="prompt-panel-foot"><span className="auto-split-icon">⌘</span><span>本地自动拆分 <b>·</b> 支持人工修正</span></div>
    </aside>
  )
}

export default PromptPanel
