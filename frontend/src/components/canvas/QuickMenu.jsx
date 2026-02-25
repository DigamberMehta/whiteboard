import React, { useState, useRef, useEffect } from 'react'
import { TOOLS, PEN_STYLES, ERASER_TYPES, COLORS } from '../../constants/tools'
import {
  Pen, Eraser, Palette, Shapes,
  Brush, Highlighter, PenTool, ScanLine, MoreHorizontal,
  Square, Circle, Triangle, Minus, MoveUpRight,
  ChevronRight, X, Check
} from 'lucide-react'

const PEN_OPTIONS = [
  { id: PEN_STYLES.NORMAL,      label: 'Normal',      Icon: Pen },
  { id: PEN_STYLES.MARKER,      label: 'Marker',      Icon: Brush },
  { id: PEN_STYLES.HIGHLIGHTER, label: 'Highlighter', Icon: Highlighter },
  { id: PEN_STYLES.CALLIGRAPHY, label: 'Calligraphy', Icon: PenTool },
  { id: PEN_STYLES.DASHED,      label: 'Dashed',      Icon: ScanLine },
  { id: PEN_STYLES.DOTTED,      label: 'Dotted',      Icon: MoreHorizontal },
]

const ERASER_OPTIONS = [
  { id: ERASER_TYPES.STROKE,    label: 'Stroke Eraser',    desc: 'Remove entire strokes' },
  { id: ERASER_TYPES.PRECISION, label: 'Precision Eraser',  desc: 'Erase pixel-level' },
]

const SHAPE_OPTIONS = [
  { id: TOOLS.LINE,     label: 'Line',       Icon: Minus },
  { id: TOOLS.RECT,     label: 'Rectangle',  Icon: Square },
  { id: TOOLS.CIRCLE,   label: 'Ellipse',    Icon: Circle },
  { id: TOOLS.TRIANGLE, label: 'Triangle',   Icon: Triangle },
  { id: TOOLS.ARROW,    label: 'Arrow',      Icon: MoveUpRight },
]

const QUICK_COLORS = [
  '#ffffff', '#0f172a', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#06b6d4', '#6366f1', '#a855f7', '#ec4899',
]

export default function QuickMenu({ position, settings, onUpdate, onClose }) {
  const [submenu, setSubmenu] = useState(null) // 'pen' | 'eraser' | 'colors' | 'shapes'
  const menuRef = useRef(null)

  // Close on outside click or Escape
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) onClose()
    }
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  // Clamp so menu stays in viewport
  const menuW = submenu ? 340 : 220
  const menuH = submenu ? 360 : 260
  const x = Math.min(position.x, window.innerWidth  - menuW - 16)
  const y = Math.min(position.y, window.innerHeight - menuH - 16)

  return (
    <div
      ref={menuRef}
      className={`fixed z-[9999] bg-white/82 dark:bg-slate-900/88 backdrop-blur-[28px] backdrop-saturate-[1.6] pointer-events-auto
        border border-slate-400/25 dark:border-white/8
        shadow-[0_8px_32px_rgba(0,0,0,0.1),0_2px_8px_rgba(0,0,0,0.06),inset_0_0.5px_0_rgba(255,255,255,0.5)]
        dark:shadow-[0_8px_32px_rgba(0,0,0,0.4),0_2px_8px_rgba(0,0,0,0.2),inset_0_0.5px_0_rgba(255,255,255,0.06)]
        animate-[qmFadeIn_0.18s_cubic-bezier(0.23,1,0.32,1)] overflow-hidden
        ${!submenu ? 'rounded-full px-1.5 py-1.5 flex items-center gap-1.5' : 'rounded-2xl min-w-[200px]'}`}
      style={{ left: x, top: y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* ── Header ── */}
      {submenu && (
        <div className="flex items-center justify-between px-3 pt-2 pb-1.5 border-b border-slate-400/15 dark:border-white/6">
          <button
            className="flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-transparent border-none cursor-pointer px-1.5 py-0.5 rounded-md hover:bg-blue-500/8 transition-all"
            onClick={() => setSubmenu(null)}
          >
            <ChevronRight size={10} className="rotate-180" />
            <span>Back</span>
          </button>
          <button
            className="w-[20px] h-[20px] rounded-lg border-none bg-transparent flex items-center justify-center text-slate-400 cursor-pointer transition-all hover:bg-red-500/10 hover:text-red-500"
            onClick={onClose}
          >
            <X size={10} />
          </button>
        </div>
      )}

      {/* ── Main Row ── */}
      {!submenu && (
        <>
          <QuickBtn
            Icon={Pen} tooltip="Pen"
            active={settings.tool === TOOLS.PEN}
            onClick={() => { onUpdate({ tool: TOOLS.PEN }); setSubmenu('pen') }}
          />
          <QuickBtn
            Icon={Eraser} tooltip="Eraser"
            active={settings.tool === TOOLS.ERASER}
            onClick={() => { onUpdate({ tool: TOOLS.ERASER }); setSubmenu('eraser') }}
          />
          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700" />
          <QuickBtn
            Icon={Palette} tooltip="Colors"
            swatch={settings.strokeColor}
            onClick={() => setSubmenu('colors')}
          />
          <QuickBtn
            Icon={Shapes} tooltip="Shapes"
            active={[TOOLS.LINE, TOOLS.RECT, TOOLS.CIRCLE, TOOLS.TRIANGLE, TOOLS.ARROW].includes(settings.tool)}
            onClick={() => setSubmenu('shapes')}
          />
        </>
      )}

      {/* ── Pen Submenu ── */}
      {submenu === 'pen' && (
        <SubPanel label="Pen Style">
          {PEN_OPTIONS.map(({ id, label, Icon }) => (
            <SubItem
              key={id}
              Icon={Icon} label={label}
              active={settings.penStyle === id}
              onClick={() => { onUpdate({ tool: TOOLS.PEN, penStyle: id }); onClose() }}
            />
          ))}
        </SubPanel>
      )}

      {/* ── Eraser Submenu ── */}
      {submenu === 'eraser' && (
        <SubPanel label="Eraser Type">
          {ERASER_OPTIONS.map(({ id, label, desc }) => (
            <SubItem
              key={id}
              Icon={Eraser} label={label} desc={desc}
              active={settings.eraserType === id}
              onClick={() => { onUpdate({ tool: TOOLS.ERASER, eraserType: id }); onClose() }}
            />
          ))}
          <div className="mt-3">
            <div className="text-[9.5px] font-bold uppercase tracking-widest text-slate-400 px-1 mb-1.5">Eraser Size</div>
            <div className="flex items-center gap-2 px-1">
              <input
                type="range" min={1} max={40}
                value={settings.strokeWidth}
                onChange={(e) => onUpdate({ strokeWidth: Number(e.target.value) })}
                className="flex-1 accent-blue-600"
              />
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 min-w-[36px] text-right">
                {settings.strokeWidth}px
              </span>
            </div>
          </div>
        </SubPanel>
      )}

      {/* ── Colors Submenu ── */}
      {submenu === 'colors' && (
        <SubPanel label="Quick Colors">
          <div className="grid grid-cols-5 gap-1.5 pb-3">
            {QUICK_COLORS.map((c) => (
              <ColorSwatch
                key={c} color={c}
                selected={settings.strokeColor === c}
                onClick={() => { onUpdate({ strokeColor: c }); onClose() }}
              />
            ))}
          </div>
          <div className="text-[9.5px] font-bold uppercase tracking-widest text-slate-400 px-1 mb-1.5 mt-1">All Colors</div>
          <div className="grid grid-cols-5 gap-1.5 pb-2">
            {COLORS.map((c) => (
              <ColorSwatch
                key={c} color={c}
                selected={settings.strokeColor === c}
                onClick={() => { onUpdate({ strokeColor: c }); onClose() }}
              />
            ))}
          </div>
          {/* Custom color */}
          <div className="mt-2.5 pt-2 border-t border-slate-400/15 dark:border-white/6">
            <label className="flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer relative">
              <div
                className="w-7 h-7 rounded-full border-2 border-blue-600 shadow-[0_0_0_2px_rgba(37,99,235,0.3)]"
                style={{ background: settings.strokeColor }}
              />
              <span>Custom Color</span>
              <input
                type="color"
                value={settings.strokeColor}
                onChange={(e) => onUpdate({ strokeColor: e.target.value })}
                className="absolute opacity-0 w-0 h-0"
              />
            </label>
          </div>
        </SubPanel>
      )}

      {/* ── Shapes Submenu ── */}
      {submenu === 'shapes' && (
        <SubPanel label="Choose Shape">
          {SHAPE_OPTIONS.map(({ id, label, Icon }) => (
            <SubItem
              key={id}
              Icon={Icon} label={label}
              active={settings.tool === id}
              onClick={() => { onUpdate({ tool: id }); onClose() }}
            />
          ))}
        </SubPanel>
      )}
    </div>
  )
}

/* ── Sub-components ── */

function QuickBtn({ Icon, tooltip, active, onClick, swatch }) {
  return (
    <button
      className={`relative flex items-center justify-center w-[38px] h-[38px] rounded-full border-[1.5px] cursor-pointer transition-all duration-150 group shrink-0
        ${active
          ? 'bg-blue-500/10 dark:bg-blue-500/15 border-blue-500/35 dark:border-blue-500/40 text-blue-600'
          : 'bg-transparent border-transparent hover:bg-slate-100/60 dark:hover:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:text-blue-500 hover:scale-110 active:scale-95'
        }`}
      onClick={onClick}
      title={tooltip}
    >
      {swatch ? (
        <div className="w-[18px] h-[18px] rounded-full border-2 border-white/40 shadow-sm transition-transform group-hover:scale-110" style={{ background: swatch }} />
      ) : (
        <Icon size={18} strokeWidth={active ? 2.5 : 2} />
      )}
    </button>
  )
}

function SubPanel({ label, children }) {
  return (
    <div className="px-3 pt-2.5 pb-3.5 animate-[qmSubIn_0.14s_ease-out]">
      <div className="text-[9.5px] font-bold uppercase tracking-widest text-slate-400 px-1 mb-1.5">{label}</div>
      <div className="flex flex-col gap-0.5">
        {children}
      </div>
    </div>
  )
}

function SubItem({ Icon, label, desc, active, onClick }) {
  return (
    <button
      className={`flex items-center gap-2.5 w-full px-2.5 py-2 rounded-[11px] border-[1.5px] text-left text-xs font-medium cursor-pointer transition-all
        ${active
          ? 'bg-blue-500/8 dark:bg-blue-500/12 border-blue-500/25 dark:border-blue-500/30 text-blue-600 dark:text-blue-400'
          : 'bg-transparent border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-white/[0.04] hover:border-slate-300/15 dark:hover:border-white/[0.06]'
        }`}
      onClick={onClick}
    >
      <div className={`w-[30px] h-[30px] rounded-lg flex items-center justify-center shrink-0 transition-all
        ${active
          ? 'bg-gradient-to-br from-blue-700 to-blue-500 text-white shadow-md shadow-blue-600/30'
          : 'bg-slate-100/70 dark:bg-white/5 text-slate-500 dark:text-slate-400'
        }`}
      >
        <Icon size={15} />
      </div>
      <div className="flex flex-col">
        <span>{label}</span>
        {desc && <span className="text-[10px] text-slate-400 mt-0.5">{desc}</span>}
      </div>
      {active && <Check size={14} className="ml-auto text-blue-600 dark:text-blue-400 shrink-0" strokeWidth={3} />}
    </button>
  )
}

function ColorSwatch({ color, selected, onClick }) {
  return (
    <button
      className={`w-7 h-7 rounded-full border-[2.5px] cursor-pointer transition-all shadow-sm justify-self-center
        ${selected
          ? 'border-blue-600 shadow-[0_0_0_2px_rgba(37,99,235,0.3)] scale-110'
          : 'border-transparent hover:scale-115 hover:shadow-md'
        }`}
      style={{ background: color }}
      onClick={onClick}
    />
  )
}
