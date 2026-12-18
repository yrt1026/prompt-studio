import { choices, presets, type AtlasConfig, type AtlasTarget } from './model'

export interface Design {
  config: AtlasConfig
  edits: Partial<Record<AtlasTarget, string>>
}

interface Part {
  code: string
  title: string
  parent?: AtlasTarget
  prose: string
  parameters: (config: AtlasConfig) => string
  effect: (config: AtlasConfig) => string
}

// Numbers belong to the drawing, not the export order or the DOM.
export const parts: Record<AtlasTarget, Part> = {
  navigation: {
    code: '01', title: '侧边导航', prose: '把店铺和分组入口放在左侧，窄屏收起导航。',
    parameters: c => `桌面展开宽度 ${c.navWidth}px。`,
    effect: () => '增宽导航会给店铺名留出空间，也会压缩右侧的图表。',
  },
  metrics: {
    code: '02', title: '核心指标', prose: '将关键数字排成一组，旁边标出与上期的变化。',
    parameters: c => `桌面指标字号 ${c.metricSize}px。`,
    effect: () => '只放大核心数字，标签和环比仍是辅助信息。',
  },
  sparkline: {
    code: '02.1', title: '微型折线', parent: 'metrics', prose: '在指标旁画出本期的起伏，省去坐标轴。',
    parameters: c => `微图线宽 ${c.sparkWidth}px。`,
    effect: () => '几条微图共用线宽，不改变下方主图的笔触。',
  },
  trend: {
    code: '03', title: '销售趋势', prose: '让销售趋势占据主图的较大一侧，按日排列。',
    parameters: c => `主色${c.trendAccent === null ? '继承全局' : '局部指定'} ${c.trendAccent ?? c.accent}，圆角${c.trendRadius === null ? '继承全局' : '局部指定'} ${c.trendRadius ?? c.radius}px。`,
    effect: c => c.trendAccent === null && c.trendRadius === null
      ? '主线取全局色，面板沿用统一圆角。可单独覆盖这两项。'
      : '局部设置只作用于趋势图，切换全局预设时仍会保留。',
  },
  curve: {
    code: '03.1', title: '销售曲线', parent: 'trend', prose: '用主线表示每天的销售额。',
    parameters: c => `采用${choices.curve[c.curve]}走线，线宽 ${c.lineWidth}px，颜色 ${c.trendAccent ?? c.accent}，下方渐变填充峰值 ${c.fill}%。`,
    effect: c => `${{ smooth: '平滑连接强调走势', linear: '直线连接凸显每日转折', step: '阶梯连接保留每个时点的水平段' }[c.curve]}，不改变每日数值。`,
  },
  grid: {
    code: '03.2', title: '刻度与参照', parent: 'trend', prose: '保留读数刻度，弱化参照线。',
    parameters: c => `${c.grid === 'off' ? '隐藏网格' : `网格用${choices.grid[c.grid]}`}，${c.compare ? '显示' : '隐藏'}上期对比线。`,
    effect: c => c.compare ? '沿同一刻度比对两期的峰谷位置。' : '隐藏上期走势，只看本期波动，不移除刻度。',
  },
  channels: {
    code: '04', title: '渠道构成', prose: '用环图和图例拆解各渠道的销售贡献。',
    parameters: c => `环带宽度设为 ${c.ringWidth} 个图形单位。`,
    effect: () => '环图与图例一一对应，点选渠道可以查看该渠道的数据。',
  },
  ring: {
    code: '04.1', title: '环形分段', parent: 'channels', prose: '按销售占比分配弧长，在扇区之间留出间隙。',
    parameters: c => `环宽 ${c.ringWidth} 个图形单位。`,
    effect: () => '环带加厚，内圈留白减小；每段代表的销售占比不变。',
  },
  orders: {
    code: '05', title: '订单明细', prose: '把可筛选、排序的订单明细放在图表下方。',
    parameters: c => `记录${c.striped ? '采用隔行底色' : '不加隔行底色'}。`,
    effect: () => '交替底色有助于从订单号横向追踪到金额和状态。',
  },
  row: {
    code: '05.1', title: '数据行', parent: 'orders', prose: '对齐每列的金额和日期，给每笔订单留出稳定的行距。',
    parameters: c => `最小行高 ${c.rowHeight}px。`,
    effect: () => '调低最小行高能显示更多记录，内容换行时仍可撑高。',
  },
  status: {
    code: '05.2', title: '状态标识', parent: 'orders', prose: '同时用颜色和文字区分履约状态。',
    parameters: c => `使用${choices.status[c.status]}样式。`,
    effect: c => c.status === 'dot' ? '小圆点保留颜色线索，让文字和金额更突出。' : '带底色的徽章让不同状态更容易被扫读。',
  },
}

export const targets = Object.keys(parts) as AtlasTarget[]
export const MAX_PROSE = 120
export type Section = AtlasTarget | 'global'

export function instruction({ config: c, edits }: Design, id: Section) {
  if (id === 'global') {
    const preset = presets[c.theme]
    return `采用「${preset.name}」：${preset.description}。全局主色 ${c.accent}，面板圆角 ${c.radius}px，信息密度${choices.density[c.density]}。桌面标题 ${c.headingSize}px，基础字号 ${c.fontSize}px。`
  }
  const part = parts[id]
  const prose = edits[id]?.trim() || part.prose
  return `${prose}${/[。！？.!?」]$/.test(prose) ? '' : '。'}${part.parameters(c)}`
}

const sections: Section[] = ['global', ...targets]
export function sectionTitle(id: Section) {
  return id === 'global' ? '全局样式' : `${parts[id].code} ${parts[id].title}`
}

export function assemble(design: Design) {
  const intro = '为 ATLAS 设计响应式电商经营看板，以本地示例订单展示经营概览。窄屏按阅读顺序重排内容，图表与订单使用相同的数据口径。'
  return [intro, ...sections.map(id => `【${sectionTitle(id)}】\n${instruction(design, id)}`)].join('\n\n')
}

export function diff(base: Design, current: Design) {
  return sections.flatMap(id => {
    const before = instruction(base, id)
    const after = instruction(current, id)
    return before === after ? [] : [{ id, before, after }]
  })
}
