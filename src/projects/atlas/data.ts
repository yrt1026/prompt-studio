export type Period = 7 | 30 | 90
export type Channel = '官网' | '天猫' | '小红书' | '线下门店'
export const CHANNELS: readonly Channel[] = ['官网', '天猫', '小红书', '线下门店']

export interface Order {
  id: string
  date: string
  customer: string
  product: string
  channel: Channel
  amount: number
  status: '已完成' | '配送中' | '待发货' | '已退款'
}

export function matchesOrder(order: Order, needle: string) {
  return !needle || [order.id, order.customer, order.product, order.channel, order.date]
    .some(value => value.toLowerCase().includes(needle))
}

export interface DailyPoint {
  date: string
  revenue: number
  orders: number
  average: number
  customers: number
}

export interface Report {
  current: DailyPoint[]
  previous: DailyPoint[]
  totals: DailyPoint
  previousTotals: DailyPoint
  channels: { channel: Channel; revenue: number }[]
  orders: Order[]
}

// 栖物研究所 · Fictional catalogue, prices in whole yuan. Each order is for one item.
const catalogue: [string, number][] = [
  ['山雾 · 粗陶杯', 128], ['秋实 · 榉木小碟', 148], ['留白 · 亚麻餐垫组', 168],
  ['野渡 · 线香座', 188], ['砂丘 · 陶土花器', 228], ['浅滩 · 玻璃冷水壶', 258],
  ['木漏日 · 香薰蜡烛', 288], ['岩岸 · 玄武岩书挡', 328], ['麦浪 · 棉麻靠垫', 368],
  ['曲水 · 手冲壶', 428], ['白露 · 骨瓷茶具', 468], ['月白 · 纸罩小夜灯', 498],
  ['晨间 · 羊毛盖毯', 558], ['洄游 · 黄铜挂钟', 598], ['苔原 · 手织地毯', 680],
  ['折页 · 橡木书架', 760], ['暮山 · 黄铜壁灯', 880], ['初弦 · 白蜡木凳', 980],
  ['余晖 · 玻璃台灯', 1180], ['半岛 · 胡桃木边几', 1280], ['涟漪 · 藤编餐椅', 1480],
  ['浮光 · 落地灯', 1690], ['青屿 · 亚麻单椅', 2180], ['远山 · 白橡木长凳', 2680],
]

function sampleOrders() {
  // Seeded once, independent of render order, query, time zone and wall clock.
  let seed = 20260630
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  function shuffle<T>(values: T[]) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[values[i], values[j]] = [values[j], values[i]]
    }
    return values
  }
  const surnames = '林陈顾许周沈李王张吴刘苏何迟叶傅宋陆乔姜邵严任赵孙唐胡梁金曹俞丁魏陶原秦钟江姚舒夏杨方冯韩程蔡朱冉谢田温尹黎余高马罗彭邱尚季石杜薛安孟康徐段柳翟简黄钱戴郑蒋汪潘曾董袁'
  const given = '宁 芷晴 思远 知夏 舒言 然 一航 文希 时安 浩 语桐 佳宜 书言 雨欣 清越 颂 远舟 嘉禾 青 羽 彦廷 晓棠 可心 南星 森 昕 岩 若楠 奕含 雨辰 瑜 瑾 子墨 翊 泽宇 安然 博文 禾 亦凡 云舒 景明 远 慧 敏 晨 航 逸 凯 映秋 明月 澜 铭 夏 青禾 一帆 沐阳 乐之 林夕 皓 峰 泽言 鹿 佳宁 心怡 又宁 冉 星野 昭 佳 晓岚 牧 宇轩 向南 以安 言 初 雨薇 松 明轩 念 朗 秋实 若溪 书恒 子晴 琳 思齐 予安 蕊 浩然 伟 云帆 易 斐 可欣 一鸣 霖 晓川 之遥 筱 希'.split(' ')
  const names = shuffle([...surnames].flatMap(last => given.filter(first => first !== last).map(first => last + first)))
  let buyers = 0
  let serial = 106580

  return Array.from({ length: 180 }, (_, day) => {
    const age = 179 - day
    const calendar = new Date(Date.UTC(2026, 5, 30 - age))
    const date = calendar.toISOString().slice(0, 10)
    const weekly = [3, -3, -2, 0, 1, 2, 5][calendar.getUTCDay()]
    const monthDay = date.slice(5)
    const holiday = monthDay >= '02-16' && monthDay <= '02-20'
    const sale = monthDay >= '06-15' && monthDay <= '06-20'
    // Footfall: spring closure in store, 618 presale, main event and the next collection.
    const pulse = (peakAge: number, width: number) => Math.max(0, 1 - Math.abs(age - peakAge) / width)
    const extra = 16 * pulse(19, 3) + 44 * pulse(12, 4) + 12 * pulse(4, 3) + 20 * pulse(0, 2)
    const traffic = 22 + day / 13 + weekly + 4 * Math.sin(day * .58) + random() * 7
    const count = Math.round(holiday ? traffic * .4 : traffic + extra)
    // Stratify baskets across price bands before shuffling the transaction sequence.
    const items = shuffle(Array.from({ length: count }, (_, index) =>
      catalogue[Math.floor((index + random()) / count * catalogue.length)]))
    const rows = items.map(([product, price]): Order => {
      const amount = sale ? Math.round(price * .88) : price
      const source = random() * (holiday ? .89 : 1)
      const channel = source < .39 ? '官网' : source < .69 ? '天猫' : source < .89 ? '小红书' : '线下门店'
      const customer = buyers > 0 && random() < .2
        ? names[buyers - 1 - Math.floor(random() * Math.min(buyers, 100))]
        : names[buyers++]
      serial += random() < .9 ? 1 : 2
      const status = random() < .04 ? '已退款'
        : channel === '线下门店' ? '已完成'
        : age < 2 && random() < (age ? .2 : .65) ? '待发货'
        : age < 2 || (age < 5 && random() < .55) ? '配送中' : '已完成'
      return { id: `QW-${serial}`, date, product, customer, amount, status, channel }
    })
    return { date, rows: rows.reverse() }
  })
}

const days = sampleOrders()

function summarize(date: string, rows: Order[]): DailyPoint {
  const paid = rows.filter(row => row.status !== '已退款')
  const revenue = paid.reduce((sum, row) => sum + row.amount, 0)
  return {
    date, revenue, orders: paid.length,
    average: paid.length ? revenue / paid.length : 0,
    customers: new Set(paid.map(row => row.customer)).size,
  }
}

export function getReport(period: Period, channel: Channel | 'all'): Report {
  const sales = new Map<Channel, number>()
  for (const { rows } of days.slice(-period)) {
    for (const row of rows) {
      if (row.status !== '已退款') sales.set(row.channel, (sales.get(row.channel) ?? 0) + row.amount)
    }
  }
  const blocks = days.slice(-period * 2).map(({ date, rows }) => ({
    date, rows: channel === 'all' ? rows : rows.filter(row => row.channel === channel),
  }))
  const points = blocks.map(({ date, rows }) => summarize(date, rows))
  const orders = blocks.slice(period).reverse().flatMap(block => block.rows)
  return {
    current: points.slice(period), previous: points.slice(0, period),
    totals: summarize(points[points.length - 1].date, orders),
    previousTotals: summarize(points[period - 1].date, blocks.slice(0, period).flatMap(block => block.rows)),
    channels: CHANNELS.map(channel => ({ channel, revenue: sales.get(channel) ?? 0 })),
    orders,
  }
}
