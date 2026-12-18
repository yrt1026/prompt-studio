import { contrastColor } from '../contrast'
import type { PresetId, StudioConfig } from '../prompt-engine'
import type { Brief, RefKey } from './catalog'

// Page colors and the independent material ramp in product-preview.css.
const themes = {
  neutral: {
    paper: '#f7f8f3', text: '#1e2c25', secondary: '#56635b', rule: '#d9dfd6',
    plate: '#c4d3c3', light: '#f2f5e9', glint: '#f8fff1', pearl: '#c1d0bb', enamel: '#849e8b',
    shade: '#42594f', ink: '#1a3029', shadow: '#283b31', caption: '#24372a',
  },
  editorial: {
    paper: '#f9f1e6', text: '#392820', secondary: '#73584b', rule: '#e4d4c5',
    plate: '#e5bca4', light: '#fff0de', glint: '#ffecda', pearl: '#f1b294', enamel: '#c77657',
    shade: '#84412e', ink: '#46211b', shadow: '#61230b', caption: '#522515',
  },
  technical: {
    paper: '#131615', text: '#f0f3ee', secondary: '#aeb6ae', rule: '#363c38',
    plate: '#2e3534', light: '#747e7d', glint: '#c5cfce', pearl: '#707b78', enamel: '#383f40',
    shade: '#141919', ink: '#050808', shadow: '#010504', caption: '#f3f7f3',
  },
}

export function formaBrief(key: RefKey, preset: PresetId, c: StudioConfig, finish = preset): Brief {
  const t = themes[preset]
  const art = themes[finish]
  const type = { sans: '现代无衬线', editorial: '人文衬线（宋体）', technical: '技术等宽' }[c.typography]
  const align = { left: '左对齐', center: '居中', right: '右对齐' }[c.heroAlignment]
  const density = { compact: '紧凑', comfortable: '舒展', airy: '宽松' }[c.density]
  const scale = { compact: .75, comfortable: 1, airy: 1.23 }[c.density]
  const weight = { sans: 650, editorial: 600, technical: 700 }[c.typography]
  const shadow = { none: '无投影', soft: '柔和，落影不透明度 48%', deep: '深影，落影不透明度 98%' }[c.shadow]
  const typography = {
    文案: align, 标题字形: `${type}，字重 ${weight}`, 标题上限: `${c.titleSize}px`, 正文上限: `${c.bodySize}px`,
    留白: `${density}，间距 × ${scale}`,
  }
  const text = { 纸面: t.paper, 标题: t.text, 强调: c.primaryColor, 正文: t.secondary }
  const radius = `${c.cornerRadius}px`
  const onAccent = contrastColor(c.primaryColor)
  switch (key) {
    case 'hero': return {
      instruction: '只设计首屏。左栏从上到下放短引题、两行标题、一段说明和一个主按钮。标题第二行与按钮底色呼应。右栏放完整主图，两栏垂直居中。',
      feedback: '主按钮打开补充说明。窄屏先文后图，文字与按钮保持同一对齐方式，图片等比缩放，主体不裁切。',
      colors: { ...text, 按钮文字: onAccent, 图底: art.plate, 主体: art.enamel },
      specs: { 文图列宽比: '1 : 1.035', ...typography, 图与按钮圆角: radius, 投影: shadow },
    }
    case 'visual': return {
      instruction: '只借用主图的布光和材质。把自己的主体放在画面中部，背景由左上亮区向外渐隐。受光边缘留一条细高光，背光侧逐渐加深。',
      feedback: '底部放色名与圆形色样。切换时同步更新背景、主体明暗和色名，用外圈标明当前色，构图保持不动。',
      colors: { 图底: art.plate, 环境光: art.light, 高光: art.glint, 亮面: art.pearl, 主体: art.enamel, 暗面: art.shade, 深边: art.ink, 落影: art.shadow, 图注: art.caption },
      specs: { 宽高比: '640 : 550', 光源中心: '横向 26%，纵向 17%', 图框圆角: radius, 投影: shadow },
    }
    case 'content': return {
      instruction: '只排标题和正文。用一行小字交代主题，标题按语义分两行，第二行用强调色，不斜排。下方用一小段说明补充事实。',
      feedback: '窄屏先缩小标题，再按语义换行，避免标点单独成行。正文保持易读，不给静态文字加点击效果。',
      colors: text,
      specs: {
        ...typography, 标题行高: '1.27 倍', 标题字距: '−0.035em', 正文行高: '1.85 倍，窄屏 1.75 倍',
        正文行宽: '宽屏最多 23.5em，且不超过栏宽；窄屏（容器宽 ≤ 599px）上限改为栏宽的 100%',
      },
    }
    case 'action': return {
      instruction: '只做一个实心主按钮。用动词和对象说清下一步，文字右侧配同色细箭头。悬停稍微提亮，键盘聚焦时显示外轮廓。',
      feedback: '按下后打开分组说明框，切换主题只换正文。按 Esc 或点击遮罩关闭，焦点回到按钮。',
      colors: { 按钮底色: c.primaryColor, 文字与箭头: onAccent, 页面: t.paper, 焦点轮廓: t.text },
      specs: { 圆角: radius, 字号: '14–16px', 最小高度: '44px', 左右内距: '各 1.55em', 箭头间距: '1.65em' },
    }
    case 'details': return {
      instruction: '把三个同等重要的要点排成一条，等宽分栏，用细竖线分隔。每栏左侧是线描图标，右侧是一行短标题和一句补充说明。',
      feedback: '窄屏保留三栏，把图标移到标题上方，省略说明。标题要能独立表达要点，不把静态内容做成按钮。',
      colors: { 图标: c.primaryColor, 纸面: t.paper, 标题: t.text, 说明: t.secondary, 分隔线: t.rule },
      specs: {
        标题字形: `${type}，字重 ${c.typography === 'technical' ? 700 : 600}`, 标题上限: '21px', 说明上限: '14px',
        图标宽度: '最大 48px', 分隔线: '1px', 留白: density,
        独立展示: `上下各留容器宽的 ${8 * scale}%（${46 * scale}–${96 * scale}px）`,
        嵌入页面: `宽屏上下各留容器宽的 ${3 * scale}%（最多 ${45 * scale}px）`,
      },
    }
    default: throw new Error('无对应的图文参考')
  }
}
