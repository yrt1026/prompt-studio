import type { MouseEvent } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { vela } from '../projects/routes'
import { choices, defaultDesign, explain, parts, type Part } from '../projects/vela/model'
import Showroom from '../projects/vela/Showroom'
import './VelaReferenceShelf.css'

const related: Record<Part, readonly string[]> = {
  nav: ['上面一排', '顶部栏', '毛玻璃', '透明导航'],
  hero: ['像海报', '大图', '主视觉', '首屏构图'],
  type: ['车型标题', '英文字', '衬线', '斜体字'],
  tone: ['色调', '暖色', '冷色', '黑白', '褪色'],
  story: ['杂志', '图文', '照片和说明', '大图说明'],
  facts: ['参数排布', '规格', '并排数字', '列表'],
}

const aliases: Record<Part, string> = {
  nav: '上面那排 上面那一排 顶上那排 顶上那一排 顶部那排 最上面一行 菜单栏 透明导航栏',
  hero: '第一屏 开头大图 封面图 海报感 满屏大图',
  type: '大字 字体 字样 车名 英文标题',
  tone: '滤镜 冷暖 调色 照片颜色',
  story: '图配字 图文排版 图片和文字 图片说明',
  facts: '一排数字 参数表 数据排列 车身尺寸',
}

const categories: Record<Part, string> = {
  nav: '页面结构', hero: '页面结构', type: '文字与影像', tone: '氛围与色调', story: '文字与影像', facts: '页面结构',
}

export const velaCategories = [...new Set(Object.values(categories))]

export interface VelaTerm {
  part: Part
  number: string
  name: string
  term: string
  feel: string
  usage: string
  phrase: string
  category: string
  related: readonly string[]
  searchText: string
}

export const velaTerms: readonly VelaTerm[] = parts.map(part => {
  const item = explain(part, defaultDesign)
  const treatments = choices[part].flatMap(({ label, detail, value }) => [
    label, detail, explain(part, { ...defaultDesign, [part]: value }).phrase,
  ])
  const searchText = [vela.name, vela.category, '汽车 电动车', part, item.number, item.name, item.term,
    item.feel, item.usage, categories[part], aliases[part], ...related[part], ...treatments].join(' ').toLowerCase()
  return { part, ...item, category: categories[part], related: related[part], searchText }
})

export function matchVelaTerms(project: string, category: string, query: string) {
  if (project && project !== 'vela') return []
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return velaTerms.filter(term => {
    if (category && category !== term.category) return false
    return words.every(word => term.searchText.includes(word))
  })
}

function Example({ part }: { part: Part }) {
  switch (part) {
    case 'nav':
      return <>
        <img src="/vela/side.webp" alt="" loading="lazy" />
        <div className="rl-vela-menu"><strong>VELA</strong><span>设计叙事</span><span>概念参数</span></div>
      </>
    case 'hero':
      return <>
        <img src="/vela/front.webp" alt="" loading="lazy" />
        <div className="rl-vela-poster"><strong>{vela.name}</strong><span>远行，不必声张。</span></div>
      </>
    case 'type':
      return choices.type.map(choice => (
        <div className="rl-vela-lettering" key={choice.value} data-type={choice.value}>
          <strong>{vela.name}</strong><span>{choice.label}</span>
        </div>
      ))
    case 'tone':
      return choices.tone.filter(choice => choice.value === 'dusk' || choice.value === 'cool').map(choice => (
        <div className="rl-vela-grade" key={choice.value} data-tone={choice.value}>
          <img src="/vela/rear.webp" alt="" loading="lazy" /><span>{choice.label}</span>
        </div>
      ))
    case 'story':
    case 'facts':
      return <Showroom section={part} config={defaultDesign} compact />
  }
}

export function isSameTab(event: MouseEvent<HTMLElement>, link: HTMLElement = event.currentTarget) {
  const target = link.getAttribute('target')
  return (!target || target.toLowerCase() === '_self') && !event.defaultPrevented && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

export default function VelaReferenceShelf({ terms, remember }: { terms: readonly VelaTerm[]; remember: (part: Part) => void }) {
  if (!terms.length) return null
  return (
    <section className="rl-vela-shelf" aria-labelledby="rl-vela-title">
      <div className="rl-vela-heading">
        <div>
          <span>{vela.number} / {vela.name} · {vela.category}</span>
          <h2 id="rl-vela-title">先说出你看见的</h2>
        </div>
        <p>试试搜“上面那排”或“像海报”。点进卡片，看看它在页面的什么位置、叫什么。</p>
      </div>
      <div className="rl-vela-grid">
        {terms.map(term => (
          <article className="rl-vela-term" data-vela-term={term.part} key={term.part}>
            <div className="rl-vela-crop" data-part={term.part} inert aria-hidden="true">
              <Example part={term.part} />
            </div>
            <div className="rl-vela-term-copy">
              <span className="rl-vela-category">{term.number} / {term.category} · {term.term}</span>
              <h3>{term.name}</h3>
              <p>{term.feel}</p>
              <p className="rl-vela-words"><span>相关说法</span>{term.related.map(word => <i key={word}>{word}</i>)}</p>
              <a href={`${vela.links.map}/${term.part}`} aria-label={`${term.name}：带我去图上看看`}
                onClick={event => {
                  if (isSameTab(event)) remember(term.part)
                }}>
                带我去图上看看 <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
