import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react'
import { contrastColor } from '../contrast'
import type { PreviewElementId, StudioConfig } from '../prompt-engine'
import ProductArtwork, { type ArtworkOptions } from './ProductArtwork'
import './product-preview.css'

interface ProductPreviewProps extends ArtworkOptions {
  config: StudioConfig
  highlightedElement: PreviewElementId | null
  onSelect?: (elementId: PreviewElementId) => void
  style: CSSProperties
  testId: string
  piece?: Exclude<PreviewElementId, 'description'>
  mode?: 'map' | 'preview' | 'studio'
}

const topics = [
  {
    name: '声音设计',
    heading: '在车厢里，也听得清低声吟唱。',
    copy: '通勤时开启主动降噪，减轻车轮和空调的低频轰鸣。到站前切换到通透模式，不摘耳机也能听清报站声。',
  },
  {
    name: '佩戴指南',
    heading: '先选对耳塞尺寸。',
    copy: '从中号耳塞试起。分清左右耳，沿耳廓轻轻旋转，直到耳塞贴合。轻晃头部，如果耳机松动，换大一号；如果有压迫感，换小一号。',
  },
  {
    name: '包装清单',
    heading: '打开静听一号。',
    copy: '盒内包含左右耳机各一只、磁吸充电盒、三对硅胶耳塞（小、中、大）和一根 USB-C 充电线。中号耳塞已装在耳机上。',
  },
]

function ProductDialog({ initialTopic, onDismiss }: { initialTopic: number; onDismiss: () => void }) {
  const [active, setActive] = useState(initialTopic)
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const trigger = document.activeElement
    if (dialog.showModal) dialog.showModal()
    else dialog.open = true
    dialog.querySelector('button')?.focus()
    return () => {
      dialog.close?.()
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="product-dialog"
      aria-label="静听一号"
      aria-modal="true"
      onCancel={onDismiss}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss() }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.stopPropagation()
        event.preventDefault()
        onDismiss()
      }}
    >
      <div className="dialog-body">
        <button type="button" className="dialog-close" aria-label="关闭" onClick={onDismiss}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
        <h2>静听一号</h2>
        <div className="dialog-topics">
          {topics.map(({ name }, index) => (
            <button type="button" key={name} aria-pressed={active === index} onClick={() => setActive(index)}>{name}</button>
          ))}
        </div>
        <div aria-live="polite">
          <h3>{topics[active].heading}</h3>
          <p>{topics[active].copy}</p>
        </div>
      </div>
    </dialog>
  )
}

const features = [
  { name: '轻巧贴合', text: '三种尺寸，柔软硅胶耳塞', path: 'M5 35 26 14M11 29C4 12 22 6 35 5c0 14-5 30-24 24ZM17 23l-1-7M17 23h8' },
  { name: '主动聆听', text: '降噪与通透，随心切换', path: 'M4 18v4M9 13v14M14 6v28M19 12v16M24 9v22M29 15v10M34 18v4' },
  { name: '随身收纳', text: '磁吸入盒，随放随充', path: 'M4 17q0-9 10-9h12q10 0 10 9v5q0 10-10 10H14Q4 32 4 22ZM4 17q16 3 32 0M19 25h2' },
]

function ProductDocument({
  config, presetId, highlightedElement, onSelect, mode, piece, finish, onFinishChange,
}: Omit<ProductPreviewProps, 'style' | 'testId'>) {
  const [topic, setTopic] = useState<number | null>(null)
  const Title = piece ? 'h2' : 'h1'
  const Action = mode === 'preview' || onSelect ? 'button' : 'span'

  function target(id: PreviewElementId, label?: string) {
    if (mode === 'preview' || !onSelect) return {}
    const layout = id === 'hero'
    return {
      'data-preview-element': id,
      'data-highlighted': highlightedElement === id,
      role: layout ? 'group' : 'button',
      tabIndex: 0,
      'aria-label': label,
      'aria-keyshortcuts': layout ? 'Enter Space' : undefined,
      'aria-pressed': layout ? undefined : highlightedElement === id,
      onClick(event: MouseEvent) {
        event.stopPropagation()
        onSelect(id)
      },
      onKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        event.stopPropagation()
        onSelect(id)
      },
    }
  }

  return (
    <article className={`product-document theme-${presetId} type-${config.typography} density-${config.density} shadow-${config.shadow}`}>
      {!piece && <header className="product-header">
        <div className="product-brand">
          <svg viewBox="0 0 34 32" aria-hidden="true" fill="currentColor">
            <path d="M1 29 11 6q1-3 4-3h18l-3 7H16L8 29Zm11 0 6-15h11l-3 7h-4l-3 8Z" />
          </svg>
          <span>FORMA AUDIO</span>
        </div>
        {mode === 'preview' ? (
          <nav className="product-nav" aria-label="商品页导航">
            {topics.map(({ name }, index) => (
              <button type="button" key={name} aria-haspopup="dialog" onClick={() => setTopic(index)}>{name}</button>
            ))}
          </nav>
        ) : <span className="product-model">WIRELESS AUDIO　/　FA–01</span>}
      </header>}
      {piece !== 'details' && <section className={`product-hero align-${config.heroAlignment}`} {...target('hero', '选择主视觉版式')}>
        {piece !== 'visual' && <div className="hero-copy">
          {piece !== 'action' && <>
            <div className="product-kicker">静听一号 <i /> 真无线降噪耳机</div>
            <Title className="product-title" data-testid="preview-content" {...target('content')} aria-label="让每一程，都有自己的节奏。">让每一程，<em>都有自己的节奏。</em></Title>
            <p className="product-description" {...target('description')}>为日常通勤与专注时刻设计。轻巧佩戴，自在聆听，把喜欢的声音带在身边。</p>
          </>}
          {piece !== 'content' && <Action
            className="product-cta"
            style={{ color: contrastColor(config.primaryColor) }}
            type={Action === 'button' ? 'button' : undefined}
            {...(mode === 'preview' ? { 'aria-haspopup': 'dialog' as const, onClick: () => setTopic(0) } : target('action'))}
          >
            探索静听一号
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h19m-7-7 7 7-7 7" /></svg>
          </Action>}
        </div>}
        {(!piece || piece === 'hero' || piece === 'visual') && <div className="product-art" {...target('visual', '产品视觉')}>
          <ProductArtwork key={presetId} presetId={presetId} interactive={mode === 'preview'}
            finish={finish} onFinishChange={onFinishChange} />
        </div>}
      </section>}
      {(!piece || piece === 'details') && <section className="product-details" {...target('details', '商品细节')}>
        {features.map(({ name, text, path }) => (
          <div className="detail-cell" key={name}>
            <svg viewBox="0 0 40 40" aria-hidden="true"><path d={path} /></svg>
            <div><strong>{name}</strong><small>{text}</small></div>
          </div>
        ))}
      </section>}
      {mode === 'preview' && topic !== null && <ProductDialog initialTopic={topic} onDismiss={() => setTopic(null)} />}
    </article>
  )
}

export default function ProductPreview({ style, testId, mode = 'studio', ...page }: ProductPreviewProps) {
  const frame = mode === 'studio' ? page.config.deviceFrame : null
  return (
    <div
      className={`forma${frame ? ` device-frame frame-${frame}` : ''}`}
      data-mode={mode}
      data-testid={testId}
      data-preset={page.presetId}
      style={style}
    >
      {frame === 'browser' && (
        <div className="browser-chrome" aria-hidden="true">
          <span /><span /><span />
          <div className="browser-address">forma.audio</div>
        </div>
      )}
      <ProductDocument key={page.piece ? `${mode}-${page.piece}-${page.presetId}` : mode} mode={mode} {...page} />
      {frame === 'iphone' && <div className="device-notch" aria-hidden="true" />}
      {frame === 'pixel' && <div className="device-camera" aria-hidden="true" />}
    </div>
  )
}
