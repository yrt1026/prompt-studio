import { choices, type AtlasConfig } from '../projects/atlas/model'
import type { Brief, RefKey } from './catalog'

// Resolved sRGB tokens from Dashboard.css, also needed when no dashboard is mounted.
const themes = {
  precision: {
    bg: '#f3f6fa', panel: '#ffffff', soft: '#f1f5fa', rail: '#ffffff', ink: '#11233a', muted: '#596d83',
    line: '#dae2eb', rule: '#c8d5e3', previous: '#75859d', up: '#087456', down: '#bf4240',
    second: '#60b7c7', third: '#e79d47', fourth: '#8d83d3',
  },
  obsidian: {
    bg: '#0d1214', panel: '#161d20', soft: '#1c2528', rail: '#101719', ink: '#eff5f4', muted: '#99aaa9',
    line: '#293336', rule: '#344144', previous: '#93a3bd', up: '#66dfb3', down: '#ffa08c',
    second: '#a5a8f5', third: '#f0b482', fourth: '#b9cf83',
  },
  editorial: {
    bg: '#f3efe6', panel: '#fcf9f1', soft: '#f2ecdf', rail: '#efe8d8', ink: '#332b24', muted: '#716558',
    line: '#d9cfbf', rule: '#ccbeab', previous: '#8d7e70', up: '#346d55', down: '#b34632',
    second: '#658c85', third: '#d5a44e', fourth: '#9b8680',
  },
}

// Match color-mix(in srgb, ...) and translucent washes over an opaque surface.
function mix(a: string, b: string, percent: number) {
  return '#' + [1, 3, 5].map(i => {
    const first = parseInt(a.slice(i, i + 2), 16)
    const second = parseInt(b.slice(i, i + 2), 16)
    return Math.round((first * percent + second * (100 - percent)) / 100).toString(16).padStart(2, '0')
  }).join('')
}

export function atlasBrief(key: RefKey, c: AtlasConfig): Brief {
  const t = themes[c.theme]
  const surface = { 画布: t.bg, 面板: t.panel, 分隔线: t.line, 主文字: t.ink, 辅助文字: t.muted }
  const series = { 第一组: c.accent, 第二组: t.second, 第三组: t.third, 第四组: t.fourth }
  const states = {
    等待: c.theme === 'obsidian' ? '#f3ba86' : '#915112', 进行中: c.theme === 'obsidian' ? '#aebffd' : '#485caa',
    完成: t.up, 撤回: t.down,
  }
  const trace = { 主线: c.trendAccent ?? c.accent, 对比线: t.previous, 网格: t.rule, 提示底色: t.soft }
  const display = c.theme === 'editorial' ? '宋体' : '无衬线体'
  const panel = { 面板圆角: `${c.radius}px`, 信息密度: choices.density[c.density], 基础字号: `${c.fontSize}px` }
  const pad = { compact: 16, regular: { precision: 20, obsidian: 22, editorial: 24 }[c.theme], airy: 27 }[c.density]
  // The specimen scales its density offset by .35 below 525px, unlike the full dashboard.
  const narrowOffset = { compact: ' 减 1.75px', regular: '', airy: ' 加 2.1px' }[c.density]
  const comparison = c.compare ? '默认显示' : '默认隐藏'
  const curve = {
    smooth: '连接（沿横轴单调插值，Monotone X），相邻两点之间不引入新峰谷',
    linear: '连接各点', step: '，相邻日期中点转折',
  }[c.curve]
  const chart = {
    趋势圆角: `${c.trendRadius ?? c.radius}px`,
    主线: `${c.lineWidth}px ${choices.curve[c.curve]}${curve}`,
    填充: c.fill ? `主线同色，自上而下从 ${c.fill}% 渐隐至透明` : '0%，不填充',
    水平网格: c.grid === 'dashed' ? '虚线，线段 3px、间隔 4px' : choices.grid[c.grid],
    上期对比: `${comparison}，1.8px 虚线，线段 5px、间隔 5px`,
    标题: `${display}，宽屏 ${c.fontSize + 3}px，窄屏（画布宽度小于 625px）固定为 16px`,
    面板内距: `${panel.信息密度}，宽屏 ${pad}px；画布宽度小于 525px 时，取画布宽度的 3.4%${narrowOffset}，限制在 10px 至 18px 之间`,
    日期刻度: '通常显示 7 个；趋势面板内容宽度小于 485px 时，隔一个显示一个，共 4 个，保留首尾',
  }
  const rows = {
    最小行高: `${c.rowHeight}px`, 隔行底色: c.striped ? '开启' : '关闭',
    状态: c.status === 'dot' ? '6px 圆点配文字' : '文字徽章，同色底 11% 不透明度',
  }
  switch (key) {
    case 'trend': return {
      instruction: '只做一张按日阅读的趋势图。左上放指标名，右上用图例开关切换上期走势。两期共用从零起的纵轴，分四等份。',
      feedback: '悬停或用方向键逐日读数，竖线对准数据点，浮层列出日期与数值。点击或回车锁定，再选一次取消。',
      colors: { ...trace, ...surface },
      specs: chart,
    }
    case 'channels': return {
      instruction: '用分段环图展示各类占比，弧长按数值分配。圆心默认显示最大项名称与百分比。图例依次列色块、名称、数值和占比，窄屏放在环图下方。',
      feedback: '指向扇区或聚焦图例时更新圆心，其余色段降至 42% 不透明度。点选锁定，再点还原，分母始终是总量。',
      colors: { ...series, ...surface },
      specs: { 外半径: '82 单位', 环宽: `${c.ringWidth} 单位`, 分段圆角: '3 单位', 外圈刻度: '72 格，每 6 格一长线', ...panel },
    }
    case 'metrics': return {
      instruction: '把四项指标排成一行，小屏改为两列。每张卡按名称、当前值、较上期变化排列，右下角放无坐标轴的微型折线。',
      feedback: '涨跌同时用方向箭头和颜色表示。整张卡可选，选中后边框和底色着色，下方趋势图同步换成对应指标。',
      colors: {
        ...series, 上升: t.up, 下降: t.down, 选中底色: mix(c.accent, t.panel, 5), 选中边框: mix(c.accent, t.line, 50), ...surface,
      },
      specs: { 主数字: `${display}，最大 ${c.metricSize}px`, 微图线宽: `${c.sparkWidth}px`, 微图填充: '24% 渐隐至透明', ...panel },
    }
    case 'orders': return {
      instruction: '只做明细表。表头上方放结果数、搜索框和状态筛选。编号靠左，数值右对齐，状态配文字。窄屏把每条记录重排成多行。',
      feedback: '日期和数值可切换升降序，排序后回到第一页。悬停高亮整行，点击打开详情；没有匹配时提供清除筛选入口。',
      colors: { 操作: c.accent, 浅底: t.soft, 悬停行: mix(c.accent, t.panel, 6), ...states, ...surface },
      specs: { ...rows, 每页: '4 条', ...panel },
    }
    case 'navigation': return {
      instruction: '左侧导航分两组：上方用图标加文字定位页面区段，下方用色点加名称筛选类别。窄屏把导航移到内容上方，每组入口排成两列。',
      feedback: '当前位置持续高亮。筛选组可折叠，已选项末尾显示取消标记，再次点选恢复全部。收起分组不清除筛选。',
      colors: {
        侧栏: t.rail, 分隔线: t.line, 导航文字: mix(t.ink, t.muted, 55), 组名: t.muted,
        选中文字: mix(c.accent, t.ink, 80), 选中底色: mix(c.accent, t.rail, 10), ...series,
      },
      specs: { 展开宽度: `${c.navWidth}px`, 图标: '17px', 色点: '7px', 选中圆角: `${Math.min(10, 6 * c.radius / 10)}px`, 信息密度: panel.信息密度, 基础字号: panel.基础字号 },
    }
    case 'drawer': return {
      instruction: '把详情抽屉放在列表右侧，窄屏移到列表下方。顶部放标题和关闭按钮，下面并排放编号和状态。字段名在左、值在右，虚线下突出最终结果。',
      feedback: '选中一行就地更新详情，不挡住其他记录。再次点选或按 Esc 关闭，焦点回到原记录。',
      colors: { 结果: c.accent, ...states, 列表底色: t.soft, 面板: t.panel, 分隔线: t.line, 主文字: t.ink, 辅助文字: t.muted },
      specs: {
        宽度: '宽屏占 56%，最多 420px', 关闭热区: '44px', 状态: rows.状态,
        基础字号: panel.基础字号, 结果字号: `${2 * c.fontSize}px`,
      },
    }
    case 'palette': return {
      instruction: '为现有图表换一套配色，保留原有内容和结构。用主线色突出当前数据，参照数据用对比线色，网格退到背景。',
      feedback: '指向数据点时，标记沿用所属曲线的颜色。浮层用提示底色，数值用主文字色，刻度用辅助文字色。',
      colors: { ...trace, ...surface },
      specs: { 面积填充: chart.填充, 上期对比: comparison, 定位线: '主线色，60% 不透明度', 光圈: '主线色，19% 不透明度' },
    }
    case 'linkage': return {
      instruction: '把趋势图放在明细表上方。悬停只读数，点击或按回车选中一天，表格仅列当天记录并显示日期标签与匹配条数。',
      feedback: '不要缩短上方时间轴。切换日期时明细回到第一页；再选同一天或关闭日期标签，恢复整个时段。',
      colors: { ...trace, 日期标签: c.accent, ...surface },
      specs: { ...chart, ...rows, 每页: '3 条', 明细圆角: panel.面板圆角, 信息密度: panel.信息密度 },
    }
    default: throw new Error('无对应的图表参考')
  }
}
