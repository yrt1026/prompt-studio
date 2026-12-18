import { useId, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { arc, area, curveLinear, curveMonotoneX, curveStep, line, pie } from 'd3-shape'
import { ArrowDownRight, ArrowUpRight, ChartSpline, ChevronLeft, ChevronRight, Minus, MousePointerClick, X } from 'lucide-react'
import { CHANNELS, type Channel, type DailyPoint, type Report } from './data'
import type { AtlasConfig, AtlasTarget } from './model'

export type Metric = Exclude<keyof DailyPoint, 'date'>
const metrics: Metric[] = ['revenue', 'orders', 'average', 'customers']
const names = { revenue: '销售额', orders: '订单量', average: '客单价', customers: '购买人数' }
const curves = { smooth: curveMonotoneX, linear: curveLinear, step: curveStep }
const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })
function valueOf(metric: Metric, n: number) {
  return (metric === 'revenue' || metric === 'average' ? '¥' : '') + number.format(n)
}

export type Inspector = (target: AtlasTarget, label: string) => {
  'data-atlas-target': AtlasTarget
  role: 'button'
  tabIndex: number
  'aria-label': string
} | undefined

interface ChartProps {
  mark: Inspector
  config: AtlasConfig
  report: Report
  metric: Metric
  interactive: boolean
}

function changeLabel(now: number, before: number) {
  if (now === before) return '持平'
  if (before === 0) return '新增'
  const change = Math.abs(now - before) / before * 100
  return change < .1 ? '<0.1%' : `${change.toFixed(1)}%`
}

function Spark({ points, width }: { points: number[]; width: number }) {
  const id = useId()
  const min = Math.min(...points)
  const span = Math.max(1, Math.max(...points) - min)
  const x = (_: number, i: number) => 100 * i / (points.length - 1)
  const y = (n: number) => 31 - 27 * (n - min) / span
  return <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor="currentColor" stopOpacity=".24" /><stop offset="1" stopColor="currentColor" stopOpacity="0" />
    </linearGradient></defs>
    <path d={area<number>().x(x).y1(y).y0(40).curve(curveMonotoneX)(points)!} fill={`url(#${id})`} />
    <path data-atlas-trace="" d={line<number>().x(x).y(y).curve(curveMonotoneX)(points)!} fill="none" stroke="currentColor"
      strokeWidth={width} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>
}

export function Metrics({ config, report, interactive, metric, mark, setMetric }: ChartProps & { setMetric: (key: Metric) => void }) {
  return <div className="at-metrics" {...(mark('metrics', '核心指标'))}>
    {metrics.map(key => {
      const now = report.totals[key]
      const before = report.previousTotals[key]
      const delta = changeLabel(now, before)
      const Arrow = now > before ? ArrowUpRight : now < before ? ArrowDownRight : Minus
      const direction = before === 0 || before === now ? '' : now > before ? '增长' : '下降'
      const content = <>
        <span className="at-label">{names[key]}
          <span className="at-indicator"><ChartSpline size={14} />趋势</span>
        </span>
        <strong data-long={now >= 10_000_000}>{valueOf(key, now)}</strong>
        <span className="at-comparison">
          <span className="at-delta" data-sign={Math.sign(now - before)}><Arrow size={14} />{delta}</span>较上期
        </span>
        <span className="at-spark" {...(key === 'revenue' && mark('sparkline', '微型趋势图'))}><Spark points={report.current.map(point => point[key])} width={config.sparkWidth} /></span>
      </>
      return interactive
        ? <button className="at-metric" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}
            title={`查看${names[key]}趋势`} aria-label={`查看${names[key]}趋势，${valueOf(key, now)}，较上期${direction}${delta}`}>{content}</button>
        : <div className="at-metric" key={key} data-chosen={metric === key}>{content}</div>
    })}
  </div>
}


function shortDate(iso: string) {
  return iso.slice(5).replace('-', '/')
}

// Four intervals, rounded upwards without flattening the trace near a power of ten.
function axisStep(high: number) {
  const raw = Math.max(1, high / 4)
  const scale = 10 ** Math.floor(Math.log10(raw))
  return Math.ceil(Math.ceil(raw / scale * 2) * scale / 2)
}

interface TrendProps extends ChartProps {
  day: string | null
  onDay: (day: string | null) => void
  onCompareChange?: (compare: boolean) => void
  showOrders?: () => void
}

export function Trend({ config, report, interactive, metric, mark, day, onDay, onCompareChange, showOrders }: TrendProps) {
  const id = useId()
  const [probe, setProbe] = useState<number | null>(null)
  const [compareOverride, setCompareOverride] = useState<boolean>()
  const compare = (interactive && !onCompareChange ? compareOverride : undefined) ?? config.compare
  const setCompare = onCompareChange ?? setCompareOverride
  const { current, previous } = report
  const last = current.length - 1
  const step = axisStep(Math.max(...(compare ? current.concat(previous) : current).map(p => p[metric])))
  const x = (_: DailyPoint, i: number) => 1000 * i / last
  const y = (p: DailyPoint) => 250 * (1 - p[metric] / (step * 4))
  const path = line<DailyPoint>().x(x).y(y).curve(curves[config.curve])
  const selected = current.findIndex(p => p.date === day)
  const index = Math.min(last, probe ?? (selected < 0 ? last : selected))
  const now = current[index]
  const before = previous[index]
  const choose = (i: number) => onDay(i === selected ? null : current[i].date)
  const pointAt = (event: MouseEvent) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    if (!width) return index
    return Math.max(0, Math.min(last, Math.round((event.clientX - left) / width * last)))
  }
  function move(event: KeyboardEvent) {
    switch (event.key) {
      case 'ArrowLeft': case 'ArrowDown': setProbe(Math.max(0, index - 1)); break
      case 'ArrowRight': case 'ArrowUp': setProbe(Math.min(index + 1, last)); break
      case 'Home': setProbe(0); break
      case 'End': setProbe(last); break
      case 'Enter': case ' ': choose(index); break
      case 'Escape': setProbe(null); break
      default: return
    }
    event.preventDefault()
  }
  const summary = (p: DailyPoint) => `${p.date} ${valueOf(metric, p[metric])}`
  const peak = current.reduce((a, b) => a[metric] < b[metric] ? b : a)
  const showProbe = probe !== null || day !== null
  return <div className="at-trend" data-section="trend" tabIndex={interactive ? -1 : undefined} {...(mark('trend', '趋势面板'))}>
    <div className="at-chart-heading">
      <h2>{names[metric]}趋势</h2>
      <div className="at-lines">
        <span><i />本期</span>
        {interactive
          ? <button aria-label="对比上期" title="显示或隐藏上期曲线" aria-pressed={compare} onClick={() => setCompare(!compare)}><i />上期<span className="at-switch" /></button>
          : compare && <span><i />上期</span>}
      </div>
    </div>
    <div className="at-graph">
      <div className="at-axis" {...(mark('grid', '坐标与网格'))}>
        {[4, 3, 2, 1, 0].map(n => <span key={n}>{n * step >= 10000 ? `${n * step / 10000}万` : number.format(n * step)}</span>)}
      </div>
      <div className="at-plot" {...(mark('curve', '趋势曲线'))} {...(interactive && { role: 'slider', tabIndex: 0,
        'aria-label': `${names[metric]}逐日数据，方向键切换日期，回车${showOrders ? '筛选订单' : '定位日期'}`,
        'aria-valuemin': 1, 'aria-valuemax': current.length, 'aria-valuenow': index + 1,
        'aria-valuetext': summary(now) + (compare ? `，上期 ${summary(before)}` : ''),
        onFocus: () => setProbe(index), onBlur: () => setProbe(null), onKeyDown: move,
        onMouseMove: (e: MouseEvent) => setProbe(pointAt(e)), onMouseLeave: () => setProbe(null),
        onClick: (e: MouseEvent) => { choose(pointAt(e)); setProbe(null) },
      })}>
        <svg viewBox="0 0 1000 250" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity={config.fill / 100} /><stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient></defs>
          {config.grid !== 'off' && [0, 1, 2, 3, 4].map(n => <line key={n} x1="0" x2="1000" y1={62.5 * n} y2={62.5 * n}
            stroke="var(--at-rule)" strokeDasharray={config.grid === 'dashed' ? '3 4' : undefined} vectorEffect="non-scaling-stroke" />)}
          <path d={area<DailyPoint>().x(x).y1(y).y0(250).curve(curves[config.curve])(current)!} fill={`url(#${id})`} />
          {compare && <path d={path(previous)!} stroke="var(--at-previous)" strokeWidth="1.8" fill="none" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />}
          <path data-atlas-trace="" d={path(current)!} stroke="currentColor" strokeWidth={config.lineWidth} fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {[0, 1, 2, 3, 4, 5, 6].map(n => {
          const i = Math.round(last * n / 6)
          return <span key={n} className="at-tick" style={{ left: `${100 * i / last}%` }}>{shortDate(current[i].date)}</span>
        })}
        <div className="at-probe" style={{ left: `${100 * index / last}%` }} data-visible={showProbe}>
          {showProbe && compare && <i className="at-dot-previous" style={{ top: `${y(before) / 2.5}%` }} />}
          <i className="at-dot-now" style={{ top: `${y(now) / 2.5}%` }} />
        </div>
        {showProbe && <div className="at-tip" role={interactive ? 'tooltip' : undefined} style={{ left: `${100 * index / last}%` }}
          data-side={index > last / 2 ? 'left' : 'right'} data-low={y(now) < 115}>
          <span><i />本期 {shortDate(now.date)}<strong>{valueOf(metric, now[metric])}</strong></span>
          {compare && <span><i />上期 {shortDate(before.date)}<strong>{valueOf(metric, before[metric])}</strong></span>}
        </div>}
      </div>
    </div>
    <div className="at-summary" aria-live={interactive ? 'polite' : undefined}>
      {!interactive ? <span>期末 {shortDate(current[last].date)} <strong>{valueOf(metric, current[last][metric])}</strong></span>
        : day ? <span className="at-day">
        <button aria-label="前一天" disabled={selected <= 0} onClick={() => choose(selected - 1)}><ChevronLeft size={16} /></button>
        {showOrders ? <button onClick={showOrders}>查看当天订单 · {shortDate(day)}</button> : <time dateTime={day}>{day}</time>}
        <button aria-label="后一天" disabled={selected >= last} onClick={() => choose(selected + 1)}><ChevronRight size={16} /></button>
        <button aria-label={showOrders ? '取消按日筛选' : '取消日期定位'} onClick={() => onDay(null)}><X size={15} /></button>
      </span> : <span><MousePointerClick size={15} />{showOrders ? '点击图表按日筛选订单' : '点击图表固定日期'}</span>}
      <span className="at-peak">峰值 {shortDate(peak.date)} <strong>{valueOf(metric, peak[metric])}</strong></span>
    </div>
  </div>
}

interface ChannelsProps extends Omit<ChartProps, 'metric'> {
  channel: Channel | 'all'
  change: (key: Channel | 'all') => void
}

export function channelColor(channel: Channel) {
  return `var(--at-key-${CHANNELS.indexOf(channel)})`
}

export function Channels({ config, report, interactive, channel, mark, change }: ChannelsProps) {
  const [hover, setHover] = useState<Channel | null>(null)
  const data = report.channels
  const total = data.reduce((sum, item) => sum + item.revenue, 0)
  const slices = pie<typeof data[number]>().value(item => item.revenue).sort(null).padAngle(0.043)(data)
  const ring = arc<typeof slices[number]>().outerRadius(82).innerRadius(82 - config.ringWidth).cornerRadius(3)
  const main = data.find(item => item.channel === (hover ?? channel)) ?? data.reduce((a, b) => a.revenue >= b.revenue ? a : b)
  const share = (n: number) => total ? `${(100 * n / total).toFixed(1)}%` : '—'
  const select = (key: Channel) => change(channel === key ? 'all' : key)
  const pointer = (key: Channel) => interactive ? {
    onMouseEnter: () => setHover(key), onMouseLeave: () => setHover(null), onClick: () => select(key),
  } : {}
  return <div className="at-channels" data-section="channels" tabIndex={interactive ? -1 : undefined} {...(mark('channels', '渠道面板'))}>
    <div className="at-chart-heading">
      <h2>渠道构成</h2>
      {interactive && channel !== 'all'
        ? <button className="at-restore" onClick={() => change('all')}>全部渠道 <X size={14} /></button>
        : <span>销售额占比</span>}
    </div>
    <div className="at-split">
      <div className="at-ring" {...(mark('ring', '渠道环图'))}>
        <svg viewBox="-100 -100 200 200" aria-hidden="true">
          {Array.from({ length: 72 }, (_, n) => (
            <path key={n} d={n % 6 === 0 ? 'M0 -89v-7' : 'M0 -90v-3'} stroke="var(--at-muted)"
              strokeOpacity={n % 6 === 0 ? 0.8 : 0.45} transform={`rotate(${n * 5})`} />
          ))}
          {slices.map(slice => <path key={slice.data.channel} d={ring(slice) ?? ''} fill={channelColor(slice.data.channel)}
            data-atlas-centroid={slice.index === 0 ? ring.centroid(slice).join(' ') : undefined}
            opacity={(hover || channel !== 'all') && main.channel !== slice.data.channel ? 0.42 : 1}
            {...pointer(slice.data.channel)} />)}
        </svg>
        <div className="at-hub"><strong>{share(main.revenue)}</strong>{main.channel}</div>
      </div>
      <div className="at-legend" role="group" aria-label="按销售渠道筛选">
        {data.map(({ channel: key, revenue }) => {
          const entry = <><i style={{ backgroundColor: channelColor(key) }} /><span>{key}</span>
            <span>{valueOf('revenue', revenue)}</span><strong>{share(revenue)}</strong></>
          return interactive
            ? <button key={key} aria-pressed={channel === key} {...pointer(key)}
                onFocus={() => setHover(key)} onBlur={() => setHover(null)}>{entry}</button>
            : <div key={key}>{entry}</div>
        })}
      </div>
    </div>
  </div>
}
