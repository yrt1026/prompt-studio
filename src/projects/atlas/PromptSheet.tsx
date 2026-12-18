import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Copy, FileText, X } from 'lucide-react'
import { assemble, instruction, sectionTitle, type Design, type Section } from './prompts'

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const node = dialog.current!
    if (node.showModal) node.showModal()
    else node.open = true
    return () => node.close?.()
  }, [])
  return (
    <dialog className="atw-sheet" ref={dialog} aria-labelledby={id} onCancel={close}>
      <header>
        <h2 id={id}>{title}</h2>
        <button type="button" className="atw-icon" aria-label="关闭" onClick={close}><X size={18} /></button>
      </header>
      {children}
    </dialog>
  )
}

function Transcript({ text, title }: { text: string; title: string }) {
  const field = useRef<HTMLTextAreaElement>(null)
  const [notice, setNotice] = useState('')
  async function copy(button: HTMLButtonElement) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setNotice('已复制')
        return
      }
    } catch { /* The selection path may still work on a restricted origin. */ }
    const input = field.current
    if (!input) return
    input.focus({ preventScroll: true })
    input.select()
    try {
      if (document.execCommand?.('copy')) {
        button.focus({ preventScroll: true })
        setNotice('已复制')
        return
      }
    } catch { /* Leave the selection available for a manual copy. */ }
    setNotice('已选中，请手动复制。')
  }
  return (
    <>
      <textarea readOnly aria-label={title} value={text} ref={field} rows={12} />
      <footer>
        <span role="status">{notice}</span>
        <button type="button" className="atw-primary" onClick={e => copy(e.currentTarget)}><Copy size={15} />复制提示词</button>
      </footer>
    </>
  )
}

export function PromptSheet({ design, selected }: { design: Design; selected: Section | null }) {
  const [open, setOpen] = useState(false)
  const [part, setPart] = useState(false)
  const section = part && selected
  const title = section ? sectionTitle(section) : '完整提示词'
  return (
    <>
      <button type="button" className="atw-button" aria-haspopup="dialog" onClick={() => { setPart(false); setOpen(true) }}>
        <FileText size={15} />完整提示词
      </button>
      {open && (
        <Sheet title="ATLAS · 提示词" close={() => setOpen(false)}>
          {selected && (
            <div className="atw-options" role="group" aria-label="复制范围">
              <button type="button" aria-pressed={!part} onClick={() => setPart(false)}>全文</button>
              <button type="button" aria-pressed={part} onClick={() => setPart(true)}>当前段落 · {sectionTitle(selected)}</button>
            </div>
          )}
          <Transcript key={title} title={title} text={section ? instruction(design, section) : assemble(design)} />
        </Sheet>
      )}
    </>
  )
}
