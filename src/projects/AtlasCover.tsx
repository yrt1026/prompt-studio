import Dashboard from './atlas/Dashboard'
import { DEFAULT_ATLAS } from './atlas/model'

export default function AtlasCover() {
  return (
    <>
      <svg className="ps-contours" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
        {Array.from({ length: 27 }, (_, line) => (
          <path key={line} transform={`translate(${-line * 7} ${line * 11})`}
            d="M -100 145 C 132 163 119 -114 356 -39 S 634 -180 825 -145 S 1004 133 1176 109" />
        ))}
      </svg>
      <div className="ps-print">
        <Dashboard config={DEFAULT_ATLAS} readOnly />
      </div>
    </>
  )
}
