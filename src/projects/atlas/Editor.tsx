import { useLayoutEffect, useRef, useState, type Dispatch } from 'react'
import { ArrowUpRight, Check, ChevronDown, TextQuote } from 'lucide-react'
import { isHexColor } from '../../prompt-engine'
import { choices, dials, presets, type AtlasConfig, type AtlasTarget } from './model'
import { diff, instruction, MAX_PROSE, parts, sectionTitle, targets, type Design, type Section } from './prompts'
import type { Action, State } from './history'
import { Branch } from './Sample'
import { PromptSheet } from './PromptSheet'

type Send = Dispatch<Action>
export type Tab = 'local' | 'global' | 'diff'
interface EditorProps {
  state: State
  send: Send
  tab: Tab
  setTab: (tab: Tab) => void
  focus: (section: Section) => void
  saved: boolean
  base?: Design
}

function Dial({ id, config, send }: { id: keyof typeof dials; config: AtlasConfig; send: Send }) {
  const drag = useRef<symbol | undefined>(undefined)
  const [label, min, max, unit] = dials[id]
  const value = config[id] ?? config.radius
  return (
    <div className="atw-dial">
      <span>{label}</span>
      <input aria-label={label} aria-valuetext={`${value} ${unit}`} type="range" min={min} max={max} step={1}
        disabled={config[id] === null} value={value}
        onPointerDown={() => { drag.current = Symbol() }} onLostPointerCapture={() => { drag.current = undefined }}
        onBlur={() => { drag.current = undefined }}
        onChange={e => send({ type: 'change', patch: { [id]: e.target.valueAsNumber }, group: drag.current })} />
      <output>{value}<small>{unit}</small></output>
    </div>
  )
}

function Color({ config, send, id }: { config: AtlasConfig; send: Send; id: 'accent' | 'trendAccent' }) {
  const group = useRef<symbol | undefined>(undefined)
  const [draft, setDraft] = useState<string | null>(null)
  const value = config[id] ?? config.accent
  const label = id === 'accent' ? '全局主色' : '趋势主色'
  const change = (hex: string) => {
    if (!isHexColor(hex)) return setDraft(hex)
    send({ type: 'change', patch: { [id]: hex }, group: group.current })
    setDraft(null)
  }
  return (
    <div className="atw-color" onFocus={() => { group.current = Symbol() }}>
      <span>{label}</span>
      <input type="color" aria-label={`选取${label}`} value={value} disabled={config[id] === null} onChange={e => change(e.target.value)} />
      <input type="text" aria-label={`${label}十六进制`} disabled={config[id] === null} value={draft ?? value} spellCheck={false}
        aria-invalid={draft !== null} maxLength={7} onChange={e => change(e.target.value)} onBlur={() => setDraft(null)} />
      {draft !== null && <small role="alert">请输入 # 和六位十六进制色值。</small>}
    </div>
  )
}

function Switch({ label, active, toggle }: { label: string; active: boolean; toggle: () => void }) {
  return (
    <button type="button" className="atw-switch" role="switch" aria-label={label} aria-checked={active} onClick={toggle}>
      {label}<i aria-hidden="true" />
    </button>
  )
}

const strokes: Record<string, string> = {
  smooth: 'M2 13 C9 13 9 3 16 3 S22 10 30 10', linear: 'M2 13 16 3 30 10', step: 'M2 13 H12 V3 H22 V10 H30',
  solid: 'M2 8 H30', dashed: 'M2 8 H7 M10 8 H15 M18 8 H23 M26 8 H30', off: 'M11 13 21 3',
}

function Controls({ section, config, send }: { section: Section; config: AtlasConfig; send: Send }) {
  const dial = (id: keyof typeof dials) => <Dial id={id} config={config} send={send} />
  const options = (id: keyof typeof choices, label: string) => (
    <div className="atw-choices">
      <span>{label}</span>
      <div role="group" aria-label={label} className="atw-options">
        {Object.entries(choices[id]).map(([value, name]) => (
          <button type="button" key={value} aria-pressed={value === config[id]}
            onClick={() => send({ type: 'change', patch: { [id]: value } })}>
            {strokes[value] && <svg aria-hidden="true" viewBox="0 0 32 16" width="28" height="14" fill="none" stroke="currentColor">
              <path d={strokes[value]} />
            </svg>}
            {name}
          </button>
        ))}
      </div>
    </div>
  )
  switch (section) {
    case 'global': return (
      <>
        <h3>风格预设</h3>
        <div className="atw-presets">
          {Object.values(presets).map(({ name, description, settings }) => (
            <button type="button" key={name} title={description} aria-pressed={settings.theme === config.theme}
              onClick={() => send({ type: 'change', patch: settings })}>
              <span aria-hidden="true" data-swatch={settings.theme} style={{ color: settings.accent }}>Aa<i /></span>
              {name}
            </button>
          ))}
        </div>
        <small>预设重设全局参数，保留局部设置。</small>
        <Color id="accent" config={config} send={send} />
        {dial('radius')}{options('density', '信息密度')}{dial('headingSize')}{dial('fontSize')}
      </>
    )
    case 'navigation': return dial('navWidth')
    case 'metrics': return dial('metricSize')
    case 'sparkline': return dial('sparkWidth')
    case 'trend': return (
      <>
        <small>未单独设置的属性跟随全局样式。</small>
        <Switch label="单独设置趋势主色" active={config.trendAccent !== null}
          toggle={() => send({ type: 'change', patch: { trendAccent: config.trendAccent === null ? config.accent : null } })} />
        <Color id="trendAccent" config={config} send={send} />
        <Switch label="单独设置趋势圆角" active={config.trendRadius !== null}
          toggle={() => send({ type: 'change', patch: { trendRadius: config.trendRadius === null ? config.radius : null } })} />
        {dial('trendRadius')}
      </>
    )
    case 'curve': return <>{options('curve', '连接方式')}{dial('lineWidth')}{dial('fill')}</>
    case 'grid': return (
      <>{options('grid', '网格线')}<Switch label="上期对比线" active={config.compare}
        toggle={() => send({ type: 'change', patch: { compare: !config.compare } })} /></>
    )
    case 'channels': case 'ring': return dial('ringWidth')
    case 'orders': return <Switch label="隔行底色" active={config.striped}
      toggle={() => send({ type: 'change', patch: { striped: !config.striped } })} />
    case 'row': return dial('rowHeight')
    case 'status': return options('status', '状态样式')
  }
}

function Wording({ design, id, send }: { design: Design; id: AtlasTarget; send: Send }) {
  const [open, setOpen] = useState(false)
  const group = useRef<symbol | undefined>(undefined)
  const edit = design.edits[id]
  const { title, prose } = parts[id]
  const restore = () => send({ type: 'edit', id, prose })
  return (
    <div className="atw-wording">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '完成修正' : '修正提示词'}</button>
      {edit !== undefined && <button type="button" onClick={restore}>还原自动文案</button>}
      {open && (
        <textarea rows={3} aria-label={`修正${title}提示词`} maxLength={MAX_PROSE} value={edit ?? prose}
          onFocus={() => { group.current = Symbol() }} onBlur={() => { if (!edit?.trim()) restore() }}
          onChange={e => send({ type: 'edit', id, prose: e.target.value, group: group.current })} />
      )}
      {(open || edit !== undefined) && <small>只修正提示词，不改变看板。参数随设置更新。</small>}
    </div>
  )
}

export function Editor({ state, send, tab, setTab, focus, base, saved }: EditorProps) {
  const { selected, present } = state
  const changes = base ? diff(base, present) : []
  const section = tab === 'global' ? 'global' : selected
  const scroll = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const fields = scroll.current!
    fields.scrollTop = 0
    // On short screens the whole inspector scrolls underneath sticky tabs.
    fields.parentElement!.scrollTop = 0
  }, [selected, tab])
  return (
    <aside className="atw-editor" aria-label="参数检查器">
      <div className="atw-tabs">
        <button type="button" aria-pressed={tab === 'local'} onClick={() => setTab('local')}>局部参数</button>
        <button type="button" aria-pressed={tab === 'global'} onClick={() => setTab('global')}>全局样式</button>
        {base && <button type="button" aria-pressed={tab === 'diff'} onClick={() => setTab('diff')}>提示词差异 {changes.length}</button>}
      </div>
      <div className="atw-fields" ref={scroll}>
        {tab === 'diff' ? (
          <div className="atw-diff">
            <small>{changes.length ? '仅列出不同段落。点选标题，定位到对应参数。' : '两个版本的提示词相同。'}</small>
            {changes.map(({ id, before, after }) => (
              <section key={id}>
                <button type="button" aria-label={`定位：${id === 'global' ? '全局样式' : parts[id].title}`} onClick={() => focus(id)}>
                  {sectionTitle(id)}<ArrowUpRight size={14} />
                </button>
                <del><b>对照</b>{before}</del><ins><b>当前</b>{after}</ins>
              </section>
            ))}
          </div>
        ) : (
          <>
            {tab === 'local' && (
              <div className="atw-selection">
                <label>
                  <select aria-label="当前元素" value={selected} onChange={e => focus(e.target.value as AtlasTarget)}>
                    {targets.map(id => <option key={id} value={id}>{parts[id].parent && '　'}{sectionTitle(id)}</option>)}
                  </select>
                  <ChevronDown size={16} />
                </label>
                <Branch selected={selected} onSelect={focus} />
              </div>
            )}
            <section className="atw-controls" key={section}><Controls section={section} config={present.config} send={send} /></section>
            <section className="atw-words">
              <h3><TextQuote size={16} />实时提示词</h3>
              <p aria-live="polite">{instruction(present, section)}</p>
              {tab === 'local' && <Wording key={selected} id={selected} design={present} send={send} />}
            </section>
          </>
        )}
      </div>
      <footer><PromptSheet design={present} selected={tab === 'diff' ? null : section} />{saved && <small><Check size={14} />已存至此浏览器</small>}</footer>
      {!saved && <small role="status">无法保存至此浏览器，刷新后更改可能丢失。</small>}
    </aside>
  )
}
