import { useEffect, useState } from 'react'
import type { ProjectLinks } from '../projects/routes'

export function StudioLink({ href }: { href: string }) {
  return (
    <a className="ps-studio-link" href={href}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M2 6h4m4 0h8M2 14h8m4 0h4" /><circle cx="8" cy="6" r="2" /><circle cx="12" cy="14" r="2" />
      </svg>
      工作台
    </a>
  )
}

function isFullscreen() {
  return document.fullscreenElement === document.documentElement
}

export default function PreviewDock({ links }: { links: ProjectLinks }) {
  const [mode, setMode] = useState<'normal' | 'fullscreen' | 'focus'>('normal')
  const [exitFailed, setExitFailed] = useState(false)

  useEffect(() => {
    const sync = () => {
      setMode(isFullscreen() ? 'fullscreen' : 'normal')
      setExitFailed(false)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      if (isFullscreen()) void document.exitFullscreen().catch(() => undefined)
    }
  }, [])

  async function enter() {
    if (document.fullscreenEnabled === false || !document.documentElement.requestFullscreen || !document.exitFullscreen) {
      setMode('focus')
      return
    }
    try {
      await document.documentElement.requestFullscreen()
      // A history change can unmount the dock while the permission request is pending.
      if (location.hash !== links.preview && isFullscreen()) await document.exitFullscreen()
    } catch {
      setMode('focus')
    }
  }

  async function exit() {
    if (!isFullscreen()) {
      setMode('normal')
      return
    }
    try {
      await document.exitFullscreen()
    } catch {
      setExitFailed(isFullscreen())
    }
  }

  const collapsed = mode !== 'normal'
  useEffect(() => {
    if (!collapsed) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) void exit()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [collapsed])

  const label = mode === 'focus' ? '退出专注预览' : collapsed ? '退出全屏' : '全屏'
  return (
    <nav className={`ps-dock${collapsed ? ' ps-dock-mini' : ''}`} aria-label="切换视图">
      {!collapsed && <a href={links.map} aria-label="返回爆炸图">← 爆炸图</a>}
      {!collapsed && <StudioLink href={links.studio} />}
      <button type="button" aria-label={label} title={collapsed ? `${label} (Esc)` : label} onClick={collapsed ? exit : enter}>
        <svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" fill="none" aria-hidden="true">
          <path d={collapsed ? 'M2 7h5V2m6 0v5h5M2 13h5v5m6 0v-5h5' : 'M7 2H2v5m16 0V2h-5M2 13v5h5m6 0h5v-5'} />
        </svg>
        {!collapsed && label}
      </button>
      {mode === 'focus' && <span className="ps-dock-note" role="status">浏览器未开启全屏，已切换为专注预览。</span>}
      {exitFailed && <span className="ps-dock-note" role="alert">请按 Esc 退出全屏。</span>}
    </nav>
  )
}
