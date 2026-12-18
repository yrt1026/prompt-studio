import { useId, useState } from 'react'
import type { PresetId } from '../prompt-engine'

const finishes: Record<PresetId, string> = {
  neutral: '雾松绿',
  editorial: '陶土红',
  technical: '石墨黑',
}

function Earbuds({ color }: { color: string }) {
  // The workbench can display two independent sets of paint servers side by side.
  const prefix = useId()
  const id = (name: string) => `${prefix}-${name}`
  const paint = (name: string) => `url(#${id(name)})`

  return (
    <svg className="earbud-render" viewBox="0 0 640 550" role="img" aria-label={`${color}无线耳机与充电盒`}>
      <defs>
        <radialGradient id={id('shell')} cx="29%" cy="21%" r="83%">
          <stop stopColor="var(--glint)" />
          <stop offset=".23" stopColor="var(--pearl)" />
          <stop offset=".61" stopColor="var(--enamel)" />
          <stop offset=".91" stopColor="var(--shade)" />
          <stop offset="1" stopColor="var(--enamel)" />
        </radialGradient>
        <radialGradient id={id('lid')} cx="32%" cy="24%" r="83%" gradientTransform="translate(0 -.08) skewX(-14)">
          <stop stopColor="var(--glint)" />
          <stop offset=".46" stopColor="var(--pearl)" />
          <stop offset=".79" stopColor="var(--enamel)" />
          <stop offset="1" stopColor="var(--shade)" />
        </radialGradient>
        <radialGradient id={id('base')} cx="29%" cy="32%" r="76%">
          <stop stopColor="var(--pearl)" />
          <stop offset=".46" stopColor="var(--enamel)" />
          <stop offset=".84" stopColor="var(--shade)" />
          <stop offset=".95" stopColor="var(--ink)" />
          <stop offset="1" stopColor="var(--shade)" />
        </radialGradient>
        <linearGradient id={id('rim')} x2=".95" y2=".35">
          <stop stopColor="var(--glint)" />
          <stop offset=".2" stopColor="var(--glint)" stopOpacity=".1" />
          <stop offset=".85" stopColor="var(--glint)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--glint)" stopOpacity=".55" />
        </linearGradient>
        <linearGradient id={id('stem')}>
          <stop stopColor="var(--enamel)" />
          <stop offset=".15" stopColor="var(--glint)" />
          <stop offset=".32" stopColor="var(--pearl)" />
          <stop offset=".68" stopColor="var(--enamel)" />
          <stop offset=".92" stopColor="var(--shade)" />
          <stop offset="1" stopColor="var(--enamel)" />
        </linearGradient>
        <linearGradient id={id('metal')} x1="0" y1="0" x2="1" y2=".07">
          <stop stopColor="#7c8079" />
          <stop offset=".25" stopColor="#fffff7" />
          <stop offset=".5" stopColor="#adafa7" />
          <stop offset=".88" stopColor="#4a544f" />
          <stop offset="1" stopColor="#d9ddd1" />
        </linearGradient>
        <radialGradient id={id('contact')} cx="30%" cy="23%" r="84%">
          <stop stopColor="#fff7de" />
          <stop offset=".57" stopColor="#e8bb73" />
          <stop offset="1" stopColor="#a27342" />
        </radialGradient>
        <linearGradient id={id('tip')} x1=".25" x2=".75" y2="1">
          <stop stopColor="var(--pearl)" />
          <stop offset=".35" stopColor="var(--enamel)" />
          <stop offset=".82" stopColor="var(--ink)" />
          <stop offset="1" stopColor="var(--shade)" />
        </linearGradient>
        <radialGradient id={id('shadow')}>
          <stop stopColor="var(--floor-shadow)" />
          <stop offset=".47" stopColor="var(--floor-shadow)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--floor-shadow)" stopOpacity="0" />
        </radialGradient>
        <pattern id={id('grille')} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <rect width="3" height="3" fill="#414741" />
          <circle cx="1.5" cy="1.5" r="1.2" fill="#080d0c" />
        </pattern>
        <filter id={id('grain')}>
          <feTurbulence type="fractalNoise" baseFrequency=".81" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>

      <g className="sound-rings" fill="none" stroke="currentColor" transform="rotate(-25 326 247)">
        {[197, 220, 244, 269, 295, 322, 350, 379, 409].map((radius) => (
          <ellipse key={radius} cx="326" cy="247" rx={radius * 1.18} ry={radius} />
        ))}
      </g>
      <g className="object-shadow" fill={paint('shadow')}>
        <ellipse cx="352" cy="461" rx="226" ry="40" />
        <ellipse cx="314" cy="459" rx="127" ry="13" opacity=".72" />
      </g>

      <g transform="translate(312 335) rotate(-10)">
        <path fill={paint('base')} d="M-177-35C-177-95-107-109-10-109 110-109 174-96 177-31 182 67 139 102 8 105-112 108-180 90-177-35Z" />
        <path fill={paint('rim')} opacity=".6" d="M-177-35C-177-95-107-109-10-109 110-109 174-96 177-31 182 67 139 102 8 105-112 108-180 90-177-35Z" />
        <path fill={paint('lid')} d="M-177-33C-176-97-105-111-10-111 110-111 174-97 177-33 145-9 75-3-4-3S-152-12-177-33Z" />
        <g fill="none">
          <path d="M-175-43C-166-98-85-110-8-109 114-108 151-91 165-68" stroke="var(--glint)" strokeOpacity=".65" strokeWidth="2" />
          <path d="M-176-30C-149-9-80 0-4 0S145-6 176-30" stroke="var(--glint)" strokeOpacity=".65" strokeWidth="2" />
          <path d="M-176-33C-149-12-80-3-4-3S145-9 176-33" stroke="var(--ink)" strokeWidth="3.6" />
          <path d="M-175-36C-148-15-80-6-4-6S144-12 176-36" stroke="var(--glint)" strokeOpacity=".5" />
        </g>
        <path fill="var(--ink)" d="M-59-4Q-56-12-46-12H5Q16-12 19-3Z" />
        <path fill="none" stroke="var(--glint)" strokeOpacity=".6" d="M-59-7Q-56-14-46-14H6Q16-14 20-6" />
        <g transform="translate(-21 41) rotate(1)">
          <text textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="15" letterSpacing="4" fontWeight="700" fill="var(--engraving)">FORMA</text>
          <circle cy="21" r="4.7" fill="var(--ink)" />
          <circle cy="21" r="3" fill="#d8ffb1" />
          <circle cy="21" r="1.8" fill="#f3ffed" />
        </g>
      </g>

      {/* Outer face: satin touch surface, recessed microphone, metal end cap. */}
      <g transform="translate(197 115) rotate(26) scale(1.07)">
        <path fill={paint('tip')} d="M27-36C73-48 86-34 86-8 86 16 76 31 38 24Z" />
        <ellipse cx="49" cy="-6" rx="10" ry="32" fill="var(--ink)" />
        <path fill={paint('shell')} d="M-58-6C-58-77 50-83 54-13 57 31 20 60-22 49-45 43-59 23-58-6Z" />
        <path fill="none" stroke="var(--shade)" strokeWidth="1.2" d="M13-56C40-34 44 24 10 48" />
        <path fill="none" stroke="var(--glint)" d="M11-56C38-34 42 24 8 48" opacity=".75" />
        <path fill={paint('stem')} d="M-58 6C-58-35-7-36-7 8L-10 116Q-10 130-32 130T-54 116Z" />
        <path fill="none" stroke="var(--pearl)" d="M-57 9C-58-34-8-35-8 8L-11 112" />
        <path d="M-53 13Q-53-3-36-3T-17 13L-19 104Q-35 109-51 103Z" fill="var(--enamel)" opacity=".38" />
        <rect x="-46" y="-11" width="21" height="7" rx="3.5" fill={paint('grille')} stroke="var(--pearl)" />
        <path d="M-44 38l8-19h13l-2 5h-8l-6 14zm7 0 5-11h6l-2 5h-2l-2 6Z" fill="var(--engraving)" />
        <circle cx="-35" cy="95" r="2.8" fill="var(--ink)" />
        <path d="M-54 112Q-29 120-10 112V118Q-27 128-54 118Z" fill={paint('metal')} />
        <path d="M-54 112Q-29 120-10 112" stroke="var(--shade)" fill="none" />
      </g>

      {/* Inward face: silicone skirt, acoustic mesh and charging contacts. */}
      <g transform="translate(427 111) rotate(-24) scale(1.065)">
        <path fill={paint('stem')} d="M9 10H56L54 119Q54 133 33 133T11 119Z" />
        <path fill={paint('metal')} d="M11 114Q30 121 54 114V120Q35 128 11 120Z" />
        <ellipse cx="33" cy="128" rx="16" ry="4.8" fill="var(--shade)" />
        <ellipse cx="33" cy="128" rx="6" ry="2" fill={paint('grille')} />
        <circle cx="25" cy="88" r="5.5" fill="var(--shade)" />
        <circle cx="25" cy="88" r="4.3" fill={paint('contact')} />
        <circle cx="25" cy="102" r="5.5" fill="var(--shade)" />
        <circle cx="25" cy="102" r="4.3" fill={paint('contact')} />
        <text x="25" y="72" textAnchor="middle" fill="var(--engraving)" fontSize="13" fontFamily="Arial, sans-serif" fontWeight="700">R</text>
        <path fill={paint('shell')} d="M-54-14C-49-50-15-64 18-55 57-45 66-12 54 24 43 57-7 62-39 36-52 26-57 6-54-14Z" />
        <path fill="none" stroke="var(--shade)" strokeWidth="1.4" d="M24-53C53-34 51 27 20 48" />
        <path fill="none" stroke="var(--glint)" opacity=".55" d="M22-53C51-34 49 27 18 48" />
        <rect x="-3" y="-34" width="24" height="7" rx="3.5" fill={paint('grille')} stroke="var(--pearl)" transform="rotate(16 9 -30)" />
        <ellipse cx="18" cy="15" rx="5.5" ry="8" fill="#1a211f" transform="rotate(15 18 15)" />
        <ellipse cx="17" cy="12" rx="2" ry="3" fill="#637673" />
        <g transform="translate(-43 3) rotate(-8) scale(.95)">
          <ellipse cx="0" cy="0" rx="29" ry="35" fill="var(--ink)" />
          <path fill={paint('tip')} d="M13-34C-10-42-48-36-48-2-48 26-21 39 12 33 30 26 30-22 13-34Z" />
          <ellipse cx="-24" cy="-1" rx="24" ry="31" fill={paint('tip')} stroke="var(--pearl)" />
          <ellipse cx="-26" cy="-2" rx="16" ry="21" fill="var(--shade)" stroke="var(--pearl)" strokeWidth="2" />
          <ellipse cx="-27" cy="-2" rx="12" ry="17" fill={paint('grille')} stroke="var(--ink)" strokeWidth="3" />
        </g>
      </g>
      <rect width="100%" height="100%" filter={paint('grain')} opacity=".055" />
    </svg>
  )
}

export interface ArtworkOptions {
  presetId: PresetId
  finish?: PresetId
  onFinishChange?: (finish: PresetId) => void
}

export default function ProductArtwork({
  presetId, finish: selected = presetId, onFinishChange, interactive,
}: ArtworkOptions & { interactive: boolean }) {
  const [localFinish, setLocalFinish] = useState(selected)
  const finish = onFinishChange || !interactive ? selected : localFinish
  const setFinish = onFinishChange ?? setLocalFinish
  return (
    <div className="product-finish" data-finish={finish}>
      <Earbuds color={finishes[finish]} />
      <div className="art-caption">
        <span aria-live="polite">{finishes[finish]}</span>
        {interactive && (
          <div className="finish-picker" role="group" aria-label="选择配色">
            {(Object.keys(finishes) as PresetId[]).map((option) => (
              <button
                type="button"
                key={option}
                aria-label={finishes[option]}
                title={finishes[option]}
                aria-pressed={option === finish}
                data-finish={option}
                onClick={() => setFinish(option)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
