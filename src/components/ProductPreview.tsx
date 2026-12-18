import type { CSSProperties, KeyboardEvent } from 'react'
import type { PresetId, PreviewElementId, StudioConfig } from '../prompt-engine'

interface ProductPreviewProps {
  config: StudioConfig
  presetId: PresetId
  highlightedElement: PreviewElementId | null
  onSelect: (elementId: PreviewElementId) => void
  style: CSSProperties
  testId: string
}

function ProductPreview({ config, presetId, highlightedElement, onSelect, style, testId }: ProductPreviewProps) {
  const frame = config.deviceFrame
  const activate = (event: KeyboardEvent, elementId: PreviewElementId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(elementId)
    }
  }
  return (
    <div className={`device-frame frame-${frame}`} data-testid={testId} data-preset={presetId} style={style}>
      {frame === 'browser' && <div className="browser-chrome"><span /><span /><span /><div className="browser-address">forma.audio / 静听一号</div><i>↗</i></div>}
      <article className={`product-document theme-${presetId} type-${config.typography} density-${config.density} shadow-${config.shadow}`}>
        <header className="product-header">
          <a className="product-brand" href="#product" onClick={(event) => event.preventDefault()}>
            <span className="product-brand-symbol"><i /><i /></span><span>FORMA<span className="brand-light">/ AUDIO</span></span>
          </a>
          <nav className="product-nav" aria-label="商品页导航"><a href="#series" onClick={(event) => event.preventDefault()}>系列产品</a><a href="#story" onClick={(event) => event.preventDefault()}>品牌故事</a><a href="#notes" onClick={(event) => event.preventDefault()}>声音笔记</a></nav>
          <button className="product-header-action" type="button">了解产品 <span>↗</span></button>
        </header>
        <section
          className={`product-hero align-${config.heroAlignment} preview-target ${highlightedElement === 'hero' ? 'is-highlighted' : ''}`}
          data-preview-element="hero"
          data-highlighted={highlightedElement === 'hero' ? 'true' : 'false'}
          onClick={() => onSelect('hero')}
          aria-label="主视觉版式"
        >
          <div className="hero-copy preview-target" data-testid="preview-content" data-preview-element="content" data-highlighted={highlightedElement === 'content' ? 'true' : 'false'} onClick={(event) => { event.stopPropagation(); onSelect('content') }}>
            <div className="product-kicker"><span>01</span><i /> WIRELESS SOUND · 2025</div>
            <h1 className="product-title">让每一程，<br /><em>都有自己的节奏。</em></h1>
            <p className="product-description">为日常通勤与专注时刻设计。轻巧佩戴，自在聆听，把喜欢的声音带在身边。</p>
            <div className="hero-actions">
              <button className="product-cta" type="button">探索静听一号 <span>↗</span></button>
              <button className="product-text-link" type="button">了解声音设计 <span>→</span></button>
            </div>
            <div className="hero-note"><span className="note-dot" /> 演示商品 · 商品内容为本地样例</div>
          </div>
          <div className={`product-art preview-target ${highlightedElement === 'visual' ? 'is-highlighted' : ''}`} data-preview-element="visual" data-highlighted={highlightedElement === 'visual' ? 'true' : 'false'} onClick={(event) => { event.stopPropagation(); onSelect('visual') }} onKeyDown={(event) => activate(event, 'visual')} role="button" tabIndex={0} aria-label="产品视觉">
            <div className="art-index"><span>FORM / 01</span><span>STUDIO SERIES</span></div>
            <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
            <svg className="earbud-render" viewBox="0 0 420 340" role="img" aria-label="无线耳机与充电盒的产品插画">
              <ellipse className="object-shadow" cx="219" cy="278" rx="119" ry="19" />
              <g className="earbud-case">
                <path className="case-body" d="M112 198c0-20 16-36 36-36h136c20 0 36 16 36 36v51c0 24-19 43-43 43H155c-24 0-43-19-43-43z" />
                <path className="case-top" d="M113 204c45 14 152 14 206 0v-7c0-19-16-35-35-35H148c-19 0-35 16-35 35z" />
                <path className="case-seam" d="M115 207c53 14 149 14 202 0" />
                <circle className="case-light" cx="219" cy="252" r="4.5" />
              </g>
              <g className="earbud left-bud">
                <path d="M148 101c-18-17-17-42 2-56 17-13 43-9 54 10 8 14 4 30-7 42l-8 10v42c0 10-8 18-18 18s-18-8-18-18v-41z" />
                <ellipse cx="170" cy="76" rx="18" ry="14" transform="rotate(-27 170 76)" />
              </g>
              <g className="earbud right-bud">
                <path d="M249 95c14-20 39-24 57-10 18 15 18 39 2 56l-20 20v33c0 10-8 18-18 18s-18-8-18-18v-47l-7-8c-11-14-10-31 4-44z" />
                <ellipse cx="276" cy="79" rx="18" ry="14" transform="rotate(27 276 79)" />
              </g>
              <path className="object-highlight" d="M138 209c45 11 140 11 174 1" />
            </svg>
            <div className="art-caption"><span>无线聆听系列</span><span>设计样机 <i>01 / 03</i></span></div>
          </div>
        </section>
        <section className="product-details preview-target" data-preview-element="details" data-highlighted={highlightedElement === 'details' ? 'true' : 'false'} onClick={() => onSelect('details')} onKeyDown={(event) => activate(event, 'details')} role="button" tabIndex={0} aria-label="商品细节">
          <div className="detail-cell"><span className="detail-number">A / 01</span><strong>轻巧贴合</strong><small>为长时间佩戴而设计</small></div>
          <div className="detail-cell"><span className="detail-number">A / 02</span><strong>主动聆听</strong><small>让声音更贴近你</small></div>
          <div className="detail-cell"><span className="detail-number">A / 03</span><strong>随身收纳</strong><small>充电盒与你一同出发</small></div>
          <div className="detail-caption"><span>FORM FOLLOWS FEELING</span><span>DEMO PAGE&nbsp; / &nbsp;01</span></div>
        </section>
        <footer className="product-footer"><span>FORMA AUDIO <i>© DEMO</i></span><span>为日常，设计刚刚好的声音。</span></footer>
      </article>
      {frame === 'iphone' && <div className="device-notch" aria-hidden="true"><span /></div>}
      {frame === 'pixel' && <div className="device-camera" aria-hidden="true"><i /></div>}
    </div>
  )
}

export default ProductPreview
