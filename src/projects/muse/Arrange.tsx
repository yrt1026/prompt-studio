import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, PencilLine, Plus, X } from 'lucide-react'
import { browseLink, type MuseMode } from '../routes'
import type { Art } from './collection'
import { Credits } from './GalleryDialogs'

type Props = {
  mode: MuseMode
  pieces: Art[]
  title: string
  stored: boolean
  onTitle: (name: string) => void
  onRemove: (id: string) => void
  onReorder: (ids: string[]) => void
  onOpen: () => void
}

export default function Arrange({ mode, pieces, title, stored, onTitle, onRemove, onReorder, onOpen }: Props) {
  const remaining = 3 - pieces.length
  const order = useRef<HTMLOListElement>(null)
  const pending = useRef<{ index: number; step?: number } | null>(null)

  // Moving a keyed node can drop focus; at either end offer the reverse move instead.
  useLayoutEffect(() => {
    if (!pending.current) return
    const { index, step } = pending.current
    pending.current = null
    const item = order.current?.children[index]
    const target = step ? item?.querySelector<HTMLButtonElement>(`button[data-step="${step}"]:enabled`)
      ?? item?.querySelector<HTMLButtonElement>('button:enabled') : item?.querySelector('a')
    target?.focus()
  }, [pieces])

  function move(index: number, to: number) {
    pending.current = { index: to, step: to - index }
    const ids = pieces.map(piece => piece.id)
    ids.splice(to, 0, ...ids.splice(index, 1))
    onReorder(ids)
  }

  return (
    <main className="mh-arrange">
      <div className="mh-rail">
        <a href={browseLink(mode)}><ArrowLeft size={17} aria-hidden="true" />返回选画</a>
        <Credits />
      </div>
      <div className="mh-heading">
        <h1>布展</h1>
        <label className="mh-name">
          展名
          <input placeholder="给展览起个名字" autoComplete="off" maxLength={24} value={title}
            onChange={event => onTitle(event.currentTarget.value)} />
          <PencilLine size={18} aria-hidden="true" />
        </label>
      </div>
      <ol ref={order} aria-label="展序" className="mh-order">
        {[0, 1, 2].map(index => {
          const piece = pieces[index]
          return (
            <li key={piece?.id ?? index}>
              <span className="mh-folio">0{index + 1}</span>
              {piece ? (
                <>
                  <a className="mh-hang" href={browseLink(mode, piece.id)} aria-label={`细看《${piece.title}》`}>
                    <img src={piece.src} alt={piece.title} />
                  </a>
                  <div className="mh-credit">
                    <h2>{piece.title}</h2>
                    <span>{piece.artist} · {piece.year}</span>
                  </div>
                  <div className="mh-move">
                    <button aria-label={`前移《${piece.title}》`} title="前移" data-step="-1" disabled={!index}
                      onClick={() => move(index, index - 1)}><ArrowLeft size={20} aria-hidden="true" /></button>
                    <button aria-label={`后移《${piece.title}》`} title="后移" data-step="1" disabled={index === pieces.length - 1}
                      onClick={() => move(index, index + 1)}><ArrowRight size={20} aria-hidden="true" /></button>
                    <button aria-label={`移除《${piece.title}》`} onClick={() => {
                      pending.current = { index }
                      onRemove(piece.id)
                    }}>
                      <X size={15} aria-hidden="true" />移除
                    </button>
                  </div>
                </>
              ) : (
                <a className="mh-vacant" href={browseLink(mode)}>
                  <Plus size={26} strokeWidth={1.25} aria-hidden="true" />选第{['一', '二', '三'][index]}幅
                </a>
              )}
            </li>
          )
        })}
      </ol>
      <footer className="mh-opening">
        <span>{stored ? '仅保存在本机，不会公开' : '浏览器无法保存，刷新后将丢失本次布展'}</span>
        {remaining > 0 && <a href={browseLink(mode)}>再选 {remaining} 幅</a>}
        <button className="mh-primary" disabled={remaining > 0} onClick={onOpen}>
          开幕 <ArrowRight size={20} aria-hidden="true" />
        </button>
      </footer>
    </main>
  )
}
