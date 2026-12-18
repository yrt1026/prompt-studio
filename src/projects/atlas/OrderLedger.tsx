import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel,
  useReactTable, type ColumnDef, type Table,
} from '@tanstack/react-table'
import {
  ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Search, X,
} from 'lucide-react'
import { matchesOrder, type Order } from './data'
import type { AtlasConfig } from './model'
import './OrderLedger.css'

interface LedgerProps {
  orders: Order[]
  pageSize?: number
  config: AtlasConfig
  day: string | null
  onClearDay: () => void
  inspect: boolean
  readOnly: boolean
  query: string
  onQueryChange: (value: string) => void
  openOrderId: string | null
  onCloseOrder: () => void
  onOpenOrder: (id: string) => void
}

const number = new Intl.NumberFormat('zh-CN')
const columns: ColumnDef<Order>[] = [
  { accessorKey: 'id', header: '订单编号' },
  { id: 'date', accessorFn: row => row.date + row.id, header: '下单日期', sortingFn: 'basic', enableSorting: true },
  { accessorKey: 'customer', header: '客户' },
  { accessorKey: 'product', header: '商品' },
  { accessorKey: 'channel', header: '渠道' },
  { accessorKey: 'amount', header: '订单金额', sortingFn: 'basic', enableSorting: true },
  { accessorKey: 'status', header: '状态' },
]

function target(id: 'row' | 'status') {
  return {
    'data-atlas-target': id, role: 'button', tabIndex: 0,
    'aria-label': id === 'row' ? '选择订单行' : '选择订单状态',
  }
}

export function Status({ status, inspect }: { status: Order['status']; inspect?: boolean }) {
  return <span className="atl-status" data-state={status} {...inspect && target('status')}>{status}</span>
}

function Pagination({ table }: { table: Table<Order> }) {
  const page = table.getState().pagination.pageIndex + 1
  const last = table.getPageCount()
  if (last <= 1) return null
  return (
    <div className="atl-pager" role="group" aria-label="订单分页">
      <button type="button" aria-label="首页" disabled={page === 1} onClick={table.firstPage}><ChevronsLeft size={16} /></button>
      <button type="button" aria-label="上一页" disabled={page === 1} onClick={table.previousPage}><ChevronLeft size={16} /></button>
      <input inputMode="numeric" aria-label="订单页码" key={page} defaultValue={page} onFocus={event => event.currentTarget.select()}
        onKeyDown={event => {
          if (event.key === 'Escape') event.currentTarget.value = String(page)
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
        }}
        onBlur={event => {
          const value = Number(event.currentTarget.value)
          const next = Number.isInteger(value) && value > 0 ? Math.min(last, value) : page
          event.currentTarget.value = String(next)
          table.setPageIndex(next - 1)
        }} />
      <span>/ {last}</span>
      <button type="button" aria-label="下一页" disabled={page === last} onClick={table.nextPage}><ChevronRight size={16} /></button>
      <button type="button" aria-label="末页" disabled={page === last} onClick={table.lastPage}><ChevronsRight size={16} /></button>
    </div>
  )
}

function OrderTable({ orders, pageSize = 8, inspect, onOpen, openOrderId }: {
  orders: Order[]; pageSize?: number; inspect: boolean; onOpen?: LedgerProps['onOpenOrder']; openOrderId: string | null
}) {
  // A non-interactive sample needs only the first, already chronological page.
  const data = useMemo(() => onOpen ? orders : orders.slice(0, pageSize), [orders, onOpen, pageSize])
  const table = useReactTable({
    data, columns, getRowId: order => order.id,
    getCoreRowModel: getCoreRowModel(), getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(), autoResetPageIndex: false,
    initialState: { sorting: [{ id: 'date', desc: true }], pagination: { pageIndex: 0, pageSize } },
  })
  return (
    <>
    <table aria-label="订单明细" data-interactive={Boolean(onOpen)}>
      <thead>
        <tr>
          {table.getFlatHeaders().map(header => {
            const { id, column } = header
            const label = flexRender(column.columnDef.header, header.getContext())
            const sort = column.getIsSorted()
            const Icon = sort === 'desc' ? ArrowDown : sort === 'asc' ? ArrowUp : ArrowUpDown
            return (
              <th key={id} scope="col" data-field={id} aria-sort={sort ? (sort === 'desc' ? 'descending' : 'ascending') : undefined}>
                {onOpen && column.columnDef.enableSorting ? (
                  <button type="button" aria-label={`按${column.columnDef.header}排序`} onClick={() => {
                    column.toggleSorting(sort !== 'desc')
                    table.firstPage()
                  }}>
                    {label}<Icon size={13} aria-hidden="true" />
                  </button>
                ) : label}
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {table.getRowModel().rows.map(({ original: order }, index) => {
          const first = inspect && index === 0
          return (
            <tr key={order.id} {...first && target('row')} onClick={onOpen && (event => {
              // Native dialog focus returns to this button even for taps elsewhere on the row.
              event.currentTarget.querySelector('button')?.focus({ preventScroll: true })
              onOpen(order.id)
            })}>
              <td data-field="id">
                {onOpen ? (
                  <button type="button" aria-label={`查看订单 ${order.id}`} aria-haspopup="dialog"
                    aria-expanded={openOrderId === order.id}>{order.id}</button>
                ) : order.id}
              </td>
              <td data-field="date"><time dateTime={order.date}>{order.date}</time></td>
              <td data-field="customer">{order.customer}</td>
              <td data-field="product">{order.product}</td>
              <td data-field="channel">{order.channel}</td>
              <td data-field="amount">¥{number.format(order.amount)}</td>
              <td data-field="status">
                <div className="atl-state">
                  <Status status={order.status} inspect={first} />
                  {onOpen && <ChevronRight size={15} aria-hidden="true" />}
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
    <div className="atl-foot">
      <span>已退款订单不计入销售额</span>
      {onOpen && <Pagination table={table} />}
    </div>
    </>
  )
}

export function OrderSheet({ order, close }: { order: Order; close?: () => void }) {
  const refunded = order.status === '已退款'
  return (
    <div className="atl-sheet">
      <div className="atl-title">
        <h2>订单详情</h2>
        {close && <button type="button" aria-label="关闭订单详情" onClick={close}><X size={20} /></button>}
      </div>
      <div className="atl-reference"><strong>{order.id}</strong><Status status={order.status} /></div>
      <dl className="atl-info">
        <dt>下单日期</dt><dd><time dateTime={order.date}>{order.date}</time></dd>
        <dt>客户</dt><dd>{order.customer}</dd>
        <dt>销售渠道</dt><dd>{order.channel}</dd>
      </dl>
      <div className="atl-item"><strong>{order.product}</strong><span>× 1</span></div>
      <dl className="atl-info">
        <dt>订单金额</dt><dd>¥{number.format(order.amount)}</dd>
        {refunded && <><dt>退款金额</dt><dd>−¥{number.format(order.amount)}</dd></>}
      </dl>
      <div className="atl-net"><span>计入销售额</span><strong>¥{number.format(refunded ? 0 : order.amount)}</strong></div>
      <p>栖物研究所 · 示例订单</p>
    </div>
  )
}

function OrderDetail({ order, close }: { order: Order; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (dialog.showModal) dialog.showModal()
    else dialog.open = true
    return () => dialog.close?.()
  }, [])
  return (
    <dialog className="atl-detail" ref={ref} aria-label="订单详情"
      onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <OrderSheet order={order} close={close} />
    </dialog>
  )
}

function LedgerPanel({
  orders, config, inspect, readOnly, day, onClearDay, query, onQueryChange, openOrderId, onOpenOrder, onCloseOrder, pageSize,
}: LedgerProps) {
  const interactive = !inspect && !readOnly
  const selected = interactive && openOrderId && orders.find(order => order.id === openOrderId)
  const [status, setStatus] = useState('')
  const search = query.trim().toLowerCase()
  const filtered = useMemo(() => orders.filter(order => {
    if (day && order.date !== day) return false
    if (status && order.status !== status) return false
    return matchesOrder(order, search)
  }), [orders, day, status, search])
  const includesRefunds = !status && filtered.some(order => order.status === '已退款')

  function clearFilters() {
    setStatus('')
    onQueryChange('')
    if (day) onClearDay()
  }
  return (
    <section className="atl-ledger" data-status={config.status} data-striped={config.striped}
      data-density={config.density} style={{ '--atl-row': `${config.rowHeight}px` } as CSSProperties}>
      <div className="atl-head">
        <h2>订单明细</h2>
        <span className="atl-count" aria-live="polite">{number.format(filtered.length)} 笔{includesRefunds && '（含退款）'}</span>
        {interactive && day && (
          <button type="button" className="atl-day" onClick={onClearDay} aria-label="取消日期筛选">
            {Number(day.slice(5, 7))}月{Number(day.slice(8))}日<X size={14} aria-hidden="true" />
          </button>
        )}
        {interactive && (
          <div className="atl-filters">
            <label className="atl-search">
              <Search size={15} aria-hidden="true" />
              <input type="search" aria-label="搜索订单" placeholder="订单号、客户或商品"
                value={query} onChange={event => onQueryChange(event.target.value)} />
            </label>
            <label className="atl-filter">
              <select aria-label="订单状态" value={status} onChange={event => setStatus(event.target.value)}>
                <option value="">全部状态</option>
                {['待发货', '配送中', '已完成', '已退款'].map(value => <option key={value}>{value}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
          </div>
        )}
      </div>
      {filtered.length ? (
        <OrderTable key={`${status}:${search}:${pageSize}`} orders={filtered} inspect={inspect} pageSize={pageSize}
          openOrderId={openOrderId} onOpen={interactive ? onOpenOrder : undefined} />
      ) : (
        <div className="atl-empty" role="status">
          <span>没有符合条件的订单</span>
          {interactive && (day || query || status) && <button type="button" onClick={clearFilters}>清除筛选</button>}
        </div>
      )}
      {selected && <OrderDetail order={selected} close={onCloseOrder} />}
    </section>
  )
}

export default function OrderLedger(props: LedgerProps) {
  // A new chart day or reporting window starts with a clean filter, sort and page.
  const { orders, day } = props
  const scope = `${props.readOnly || props.inspect}:${day}:${orders[0]?.id}:${orders.at(-1)?.id}:${orders.length}`
  return <LedgerPanel key={scope} {...props} />
}
