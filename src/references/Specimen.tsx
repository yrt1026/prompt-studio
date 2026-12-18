import { useMemo, useRef, useState, type CSSProperties } from 'react'
import ProductPreview from '../components/ProductPreview'
import { AtlasLinks, AtlasLogo, atlasStyle, type Section } from '../projects/atlas/Dashboard'
import { Channels, Metrics, Trend, type Metric } from '../projects/atlas/DashboardCharts'
import { getReport, type Channel } from '../projects/atlas/data'
import OrderLedger, { OrderSheet, Status } from '../projects/atlas/OrderLedger'
import type { AtlasConfig } from '../projects/atlas/model'
import type { Entry, RefKey, Sample } from './catalog'
import './specimen.css'

interface SpecimenProps {
  entry: Entry
  sample: Sample
  compact?: boolean
  onSampleChange?: (sample: Sample) => void
}

const report = getReport(30, 'all')
const peak = report.current.reduce((a, b) => a.revenue < b.revenue ? b : a)
const chartRoles = [
  ['本期曲线', 'trend-accent'], ['上期曲线', 'previous'], ['坐标网格', 'rule'],
  ['图表底色', 'panel'], ['轴标签', 'muted'], ['标题文字', 'ink'],
]

const mark = () => undefined

// One real order per fulfilment state, including a refund whose net amount is zero.
const drawerOrders = [...new Set(report.orders.map(order => order.status))].map(status =>
  report.orders.find(order => order.status === status)!)

function Drawer({ config, compact }: { config: AtlasConfig; compact: boolean }) {
  const [active, setActive] = useState<number | null>(0)
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setActive(null)
    trigger.current?.focus({ preventScroll: true })
  }
  return <div className="atl-ledger ps-drawer" data-status={config.status} data-density={config.density}
    onKeyDown={event => {
      if (event.key === 'Escape' && active !== null) { event.preventDefault(); close() }
    }}>
    <div className="ps-drawer-list">
      <h2>订单明细</h2>
      {drawerOrders.map((order, index) => {
        const content = <><strong>{order.id}</strong><Status status={order.status} /><span>{order.product}</span></>
        return compact ? <div key={order.id} data-selected={index === active}>{content}</div>
          : <button key={order.id} ref={index === active ? trigger : undefined} aria-expanded={index === active}
              onClick={() => index === active ? close() : setActive(index)}>{content}</button>
      })}
    </div>
    {active !== null && <section aria-label="订单详情" aria-live="polite" className="ps-drawer-sheet">
      <OrderSheet order={drawerOrders[active]} close={compact ? undefined : close} />
    </section>}
  </div>
}

function Orders({ config, compact, orders = report.orders, day = null, onClearDay }: {
  config: AtlasConfig; compact: boolean; orders?: typeof report.orders; day?: string | null; onClearDay?: () => void
}) {
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  return <OrderLedger config={config} orders={orders} inspect={false} readOnly={compact}
    pageSize={onClearDay ? (compact ? 1 : 3) : 4}
    day={day} onClearDay={onClearDay ?? mark} query={query} onQueryChange={setQuery}
    openOrderId={openId} onOpenOrder={setOpenId} onCloseOrder={() => setOpenId(null)} />
}

function Navigation({ config, compact }: { config: AtlasConfig; compact: boolean }) {
  const [section, setSection] = useState<Section>('trend')
  const [channel, setChannel] = useState<Channel | 'all'>(compact ? '天猫' : 'all')
  const [expanded, setExpanded] = useState(true)
  const filtered = useMemo(() => channel === 'all' ? report : getReport(30, channel), [channel])
  const chart = { config, report: filtered, interactive: false, metric: 'revenue' as const, mark }
  return <div className="ps-nav-sample">
    <div className="ps-side">
      <AtlasLogo />
      <AtlasLinks section={section} channel={channel} expanded={expanded} interactive={!compact}
        jump={setSection} setExpanded={setExpanded} filterChannel={setChannel} />
    </div>
    {!compact && <div className="ps-nav-result">
      <div role="status">
        <span>{channel === 'all' ? '全部渠道' : channel} · 近 30 天销售额</span>
        <strong>¥{filtered.totals.revenue.toLocaleString('zh-CN')}</strong>
      </div>
      <div className="atlas-dashboard ps-specimen" data-theme={config.theme} data-compact="true">
        <div className="ps-spec-body at-analysis">
          {section === 'overview' && <Metrics {...chart} setMetric={mark} />}
          {section === 'trend' && <Trend {...chart} day={null} onDay={mark} />}
          {section === 'channels' && <Channels {...chart} channel={channel} change={mark} />}
          {section === 'orders' && <Orders config={config} compact orders={filtered.orders} />}
        </div>
      </div>
    </div>}
  </div>
}

function AtlasSample({ piece, config, compact, onCompareChange }: {
  piece: RefKey; config: AtlasConfig; compact: boolean; onCompareChange?: (compare: boolean) => void
}) {
  const linked = piece === 'linkage'
  const chartSample = piece === 'trend' || piece === 'palette' || linked
  const detail = useRef<HTMLDivElement>(null)
  const [day, setDay] = useState<string | null>(linked ? peak.date : null)
  const [metric, setMetric] = useState<Metric>('revenue')
  const [channel, setChannel] = useState<Channel | 'all'>('all')
  const chart = { config, report, interactive: !compact, mark }
  return <div className="atlas-dashboard ps-specimen" data-theme={config.theme} style={atlasStyle(config)}
    data-density={config.density} data-interactive={!compact} data-piece={piece} data-compact={compact}>
    <div className="at-analysis ps-spec-body">
      {piece === 'channels' && <Channels {...chart} channel={channel} change={setChannel} />}
      {piece === 'palette' && <ul className="ps-chart-inks" aria-label="图表配色">
        {chartRoles.map(([label, token]) => <li key={token}>
          <i style={{ backgroundColor: `var(--at-${token})` }} />{label}
        </li>)}
      </ul>}
      {piece === 'drawer' && <Drawer config={config} compact={compact} />}
      {piece === 'navigation' && <Navigation config={config} compact={compact} />}
      {piece === 'orders' && <Orders config={config} compact={compact} />}
      {piece === 'metrics' && <Metrics {...chart} metric={metric} setMetric={setMetric} />}
      {(chartSample || (piece === 'metrics' && !compact)) &&
        <Trend {...chart} metric={metric} day={day} onDay={setDay}
          onCompareChange={chartSample ? onCompareChange : undefined}
          showOrders={linked ? () => detail.current?.focus() : undefined} />}
      {linked && <div ref={detail} className="ps-linked-orders" tabIndex={compact ? undefined : -1}>
        {compact && day && <time dateTime={day}>{day}</time>}
        <Orders config={config} compact={compact} day={day} onClearDay={() => setDay(null)} />
      </div>}
    </div>
  </div>
}

export default function Specimen({ entry, sample, compact = false, onSampleChange }: SpecimenProps) {
  if (sample.project === 'forma') {
    const { config, presetId } = sample
    if (entry.key !== 'hero' && entry.key !== 'visual' && entry.key !== 'content'
      && entry.key !== 'action' && entry.key !== 'details') return null
    const style = {
      '--product-accent': config.primaryColor,
      '--product-radius': `${config.cornerRadius}px`,
      '--product-title-size': `${config.titleSize}px`,
      '--product-body-size': `${config.bodySize}px`,
    } as CSSProperties
    return <div className="ps-specimen" data-piece={entry.key} data-compact={compact}>
      <ProductPreview mode={compact ? 'map' : 'preview'} piece={entry.key} presetId={presetId} config={config}
        finish={sample.finish} onFinishChange={onSampleChange ? finish => onSampleChange({ ...sample, finish }) : undefined}
        style={style} highlightedElement={null} testId={`product-${entry.key}`} />
    </div>
  }
  return <AtlasSample key={`${entry.key}-${sample.config.theme}-${onSampleChange ? '' : sample.config.compare}-${compact}`}
    piece={entry.key} config={sample.config} compact={compact}
    onCompareChange={onSampleChange ? compare => onSampleChange({ ...sample, config: { ...sample.config, compare } }) : undefined} />
}
