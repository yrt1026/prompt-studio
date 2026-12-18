import { useEffect, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { Copy, Download, Link2, Palette } from 'lucide-react'
import type { describe } from './catalog'

type Brief = ReturnType<typeof describe>

function useNotice() {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const timer = window.setTimeout(() => setStatus(''), 2600)
    return () => window.clearTimeout(timer)
  }, [status])
  return [status, setStatus] as const
}

export function useCopy() {
  const [status, setStatus] = useNotice()
  const [manual, setManual] = useState<{ label: string; text: string; trigger: HTMLButtonElement } | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)

  function close() {
    manual?.trigger.focus({ preventScroll: true })
    setManual(null)
  }

  async function copy(trigger: HTMLButtonElement, text: string, label: string) {
    setStatus('')
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setManual(null)
        setStatus(`已复制${label}`)
        return
      }
    } catch {
      // Permission denied. Try the same path used on plain HTTP.
    }
    if (!trigger.isConnected) return
    // Keep selection and execCommand in the click gesture on LAN HTTP.
    flushSync(() => setManual({ text, label, trigger }))
    field.current?.focus({ preventScroll: true })
    field.current?.select()
    try {
      if (document.execCommand?.('copy')) {
        trigger.focus({ preventScroll: true })
        setManual(null)
        setStatus(`已复制${label}`)
      }
    } catch {
      // The selected text remains available for manual copying.
    }
  }

  const feedback = <>
    <span className="rl-feedback" role="status">{status}</span>
    {manual && <div className="rl-manual">
      <div role="status">已选中{manual.label}，请手动复制。</div>
      <textarea ref={field} aria-label={`手动复制${manual.label}`} readOnly rows={4} value={manual.text}
        onKeyDown={event => { if (event.key === 'Escape') close() }} />
      <button type="button" onClick={close}>关闭</button>
    </div>}
  </>
  return { copy, feedback }
}

export function CopyPrompts({ brief }: { brief: Brief }) {
  const { copy, feedback } = useCopy()
  return (
    <div className="rl-copy">
      <button type="button" onClick={event => copy(event.currentTarget, brief.prompt, '完整提示词')}><Copy size={16} aria-hidden="true" />复制完整提示词</button>
      <button type="button" onClick={event => copy(event.currentTarget, brief.palettePrompt, '配色')}><Palette size={17} aria-hidden="true" />仅复制配色</button>
      {feedback}
    </div>
  )
}

function CopyLink({ hash }: { hash: string }) {
  const { copy, feedback } = useCopy()
  return (
    <div className="rl-link">
      <button type="button" onClick={event => copy(event.currentTarget, `${location.origin}${location.pathname}${hash}`, '参考链接')}>
        <Link2 size={16} aria-hidden="true" />复制参考链接
      </button>
      {feedback}
    </div>
  )
}

function download(name: string, file: Blob) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.download = name
  anchor.href = url
  document.body.append(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}

interface FilesProps {
  id: string
  brief: Brief
  hash: string
  canvas: RefObject<HTMLDivElement | null>
}

export function ReferenceFiles({ id, brief, hash, canvas }: FilesProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useNotice()

  function save(format: 'md' | 'json' | 'png', file: Blob) {
    const name = `${id}-v1.${format}`
    download(name, file)
    setNotice(`已请求下载 ${name}`)
  }

  function saveCopy(format: 'md' | 'json') {
    setError('')
    const text = format === 'md' ? brief.markdown : brief.json
    const mime = format === 'md' ? 'text/markdown' : 'application/json'
    try {
      save(format, new Blob([text], { type: `${mime};charset=utf-8` }))
    } catch {
      setError('文件下载失败，请检查浏览器设置，或直接复制提示词。')
    }
  }

  async function saveImage(button: HTMLButtonElement) {
    setBusy(true)
    setError('')
    try {
      const { domToBlob } = await import('modern-screenshot')
      await document.fonts?.ready
      if (!button.isConnected || !canvas.current) return
      const image = await domToBlob(canvas.current, { scale: 2, type: 'image/png' })
      if (!image.size) throw new Error('empty image')
      if (button.isConnected) save('png', image)
    } catch {
      setError('PNG 生成失败。请重试或直接截取样例。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rl-transfer">
      <div className="rl-files">
        <CopyLink hash={hash} />
        <div role="group" aria-label="下载参考">
          <Download size={16} aria-hidden="true" />
          <button type="button" aria-label="下载 PNG" disabled={busy} onClick={event => saveImage(event.currentTarget)}>PNG</button>
          <button type="button" aria-label="下载 Markdown" onClick={() => saveCopy('md')}>Markdown</button>
          <button type="button" aria-label="下载 JSON" onClick={() => saveCopy('json')}>JSON</button>
        </div>
      </div>
      {error ? <p role="alert">{error}</p> : (
        <p role="status">{busy ? '正在生成 PNG…' : notice || '链接保留当前参数。AI 无法访问本站时，可直接发送提示词和 PNG。'}</p>
      )}
    </div>
  )
}

export function PromptPreview({ brief }: { brief: Brief }) {
  const [palette, setPalette] = useState(false)
  return (
    <section className="rl-preview" aria-label="提示词预览">
      <div className="rl-scope" role="group" aria-label="参考范围">
        <button type="button" aria-pressed={!palette} onClick={() => setPalette(false)}>完整提示词</button>
        <button type="button" aria-pressed={palette} onClick={() => setPalette(true)}>仅配色</button>
      </div>
      <p>{palette ? brief.palettePrompt : brief.prompt}</p>
    </section>
  )
}
