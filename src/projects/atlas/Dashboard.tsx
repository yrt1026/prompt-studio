import {
  useEffect, useLayoutEffect, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type ReactNode, type SyntheticEvent,
} from 'react'
import {
  ArrowUpRight, CalendarDays, ChartNoAxesCombined, ChartPie, ChevronDown, CircleHelp, CornerDownLeft,
  Download, Layers3, LayoutGrid, Menu, ReceiptText, Search, Store, X,
} from 'lucide-react'
import { CHANNELS, getReport, matchesOrder, type Channel, type Order, type Period } from './data'
import { channelColor, Channels, Metrics, Trend, type Inspector, type Metric } from './DashboardCharts'
import type { AtlasConfig, AtlasTarget } from './model'
import OrderLedger from './OrderLedger'
import './Dashboard.css'

export type Section = 'overview' | 'trend' | 'channels' | 'orders'
const sections = [
  { key: 'overview', title: '经营概览', Icon: LayoutGrid }, { key: 'trend', title: '指标趋势', Icon: ChartNoAxesCombined },
  { key: 'channels', title: '渠道构成', Icon: ChartPie }, { key: 'orders', title: '订单明细', Icon: ReceiptText },
] as const

function Control({ live, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { live: boolean }) {
  return live ? <button type="button" {...props}>{children}</button>
    : <span className={props.className} data-here={props['aria-current']} data-filtered={props['aria-pressed'] || undefined}>{children}</span>
}

function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    if (node.showModal) node.showModal()
    else node.setAttribute('open', '')
    node.querySelector('input')?.focus()
    return () => node.close?.()
  }, [])
  return <dialog className="at-sheet" aria-label={title} ref={ref} onCancel={close}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); close() } }}
    onClick={event => { if (event.target === ref.current) close() }}>
    <div>
      <div className="at-sheet-title"><h2>{title}</h2><button aria-label="关闭" onClick={close}><X size={18} /></button></div>
      {children}
    </div>
  </dialog>
}

function Commands({ orders, jump, lookup, open }: {
  orders: Order[]; jump: (key: Section) => void; lookup: (text: string) => void; open: (id: string) => void
}) {
  const [text, setText] = useState('')
  const needle = text.trim().toLowerCase()
  const matching = orders.filter(order => matchesOrder(order, needle))
  return <div className="at-commands" onKeyDown={e => {
    if (e.nativeEvent.isComposing) return
    const options = [...e.currentTarget.querySelectorAll<HTMLElement>('input,button')]
    const i = options.indexOf(e.target as HTMLElement)
    if (e.key === 'Enter' && i === 0) options[1]?.click()
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    options[(i + (e.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length]?.focus()
  }}>
    <label><Search size={17} /><input type="search" value={text} autoComplete="off" aria-label="搜索当前报表订单"
      onChange={e => setText(e.target.value)} placeholder="订单号、客户、商品、渠道或日期" /></label>
    {!needle && <><p>快速跳转</p>{sections.map(({ key, title, Icon }) => (
      <button key={key} onClick={() => jump(key)}><Icon size={16} />{title}<CornerDownLeft size={14} /></button>
    ))}</>}
    <p role="status">{needle ? `当前报表 · 匹配 ${matching.length} 笔` : '最近订单'}</p>
    {!matching.length && <div className="at-none">未找到匹配订单</div>}
    {matching.slice(0, needle ? 6 : 3).map(order => <button key={order.id} onClick={() => open(order.id)}>
      <span>{order.id}</span><span>{order.customer} · {order.product}</span><ArrowUpRight size={15} />
    </button>)}
    {needle && matching.length > 0 && <button className="at-all-results" onClick={() => lookup(text.trim())}>
      在订单明细中搜索 <CornerDownLeft size={14} />
    </button>}
  </div>
}

export function AtlasLogo() {
  return <div className="at-logo">
    <svg viewBox="0 0 40 36" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <path d="m2 33 16-29a2.3 2.3 0 0 1 4 0l16 29M9 33l11-20 11 20M16 33l4-7 4 7" />
    </svg>ATLAS
  </div>
}

export function AtlasLinks({ section, channel, interactive, expanded, setExpanded, jump, filterChannel, help }: {
  section: Section; channel: Channel | 'all'; interactive: boolean; expanded: boolean
  setExpanded: (open: boolean) => void; jump: (key: Section) => void
  filterChannel: (key: Channel | 'all') => void; help?: () => void
}) {
  return <nav className="at-links" aria-label="经营导航">
    <div className="at-store"><Store size={17} />栖物研究所</div>
    <div className="at-nav-title">工作区</div>
    {sections.map(({ key, title, Icon }) => <Control key={key} live={interactive} className="at-nav-item"
      aria-current={section === key ? 'location' : undefined} onClick={() => jump(key)}>
      <Icon size={17} />{title}
    </Control>)}
    <Control className="at-nav-title at-expand" live={interactive} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      渠道筛选 <ChevronDown size={14} />
    </Control>
    {expanded && CHANNELS.map(key => <Control key={key} live={interactive} className="at-nav-item at-source"
      aria-pressed={key === channel} onClick={() => filterChannel(key === channel ? 'all' : key)}>
      <i style={{ backgroundColor: channelColor(key) }} />{key}
    </Control>)}
    <div className="at-terrain" aria-hidden="true">
      <svg viewBox="0 0 208 130" fill="none" preserveAspectRatio="none">
        {Array.from({ length: 18 }, (_, i) => <path key={i}
          d={`M-5 ${42 + i * 5} C58 ${-47 + i * 10} 67 ${144 - i * 4} 143 ${47 + i * 3} S205 ${9 + i * 7} 218 ${19 + i * 6}`} />)}
      </svg>
    </div>
    {help && <Control className="at-nav-item at-help" live={interactive} onClick={help}>
      <CircleHelp size={17} />数据口径
    </Control>}
  </nav>
}

export function atlasStyle(config: AtlasConfig) {
  return {
    '--at-accent': config.accent, '--at-radius': `${config.radius}px`, '--at-nav-width': `${config.navWidth}px`,
    '--at-font-size': `${config.fontSize}px`, '--at-heading-size': `${config.headingSize}px`,
    '--at-metric-size': `${config.metricSize}px`, '--at-trend-accent': config.trendAccent ?? config.accent,
    '--at-trend-radius': `${config.trendRadius ?? config.radius}px`,
  } as CSSProperties
}

interface DashboardProps {
  config: AtlasConfig
  selected?: AtlasTarget
  onSelect?: (target: AtlasTarget) => void
  readOnly?: boolean
}

export default function Dashboard({ config, selected, readOnly = false, onSelect }: DashboardProps) {
  const interactive = !readOnly && !onSelect
  const root = useRef<HTMLDivElement>(null)
  const mark: Inspector = (target, label) => onSelect ? {
    'data-atlas-target': target, role: 'button', tabIndex: 0, 'aria-label': label,
  } : undefined

  // The first row and its status are owned by the ledger; use the same selection path for all targets.
  useLayoutEffect(() => {
    if (!onSelect || !selected) return
    const node = root.current?.querySelector(`[data-atlas-target="${selected}"]`)
    node?.setAttribute('data-atlas-active', 'true')
    return () => node?.removeAttribute('data-atlas-active')
  }, [onSelect, selected])
  function inspect(event: SyntheticEvent) {
    if (!(event.target instanceof Element)) return
    const target = event.target.closest<HTMLElement>('[data-atlas-target]')?.dataset.atlasTarget
    if (target) {
      event.preventDefault()
      event.stopPropagation()
      onSelect?.(target as AtlasTarget)
    }
  }
  const [period, setPeriod] = useState<Period>(30)
  const [channel, setChannel] = useState<Channel | 'all'>('all')
  const [metric, setMetric] = useState<Metric>('revenue')
  const [day, setDay] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [lookupId, setLookupId] = useState(0)
  const [openOrderId, setOpenOrderId] = useState<string | null>(null)
  const [navigation, setNavigation] = useState<{ key: Section } | null>(null)
  const section = navigation?.key ?? 'overview'
  const [sheet, setSheet] = useState<'搜索与跳转' | '经营导航' | '数据口径' | null>(null)
  const [expanded, setExpanded] = useState(true)
  useEffect(() => {
    if (!interactive || openOrderId || sheet) return
    function shortcut(e: KeyboardEvent) {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.defaultPrevented) {
        e.preventDefault()
        setSheet('搜索与跳转')
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [interactive, openOrderId, sheet])

  function jump(key: Section) {
    setSheet(null)
    setNavigation({ key })
  }
  // Run each jump, even a repeat, after the modal has released focus.
  useLayoutEffect(() => {
    if (!navigation) return
    const { key } = navigation
    const node = root.current?.querySelector<HTMLElement>(`[data-section="${key}"]`)
    node?.focus({ preventScroll: true })
    const destination = key === 'overview' ? root.current : node
    destination?.scrollIntoView?.({ block: 'start' })
  }, [navigation])
  function searchLedger(text: string) {
    setDay(null)
    setQuery(text)
    // Each palette transfer starts a fresh ledger, even for the same query.
    setLookupId(id => id + 1)
    jump('orders')
  }
  function filterChannel(key: Channel | 'all') {
    setChannel(key)
    setDay(null)
    setSheet(null)
  }
  const report = useMemo(() => getReport(period, channel), [period, channel])
  const start = report.current[0].date
  const end = report.current[period - 1].date
  const scope = channel === 'all' ? '全部渠道' : channel
  const csv = interactive ? ['日期,渠道,销售额（元）,订单量,客单价（元）,购买人数',
    ...report.current.map(p => [p.date, scope, p.revenue, p.orders, p.average.toFixed(2), p.customers].join(',')),
  ].join('\r\n') : ''
  const filters = [
    { label: '统计周期', Icon: CalendarDays, options: [7, 30, 90].map(n => [String(n), `近 ${n} 天`]),
      value: String(period), change: (value: string) => setPeriod(Number(value) as Period) },
    { label: '销售渠道', Icon: Layers3, options: [['all', '全部渠道'], ...CHANNELS.map(c => [c, c])],
      value: channel, change: (value: string) => setChannel(value as Channel | 'all') },
  ]

  const nav = <AtlasLinks section={section} channel={channel} interactive={interactive} expanded={expanded}
    setExpanded={setExpanded} jump={jump} filterChannel={key => { filterChannel(key); jump('overview') }}
    help={() => setSheet('数据口径')} />
  const shortcutLabel = /^(Mac|iPhone|iPad|iPod)/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  const search = <Control live={interactive} className="at-search" aria-label="搜索与跳转" title={`搜索与跳转（${shortcutLabel}）`} onClick={() => setSheet('搜索与跳转')}>
    <Search size={16} /><span>搜索与跳转</span><kbd>{shortcutLabel}</kbd>
  </Control>
  return <div ref={root} className="atlas-dashboard" style={atlasStyle(config)} data-theme={config.theme} data-density={config.density}
    data-interactive={interactive} onClick={onSelect && inspect}
    onKeyDown={onSelect && (e => { if (e.key === 'Enter' || e.key === ' ') inspect(e) })}>
    <div className="at-frame">
      <div className="at-nav" {...mark('navigation', '经营导航')}>
        <AtlasLogo />
        <div className="at-side">{nav}</div>
        <div className="at-mobile">{search}
          <Control live={interactive} className="at-menu" aria-label="打开经营导航" onClick={() => setSheet('经营导航')}><Menu size={21} /></Control>
        </div>
      </div>
      <div className="at-content" data-section="overview" tabIndex={interactive ? -1 : undefined}>
        <div className="at-heading">
          <div>
            <div className="at-title"><h1>经营概览</h1><span>示例数据</span></div>
            <div className="at-dates">{start.replaceAll('-', '.')} — {end.replaceAll('-', '.')}</div>
          </div>
          <div className="at-filters">
            {search}
            {filters.map(({ label, Icon, options, value, change }) => (
              <div className="at-field" key={label}>
                <Icon size={16} />{options.find(([key]) => key === value)?.[1]}<ChevronDown size={14} />
                {interactive && <select aria-label={label} value={value}
                  onChange={event => { change(event.target.value); setDay(null) }}>
                  {options.map(([key, text]) => <option value={key} key={key}>{text}</option>)}
                </select>}
              </div>
            ))}
            {interactive ? <a className="at-export" aria-label="导出每日指标 CSV" title="导出每日指标 CSV"
              download={`ATLAS-${scope}-${start}-${end}.csv`} href={`data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}`}>
              <Download size={17} /><span>导出</span>
            </a> : <span className="at-export"><Download size={17} /><span>导出</span></span>}
          </div>
        </div>
        <Metrics mark={mark} config={config} report={report} metric={metric} interactive={interactive} setMetric={setMetric} />
        <div className="at-analysis">
          <Trend mark={mark} config={config} report={report} metric={metric} interactive={interactive}
            day={day} onDay={setDay} showOrders={() => jump('orders')} />
          <Channels mark={mark} config={config} report={report} interactive={interactive} channel={channel}
            change={filterChannel} />
        </div>
        <div data-section="orders" tabIndex={interactive ? -1 : undefined} className="at-ledger-wrap" {...mark('orders', '订单明细面板')}>
          <OrderLedger key={lookupId} config={config} orders={report.orders} day={day} onClearDay={() => setDay(null)}
            inspect={Boolean(onSelect)} readOnly={readOnly} query={query} onQueryChange={setQuery}
            openOrderId={openOrderId} onCloseOrder={() => setOpenOrderId(null)} onOpenOrder={setOpenOrderId} />
        </div>
      </div>
    </div>
    {interactive && sheet && <Sheet key={sheet} title={sheet} close={() => setSheet(null)}>
      {sheet === '经营导航' ? nav : sheet === '搜索与跳转' ? <Commands orders={report.orders} jump={jump}
        lookup={searchLedger} open={id => { setSheet(null); setOpenOrderId(id) }} /> :
        <div className="at-notes">
          <p>栖物研究所为虚构店铺。所有订单均为本地示例，数据截至 {end}，不连接真实账户。</p>
          <h3>指标如何计算？</h3>
          <p>销售额、订单量、客单价与购买人数均不含已退款订单。客单价为销售额除以订单量，购买人数在所选周期内去重。金额以人民币元计，显示值四舍五入。</p>
          <h3>上期指哪段时间？</h3>
          <p>当前时段之前相同天数的区间，即 {report.previous[0].date} 至 {report.previous[period - 1].date}。</p>
          <h3>筛选影响哪些数据？</h3>
          <p>渠道构成始终展示同期全部渠道。点选渠道可筛选指标、趋势和订单；点选趋势中的日期仅筛选订单明细。订单明细保留退款记录。</p>
        </div>}
    </Sheet>}
  </div>
}
