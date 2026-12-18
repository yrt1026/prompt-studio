import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import '@fontsource-variable/newsreader/wght-italic.css'
import type { KeyboardEvent, ReactNode } from 'react'
import { defaultPresentation, type BrowseAction, type Design, type Part, type Presentation, type Scene } from './model'
import './showroom.css'

type ShowroomProps = {
  config: Design
  presentation?: Presentation
  onBrowse?: (action: BrowseAction) => void
  section?: Scene
  selected?: Part
  onSelect?: (part: Part) => void
  compact?: boolean
}

type Angle = Presentation['angle']
type SelectableProps = {
  part: Part
  number: string
  name: string
  detail: string
  onSelect?: (part: Part) => void
  selected?: Part
  compact?: boolean
  frameClassName?: string
  targetClassName?: string
  children: ReactNode
}

const partNames: Record<Part, string> = {
  nav: '顶部导航栏',
  hero: '首屏构图',
  type: '车型标题',
  tone: '影像色调',
  story: '图文编排',
  facts: '参数排布',
}

const viewOptions = [
  { angle: 'front', label: '车头', src: '/vela/front.webp', alt: 'VELA GT 银色车身，车头斜前方视角' },
  { angle: 'side', label: '侧面', src: '/vela/side.webp', alt: 'VELA GT 银色车身，侧面视角' },
  { angle: 'rear', label: '车尾', src: '/vela/rear.webp', alt: 'VELA GT 银色车身，车尾 3/4 视角' },
] as const

function Selectable({
  part, number, name, detail, onSelect, selected, compact, frameClassName = '', targetClassName = '', children,
}: SelectableProps) {
  const canSelect = Boolean(onSelect) && !compact
  const active = canSelect && selected === part
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!canSelect || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    onSelect?.(part)
  }

  return (
    <div className={`vg-part ${frameClassName}${active ? ' vg-part--selected' : ''}`}>
      {canSelect && (
        <button
          type="button"
          className="vg-pin"
          aria-pressed={active}
          aria-label={`标注 ${number}：${name}`}
          onClick={() => onSelect?.(part)}
        >
          {number}
        </button>
      )}
      <div
        className={`vg-part__target ${targetClassName}`}
        data-vela-part={canSelect ? part : undefined}
        role={canSelect ? 'button' : undefined}
        tabIndex={canSelect ? 0 : undefined}
        aria-pressed={canSelect ? active : undefined}
        aria-label={canSelect ? `${name}。${detail}` : undefined}
        onClick={canSelect ? () => onSelect?.(part) : undefined}
        onKeyDown={canSelect ? handleKeyDown : undefined}
      >
        {children}
      </div>
    </div>
  )
}

// Let Page Down and the arrow keys scroll the preview without first requiring a click.
function focusPreview(site: HTMLDivElement | null) {
  const initialFocus = { preventScroll: true, focusVisible: false }
  if (document.activeElement === document.body) site?.focus(initialFocus)
}

function scrollToScene(trigger: HTMLElement, scene: Scene) {
  const site = trigger.closest<HTMLElement>('.vg-site')
  const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  if (scene === 'opening') {
    // The chapter menu precedes the opening section in the tab order.
    site?.focus({ preventScroll: true })
    site?.scrollTo?.({ top: 0, behavior })
    return
  }
  const target = site?.querySelector<HTMLElement>(`.vg-${scene}`)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView?.({ behavior, block: 'start' })
}

function Masthead({
  full, compact, onSelect, selected, nav,
}: { full: boolean; compact?: boolean; onSelect?: (part: Part) => void; selected?: Part; nav: Design['nav'] }) {
  const live = full && !onSelect && !compact
  return (
    <header className={`vg-header vg-header--${nav}`}>
      <Selectable part="nav" number="01" name={partNames.nav} detail="页面章节与内容的导航方式"
        onSelect={onSelect} selected={selected} compact={compact} frameClassName="vg-chapter-nav__part">
        <span className="vg-brand">
          <svg aria-hidden="true" viewBox="0 0 44 22" fill="currentColor">
            <path d="M0 0 19 9 22 19 12 8ZM44 0 25 9 22 19 32 8Z" />
          </svg>VELA
        </span>
        {live ? <nav className="vg-chapter-nav" aria-label="产品章节">
          <button type="button" onClick={e => scrollToScene(e.currentTarget, 'story')}>设计叙事</button>
          <button type="button" onClick={e => scrollToScene(e.currentTarget, 'facts')}>概念参数</button>
        </nav> : <div className="vg-chapter-nav"><span>设计叙事</span><span>概念参数</span></div>}
      </Selectable>
    </header>
  )
}

export function AngleButtons({ angle, setAngle }: { angle: Angle; setAngle: (angle: Angle) => void }) {
  return viewOptions.map(option => (
    <button type="button" key={option.angle} aria-pressed={angle === option.angle}
      aria-label={`切换至${option.label}视角`} onClick={() => setAngle(option.angle)}>{option.label}</button>
  ))
}

function Opening({
  config, full, compact, angle, setAngle, onSelect, selected,
}: {
  config: Design; full: boolean; compact?: boolean; angle: Angle; setAngle: (angle: Angle) => void
  onSelect?: (part: Part) => void; selected?: Part
}) {
  const interactive = !compact && !onSelect
  const view = viewOptions.find(option => option.angle === angle) ?? viewOptions[0]
  const heading = full ? <h1>VELA <em>GT</em></h1> : <h2>VELA <em>GT</em></h2>
  return (
    <section className={`vg-opening${full ? '' : ' vg-opening--standalone'}`} aria-label="VELA GT 首屏">
      {!full && <Masthead full={false} nav={config.nav} compact={compact} onSelect={onSelect} selected={selected} />}
      <div className={`vg-hero vg-hero--${config.hero}`} data-layout={config.hero}>
        <Selectable part="hero" number="02" name={partNames.hero} detail="文字与车辆影像之间的首屏构图"
          onSelect={onSelect} selected={selected} compact={compact} frameClassName="vg-hero__caption">
          <p>远行，不必声张。</p>
          <span>双门纯电概念车</span>
        </Selectable>
        <Selectable part="type" number="03" name={partNames.type} detail="VELA GT 的车型标题字形"
          onSelect={onSelect} selected={selected} compact={compact} frameClassName="vg-hero__title">
          {heading}
        </Selectable>
        <Selectable
          part="tone" number="04" name={partNames.tone} detail="主视觉照片的整体色调"
          onSelect={onSelect} selected={selected} compact={compact} frameClassName="vg-hero__photo"
          targetClassName="vg-hero__photo-target"
        >
          <img key={view.src} src={view.src} alt={view.alt} fetchPriority={full ? 'high' : 'auto'} />
        </Selectable>
        <div className="vg-view-rail">
          <span aria-hidden="true">0{viewOptions.indexOf(view) + 1} <i /> 03</span>
          {interactive && <div className="vg-view-options" role="group" aria-label="切换车身视角">
            <AngleButtons angle={angle} setAngle={setAngle} />
          </div>}
        </div>
      </div>
    </section>
  )
}

const gallery = [
  { angle: 'detail', src: '/vela/detail.webp', alt: '银色车身的局部特写', title: '一线微光', text: '车身没有多余的饰条。转过一个角度，一线光就把金属的弧度勾了出来。' },
  { ...viewOptions[1], title: '低伏的弧线', text: '从侧面看，车顶的弧线从前风挡升起，掠过双门座舱，向后落在轮拱之间。' },
  { ...viewOptions[2], title: '收束的尾部', text: '绕到车后，视线沿着两侧的肩线向内收。宽阔的后轮拱让车尾显得更低。' },
] as const

function Story({
  config, compact, onSelect, selected, presentation, onBrowse,
}: ShowroomProps) {
  const [localSlide, setLocalSlide] = useState(defaultPresentation.slide)
  const browsing = !compact && !onSelect
  const slide = gallery.find(item => item.angle === (presentation?.slide ?? localSlide)) ?? gallery[0]
  const current = gallery.indexOf(slide)
  function step(delta: number) {
    const next = gallery[(current + delta + gallery.length) % gallery.length].angle
    if (onBrowse) onBrowse({ type: 'slide', slide: next })
    else setLocalSlide(next)
  }
  return (
    <section className={`vg-story vg-story--${config.story}`} tabIndex={browsing ? -1 : undefined} aria-label="设计叙事">
      <Selectable
        part="story" number="05" name={partNames.story} detail="一张细节照片与一段简短叙事的编排"
        onSelect={onSelect} selected={selected} compact={compact} frameClassName="vg-story__part"
      >
        <div className="vg-story__photo">
          <img key={slide.src} src={slide.src} alt={slide.alt} loading="lazy" />
          {browsing && <button type="button" className="vg-photo-next" onClick={() => step(1)} aria-label="点击照片继续浏览" />}
        </div>
        <div className="vg-story__copy">
          <p className="vg-eyebrow">形态与光 <span>Form &amp; Light</span></p>
          <div aria-live={browsing ? 'polite' : undefined}>
            <h2>{slide.title}</h2>
            <p className="vg-story__body">{slide.text}</p>
          </div>
          {browsing && <div className="vg-gallery">
            <button type="button" aria-label="上一张细节" onClick={() => step(-1)}><ArrowLeft aria-hidden="true" /></button>
            <span>0{current + 1} / 0{gallery.length}</span>
            <button type="button" aria-label="下一张细节" onClick={() => step(1)}><ArrowRight aria-hidden="true" /></button>
          </div>}
        </div>
      </Selectable>
    </section>
  )
}

const conceptSpecs = [
  { value: '4,960', unit: 'mm', label: '车身长度' },
  { value: '2,120', unit: 'mm', label: '车身宽度' },
  { value: '2 + 2', unit: '座', label: '座舱布局' },
  { value: '800', unit: 'V', label: '概念电气架构' },
]

function Facts({
  config, compact, onSelect, selected,
}: { config: Design; compact?: boolean; onSelect?: (part: Part) => void; selected?: Part }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <section className={`vg-facts vg-facts--${config.facts}`} tabIndex={!compact && !onSelect ? -1 : undefined} aria-label="概念参数">
      <div className="vg-facts__heading">
        <p className="vg-eyebrow">车型档案 <span>In Brief</span></p>
        <h2>概念参数</h2>
      </div>
      <Selectable
        part="facts" number="06" name={partNames.facts} detail="概念参数以并列重点或纵向标签呈现"
        onSelect={onSelect} selected={selected} compact={compact} frameClassName="vg-facts__part"
      >
        <div className="vg-spec-grid">
          {conceptSpecs.map(spec => (
            <div className="vg-spec" key={spec.label}>
              <p><strong>{spec.value}</strong><span>{spec.unit}</span></p>
              <small>{spec.label}</small>
            </div>
          ))}
        </div>
      </Selectable>
      <p className="vg-facts__disclaimer">设计概念车 · 参数为虚构示例</p>
      {!compact && !onSelect && (
        <details className="vg-tech-details" onToggle={event => setExpanded(event.currentTarget.open)}>
          <summary>{expanded ? '收起概念参数' : '展开概念参数'} <span aria-hidden="true">{expanded ? '−' : '＋'}</span></summary>
          <dl>
            <div><dt>轴距</dt><dd>2,980 mm</dd></div>
            <div><dt>车身高度</dt><dd>1,360 mm</dd></div>
            <div><dt>驱动形式</dt><dd>双电机四轮驱动</dd></div>
          </dl>
        </details>
      )}
    </section>
  )
}

function Footer() {
  return (
    <footer className="vg-footer">
      <button type="button" className="vg-footer__brand" onClick={e => scrollToScene(e.currentTarget, 'opening')}>VELA GT ↑</button>
      <div className="vg-footer__links" aria-label="继续探索">
        <a href="#projects">项目档案</a>
        <a href="#references">参考库</a>
        <a href="#vela/preview" onClick={e => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
          e.preventDefault()
          scrollToScene(e.currentTarget, 'opening')
        }}>完整预览</a>
        <a href="#vela/map">元素地图</a>
        <a href="#vela/studio">样式工作台</a>
        <a href="/vela/CREDITS.txt">影像来源与致谢</a>
      </div>
    </footer>
  )
}

export default function Showroom({ config, presentation, onBrowse, section, selected, onSelect, compact = false }: ShowroomProps) {
  const [localAngle, setLocalAngle] = useState(defaultPresentation.angle)
  const angle = presentation?.angle ?? localAngle
  const setAngle = (angle: Angle) => onBrowse ? onBrowse({ type: 'angle', angle }) : setLocalAngle(angle)
  const full = section === undefined && !compact
  const preview = full && !onSelect
  const scenes: Scene[] = full ? ['opening', 'story', 'facts'] : [section ?? 'opening']
  const sceneProps = { config, compact, onSelect, selected }
  const rootClass = `${full ? 'vg-site' : 'vg-section'} vg-page${compact ? ' vg-compact' : ''}`
  const Document = full ? 'main' : 'div'

  return (
    <div
      className={rootClass}
      ref={preview ? focusPreview : undefined}
      tabIndex={preview ? 0 : undefined}
      role={preview ? 'group' : undefined}
      aria-label={preview ? 'VELA GT 完整预览' : undefined}
      data-nav={config.nav}
      data-hero={config.hero}
      data-type={config.type}
      data-tone={config.tone}
      data-story={config.story}
      data-facts={config.facts}
      aria-hidden={compact ? true : undefined}
      inert={compact}
    >
      {full && <Masthead full nav={config.nav} compact={compact} onSelect={onSelect} selected={selected} />}
      <Document className="vg-document">
        {scenes.map(scene => {
          if (scene === 'opening') return <Opening key={scene} {...sceneProps} full={full} angle={angle} setAngle={setAngle} />
          if (scene === 'story') return <Story key={scene} {...sceneProps} presentation={presentation} onBrowse={onBrowse} />
          return <Facts key={scene} {...sceneProps} />
        })}
      </Document>
      {preview && <Footer />}
    </div>
  )
}
