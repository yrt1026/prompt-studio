import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { AtlasTarget } from './model'
import { parts, targets } from './prompts'
import { ArrowUpLeft, CornerDownRight } from 'lucide-react'

export interface Focus {
  selected: AtlasTarget
  onSelect: (target: AtlasTarget) => void
}

export function Branch({ selected, onSelect }: Focus) {
  const parent = parts[selected].parent
  const children = targets.filter(id => parts[id].parent === selected)
  if (parent) return (
    <button type="button" className="atw-branch" aria-label={`上一级：${parts[parent].title}`} onClick={() => onSelect(parent)}>
      <ArrowUpLeft size={14} />{parts[parent].title}
    </button>
  )
  return children.map(id => (
    <button key={id} type="button" className="atw-branch" aria-label={`深入：${parts[id].title}`} onClick={() => onSelect(id)}>
      <CornerDownRight size={14} />{parts[id].title}
    </button>
  ))
}

export function observeSize(nodes: Element[], measure: () => void, writesLayout = false) {
  measure()
  let frame = 0
  // Do not resize the observed print during its own notification cycle.
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    if (!writesLayout || !window.requestAnimationFrame) return measure()
    if (frame) window.cancelAnimationFrame(frame)
    frame = window.requestAnimationFrame(measure)
  })
  nodes.forEach(node => observer?.observe(node))
  window.addEventListener('resize', measure)
  return () => {
    if (frame) window.cancelAnimationFrame(frame)
    observer?.disconnect()
    window.removeEventListener('resize', measure)
  }
}

// Scale the same desktop or phone layout, never the labels or the editable controls.
export function Sample({ children, width = 1280, actual = false }: { children: ReactNode; width?: number; actual?: boolean }) {
  const frame = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const paper = frame.current!
    const content = page.current!
    return observeSize([paper, content], () => {
      const scale = paper.getBoundingClientRect().width / width
      if (!scale) return
      content.style.transform = `scale(${scale})`
      paper.style.height = `${Math.ceil(content.offsetHeight * scale)}px`
    }, true)
  }, [width, actual])
  return (
    <div className="atw-print" ref={frame} style={{ width: actual ? width : '100%', maxWidth: width }}>
      <div ref={page} className="atw-layout" style={{ width }}>{children}</div>
    </div>
  )
}
