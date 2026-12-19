import { useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, Plane, RotateCcw } from 'lucide-react'
import { letters } from './letters'
import './scene.css'

type Props = {
  night: boolean
  ordered: boolean
  slow: boolean
  letter: number | null
  onLetter: (index: number | null) => void
}

type Letter = typeof letters[number]

const scattered = letters.map((item, index) => ({ item, index }))
const byDate = [...scattered].sort((a, b) => a.item.date.localeCompare(b.item.date))

function Stamp({ item }: { item: Letter }) {
  return (
    <span className="p05-scene-stamp" aria-hidden="true">
      <img src={`/muse/${item.stamp}.webp`} alt="" draggable={false} />
      <span>{item.country}<b>{item.value}</b></span>
    </span>
  )
}

function Postmark({ item }: { item: Letter }) {
  const arc = useId()
  return (
    <svg viewBox="0 0 164 78" className="p05-scene-cancel" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="39" cy="39" r="36" strokeWidth="2.2" />
        <circle cx="39" cy="39" r="32.5" />
        <path d="M6 30H72 M6 48H72 M26 51a18 18 0 0 0 26 0" strokeWidth="1.35" />
        <path id={arc} d="M13 39a26 26 0 0 1 52 0" stroke="none" />
        {[22, 30, 38, 46, 54].map(y => (
          <path key={y} d={`M79 ${y}q10 -6 21 0t21 0 21 0 21 0`} strokeWidth="1.6" />
        ))}
      </g>
      <g textAnchor="middle" fill="currentColor" fontWeight="bold">
        <text fontSize="9.5" letterSpacing="1.2">
          <textPath href={`#${arc}`} startOffset="50%">{item.station}</textPath>
        </text>
        <text x="39" y="43" fontSize="12">{item.date.slice(2).replaceAll('-', '.')}</text>
        <text x="39" y="67" fontSize="8" letterSpacing="2">✦ ✦ ✦</text>
      </g>
    </svg>
  )
}

function Envelope({ item }: { item: Letter }) {
  return (
    <span className="p05-scene-face" aria-hidden="true">
      {item.stamp === 'wave' && <span className="p05-scene-air"><Plane />PAR AVION</span>}
      {item.stamp === 'bouquet' && <span className="p05-scene-zip"><i /><i /><i /><i /><i /><i /></span>}
      {item.stamp === 'venice' && <span className="p05-scene-clip" />}
      <Stamp item={item} />
      <Postmark item={item} />
      <span className="p05-scene-address">
        <span className="p05-scene-location">
          {Array.from(item.place, char => <span key={char}>{char}</span>)}
        </span>
        <span className="p05-scene-sender">{item.from} 寄</span>
      </span>
    </span>
  )
}

function Entry({ item }: { item: Letter }) {
  return (
    <>
      <time dateTime={item.date}>{item.date.slice(5).replace('-', '月')}日</time>
      <span className="p05-scene-location">{item.place}</span>
      <span>{item.from}</span>
      <Stamp item={item} />
      <ArrowRight size={17} />
    </>
  )
}

type DeskProps = Pick<Props, 'ordered' | 'onLetter'> & { saved: boolean[] }

function Desk({ ordered, onLetter, saved }: DeskProps) {
  return (
    <div className={ordered ? 'p05-scene-ledger' : 'p05-scene-pile'}>
      {ordered && (
        <>
          <div className="p05-scene-ledger-title"><h2>收信簿</h2><span>1998 年</span></div>
          <div className="p05-scene-columns" aria-hidden="true">
            <span>邮戳日期</span><span>寄出地</span><span>寄信人</span><span>邮票</span>
          </div>
        </>
      )}
      {(ordered ? byDate : scattered).map(({ item, index }) => (
        <button
          type="button" key={item.place} data-postage={item.stamp} data-letter={index}
          className={ordered ? 'p05-scene-entry' : 'p05-scene-envelope'}
          aria-label={`拆开${item.from}从${item.place}寄来的信${ordered ? `，${item.date}` : ''}${saved[index] ? '，已收藏' : ''}`}
          onClick={() => onLetter(index)}
        >
          {ordered ? <Entry item={item} /> : <Envelope item={item} />}
          {saved[index] && <span className="p05-scene-ribbon" />}
        </button>
      ))}
    </div>
  )
}

type ReadingProps = Pick<Props, 'letter' | 'slow' | 'onLetter'> & {
  saved: boolean
  onSave: (index: number) => void
}

// Keep this mounted on the desk: looking up another date shouldn't lose one's place.
function Reading({ letter, slow, onLetter, saved, onSave }: ReadingProps) {
  const [progress, setProgress] = useState<Record<number, number>>({})
  if (letter === null || !letters[letter]) return null
  const item = letters[letter]
  const total = item.paragraphs.length
  const count = slow ? progress[letter] ?? 1 : total
  const finished = count === total

  return (
    <article className="p05-scene-reading" data-postage={item.stamp}>
      <div className="p05-scene-enclosure" aria-hidden="true"><Envelope item={item} /></div>
      <div className="p05-scene-page">
        <div className="p05-scene-actions">
          <button type="button" data-letter={letter} onClick={() => onLetter(null)}><ArrowLeft size={16} />回到桌面</button>
          <button type="button" aria-label="收藏" aria-pressed={saved} onClick={() => onSave(letter)}>
            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
            {saved ? '已收藏' : '收藏'}
          </button>
        </div>
        <div className="p05-scene-dateline">
          <h2>{item.place}</h2>
          <time dateTime={item.date}>{item.date.replaceAll('-', ' . ')}</time>
        </div>
        <div className="p05-scene-message" aria-live="polite">
          <p>{item.greeting}</p>
          {item.paragraphs.slice(0, count).map(text => <p key={text}>{text}</p>)}
          {finished && <p className="p05-scene-signature">{item.from}</p>}
        </div>
        {slow && (
          <div className="p05-scene-turn">
            <span>{count} / {total}</span>
            <button type="button" onClick={() => setProgress({ ...progress, [letter]: finished ? 1 : count + 1 })}>
              {finished ? <>重读<RotateCcw size={16} /></> : <>继续读<ArrowRight size={17} /></>}
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

export default function Scene({ letter, ordered, slow, night, onLetter }: Props) {
  const [saved, setSaved] = useState(() => letters.map(() => false))
  const scene = useRef<HTMLDivElement>(null)
  const focusLetter = useRef<number | null>(null)

  // Only transfer focus for an action on the desk, never for an external mode change.
  function navigate(index: number | null) {
    focusLetter.current = index ?? letter
    onLetter(index)
  }

  useLayoutEffect(() => {
    if (focusLetter.current === null) return
    scene.current?.querySelector<HTMLButtonElement>(`[data-letter="${focusLetter.current}"]`)?.focus()
    focusLetter.current = null
  }, [letter])

  return (
    <div className="p05-scene" ref={scene} data-light={night ? 'lamp' : 'sun'}>
      <span className="p05-scene-pen" aria-hidden="true"><i /></span>
      <Reading
        key={slow ? 'slow' : 'whole'} letter={letter} slow={slow} onLetter={navigate}
        saved={letter !== null && saved[letter]}
        onSave={id => setSaved(prev => prev.map((value, index) => index === id ? !value : value))}
      />
      {(letter === null || !letters[letter]) && (
        <div className={ordered ? 'p05-scene-archive' : 'p05-scene-desk'}>
          <Desk ordered={ordered} onLetter={navigate} saved={saved} />
        </div>
      )}
    </div>
  )
}
