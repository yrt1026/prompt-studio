import { useCallback, useEffect, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, PencilLine } from 'lucide-react'
import { browseLink, showLink, type MuseMode } from '../routes'
import type { Art } from './collection'
import { Credits, Magnifier, Restart } from './GalleryDialogs'

type Props = { mode: MuseMode; pieces: Art[]; title: string; index: number; onRestart: () => void }

export default function Exhibition({ mode, pieces, title, index, onRestart }: Props) {
  const piece = pieces[index]
  const turn = useCallback((delta: number) => {
    const next = index + delta
    if (next >= 0 && next < pieces.length) location.hash = showLink(mode, next)
  }, [mode, index, pieces.length])

  useEffect(() => {
    function step(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      turn(event.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', step)
    return () => window.removeEventListener('keydown', step)
  }, [turn])

  return (
    <main className="mh-show" data-room={index}>
      <header className="mh-exhibit">
        <h1>{title.trim() || '我的三幅画'}</h1>
        <div>
          <Credits />
          <a href={`${browseLink(mode)}/arrange`}><PencilLine size={16} aria-hidden="true" />修改布展</a>
          <Restart onRestart={onRestart} />
        </div>
      </header>
      <figure key={piece.id} className="mh-room" style={{ '--mh-ratio': piece.width / piece.height } as CSSProperties}>
        <Magnifier piece={piece} onStep={turn} />
        <figcaption aria-live="polite">
          <span className="mh-folio">0{index + 1} <i /> 03</span>
          <h2>{piece.title}</h2>
          <p className="mh-original">{piece.original}</p>
          <p className="mh-author">{piece.artist} · {piece.year}</p>
          <p className="mh-note">{piece.note}</p>
          <a className="mh-source" href={piece.source} target="_blank" rel="noreferrer">
            馆藏原页 <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </figcaption>
      </figure>
      <nav className="mh-tour" aria-label="参观展览">
        <button disabled={!index} onClick={() => turn(-1)}>
          <ArrowLeft size={19} aria-hidden="true" />上一幅
        </button>
        <div>
          {pieces.map((art, i) => (
            <a key={art.id} href={showLink(mode, i)} aria-current={i === index ? 'page' : undefined}
              aria-label={`第 ${i + 1} 幅：${art.title}`}><img src={art.src} alt="" /></a>
          ))}
        </div>
        <button disabled={index === pieces.length - 1} onClick={() => turn(1)}>
          下一幅<ArrowRight size={19} aria-hidden="true" />
        </button>
      </nav>
    </main>
  )
}
