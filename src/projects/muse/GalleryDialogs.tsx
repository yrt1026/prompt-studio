import { useRef, useState, type Touch } from 'react'
import { ArrowUpRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { works, type Art } from './collection'

export function Credits() {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>来源与致谢</button>
      <dialog className="mh-dialog" ref={ref} aria-labelledby="mh-credits">
        <header>
          <h2 id="mh-credits">来源与致谢</h2>
          <button aria-label="关闭" onClick={() => ref.current?.close()}><X size={20} /></button>
        </header>
        <p>感谢大都会艺术博物馆开放馆藏。点选作品，前往馆方网站查看原始记录和图像授权。</p>
        {works.map(work => (
          <a key={work.id} className="mh-record" href={work.source} target="_blank" rel="noreferrer">
            <span>{work.title}<small>{work.artist} · {work.year}</small></span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        ))}
      </dialog>
    </>
  )
}

export function Restart({ onRestart }: { onRestart: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>再策一展</button>
      <dialog className="mh-dialog mh-confirm" ref={ref} aria-labelledby="mh-restart">
        <h2 id="mh-restart">再策一展？</h2>
        <p>本机上的展名和三幅选画将被清空，无法恢复。</p>
        <div>
          <button onClick={() => ref.current?.close()}>取消</button>
          <button className="mh-primary" onClick={onRestart}>清空并开始</button>
        </div>
      </dialog>
    </>
  )
}

export function Magnifier({ piece, onStep }: { piece: Art; onStep: (delta: number) => void }) {
  const start = useRef<Touch | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const [enlarged, setEnlarged] = useState(false)
  return (
    <>
      <button className="mh-picture" aria-haspopup="dialog" aria-label={`放大《${piece.title}》`}
        onTouchStart={event => { start.current = event.touches.length === 1 ? event.touches[0] : null }}
        onTouchEnd={event => {
          if (!start.current) return
          const dx = event.changedTouches[0].clientX - start.current.clientX
          const dy = event.changedTouches[0].clientY - start.current.clientY
          start.current = null
          if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) onStep(dx > 0 ? -1 : 1)
        }}
        onClick={() => ref.current?.showModal()}>
        <img src={piece.src} alt={piece.title} />
        <ZoomIn size={19} aria-hidden="true" />
      </button>
      <dialog className="mh-zoom" ref={ref} aria-label={piece.title} onClose={() => setEnlarged(false)}>
        <header>
          <span>{piece.title}</span>
          <button onClick={() => setEnlarged(!enlarged)}>
            {enlarged ? <><ZoomOut size={18} aria-hidden="true" />全画</> : <><ZoomIn size={18} aria-hidden="true" />细节</>}
          </button>
          <button aria-label="关闭" onClick={() => ref.current?.close()}><X size={23} /></button>
        </header>
        <div tabIndex={0} className="mh-zoom-pan" data-enlarged={enlarged}>
          <img src={piece.src} alt={piece.title} />
        </div>
      </dialog>
    </>
  )
}
