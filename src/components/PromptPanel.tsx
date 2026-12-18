import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { MAP_ELEMENTS, type PreviewElementId, type PromptBlock } from '../prompt-engine'
import './prompt-plate.css'

interface PromptPanelProps {
  blocks: PromptBlock[]
  selectedElement: PreviewElementId
  onSelect: (elementId: PreviewElementId) => void
  assembledPrompt: string
  children: ReactNode
}

function measureLeaders(drawing: HTMLElement) {
  const origin = drawing.getBoundingClientRect()
  const sample = drawing.querySelector('.prompt-plate__sample')!.getBoundingClientRect()
  return MAP_ELEMENTS.flatMap(({ elementId, serial, margin }) => {
    const label = drawing.querySelector(`[data-plate-label="${elementId}"]`)?.getBoundingClientRect()
    const target = drawing.querySelector(`[data-preview-element="${elementId}"]`)?.getBoundingClientRect()
    if (!label?.width || !target?.width) return []

    const left = margin === 'left'
    const start = (left ? label.right : label.left) - origin.left
    const top = label.top - origin.top + label.height / 2
    const edge = (left ? sample.left : sample.right) - origin.left
    const x = (left ? target.left - 4 : target.right + 4) - origin.left
    // The hero frames the artwork. Pin it near the top, not on the artwork's leader.
    const y = target.top - origin.top + (elementId === 'hero' ? Math.min(20, target.height / 10) : target.height / 2)

    // Keep the angled section entirely in the gutter, then land horizontally.
    const inset = (edge - start) * 0.18
    const path = `M${start} ${top} H${start + inset} L${edge - inset} ${y} H${x}`
    return [{ elementId, serial, path, x, y, edge }]
  })
}

function FullPrompt({ text }: { text: string }) {
  const id = useId()
  const viewer = useRef<HTMLTextAreaElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => setStatus(''), [text])
  useEffect(() => {
    if (status !== '已复制') return
    const timeout = window.setTimeout(() => setStatus(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [status])

  function toggle() {
    setStatus('')
    setExpanded(!expanded)
  }

  async function copy(button: HTMLButtonElement) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setStatus('已复制')
        return
      }
    } catch {
      // Permission was refused. The browser may still allow a selection copy.
    }

    // HTTP LANs lack navigator.clipboard. Select while the user gesture is live.
    if (!viewer.current) return
    flushSync(() => setExpanded(true))
    viewer.current.focus({ preventScroll: true })
    viewer.current.select()
    try {
      if (document.execCommand?.('copy')) {
        button.focus({ preventScroll: true })
        if (!expanded) setExpanded(false)
        setStatus('已复制')
        return
      }
    } catch {
      // Leave the text visible and selected for a manual copy.
    }
    setStatus('已选中全文，请手动复制。')
  }

  return (
    <figcaption className="prompt-plate__transcript">
      <div className="prompt-plate__tools">
        <button type="button" aria-expanded={expanded} aria-controls={id} onClick={toggle}>
          {expanded ? '收起' : '查看'}完整提示词
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m3 6 5 5 5-5" />
          </svg>
        </button>
        <button type="button" onClick={event => copy(event.currentTarget)}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.35">
            <rect x="6.5" y="6.5" width="9" height="10" rx="1" />
            <path d="M3.5 12.5h-1v-11h10v2" />
          </svg>
          复制提示词
        </button>
        <span role="status">{status}</span>
      </div>
      <textarea ref={viewer} hidden={!expanded} id={id} readOnly rows={12} aria-label="完整提示词" value={text} />
    </figcaption>
  )
}

export default function PromptPanel({ blocks, selectedElement, onSelect, assembledPrompt, children }: PromptPanelProps) {
  const id = useId()
  const drawing = useRef<HTMLDivElement>(null)
  const [leaders, setLeaders] = useState<ReturnType<typeof measureLeaders>>([])

  useLayoutEffect(() => {
    const root = drawing.current!
    const refresh = () => setLeaders(measureLeaders(root))
    refresh()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refresh)
    observer?.observe(root)
    root.querySelectorAll('.prompt-plate__sample, [data-preview-element], [data-plate-label]').forEach(node => observer?.observe(node))
    window.addEventListener('resize', refresh)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', refresh)
    }
  }, [blocks, children, selectedElement])

  return (
    <figure className="prompt-plate" aria-label="提示词拆解">
      <div className="prompt-plate__drawing" ref={drawing}>
        <div className="prompt-plate__sample">{children}</div>
        {MAP_ELEMENTS.map(({ elementId, serial, margin }) => {
          const block = blocks.find(item => item.elementId === elementId)
          if (!block) return null
          const name = `${id}-${elementId}`
          return (
            <div
              key={elementId}
              className="prompt-plate__note"
              data-margin={margin}
              data-active={elementId === selectedElement}
            >
              <button
                type="button"
                className="prompt-plate__label"
                data-plate-label={elementId}
                aria-label={`选择${block.title}提示词`}
                aria-describedby={`${name}-text ${name}-effect`}
                aria-pressed={elementId === selectedElement}
                onClick={() => onSelect(elementId)}
              >
                <span className="prompt-plate__index">{serial}</span>
                <strong>{block.title}</strong>
              </button>
              <div className="prompt-plate__annotation" data-title={block.title}>
                <span id={`${name}-text`} className="prompt-plate__text">{block.text}</span>
                <span id={`${name}-effect`} className="prompt-plate__effect">
                  <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.35">
                    <path d="M2 2v8h11m-4-4 4 4-4 4" />
                  </svg>
                  {block.effect}
                </span>
              </div>
            </div>
          )
        })}
        <svg className="prompt-plate__leaders" aria-hidden="true" focusable="false">
          {leaders.map(({ elementId, serial, path, x, y, edge }) => (
            <g key={elementId} data-leader={elementId} data-active={elementId === selectedElement}>
              <path className="prompt-plate__wire" d={path} />
              <circle className="prompt-plate__pin" cx={x} cy={y} r="3.6" />
              <circle className="prompt-plate__ring" cx={x} cy={y} r="7" />
              <g className="prompt-plate__tag">
                <line x1={edge} y1={y} x2={x} y2={y} />
                <circle cx={edge} cy={y} r="13" />
                <text x={edge} y={y} dy=".35em" textAnchor="middle">{serial}</text>
              </g>
            </g>
          ))}
        </svg>
      </div>
      <FullPrompt text={assembledPrompt} />
    </figure>
  )
}
