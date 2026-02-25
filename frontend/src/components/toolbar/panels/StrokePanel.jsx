import React from 'react'
import { TOOLS, PEN_STYLES } from '../../../constants/tools'
import { Pen, Brush, Highlighter, PenTool, ScanLine, MoreHorizontal } from 'lucide-react'

const PEN_STYLES_LIST = [
  { id: PEN_STYLES.NORMAL,      label: 'Normal',      desc: 'Smooth ballpoint', icon: Pen },
  { id: PEN_STYLES.MARKER,      label: 'Marker',      desc: 'Bold, square cap', icon: Brush },
  { id: PEN_STYLES.HIGHLIGHTER, label: 'Highlighter', desc: 'Semi-transparent', icon: Highlighter },
  { id: PEN_STYLES.CALLIGRAPHY, label: 'Calligraphy', desc: 'Flat nib effect', icon: PenTool },
  { id: PEN_STYLES.DASHED,      label: 'Dashed',      desc: 'Dash-gap pattern', icon: ScanLine },
  { id: PEN_STYLES.DOTTED,      label: 'Dotted',      desc: 'Dot-gap pattern', icon: MoreHorizontal },
]

export default function StrokePanel({ settings, onUpdate, activeTool }) {
  const isPen = activeTool === TOOLS.PEN

  return (
    <div className="flex flex-col gap-4">
      {/* Pen Style */}
      {isPen && (
        <Section label="Pen Style">
          <div className="flex flex-col gap-1">
            {PEN_STYLES_LIST.map(({ id, label, desc, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onUpdate({ penStyle: id })}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border text-left w-full transition-all cursor-pointer
                  ${settings.penStyle === id
                    ? 'border-accent bg-accent-subtle'
                    : 'border-border hover:bg-surface-hover'
                  }`}
              >
                <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${settings.penStyle === id ? 'bg-accent text-white shadow-sm' : 'bg-surface border border-border text-txt-muted'}`}>
                  <Icon size={16} />
                </div>
                <div>
                  <div className={`text-xs font-medium ${settings.penStyle === id ? 'text-accent' : 'text-txt'}`}>{label}</div>
                  <div className="text-[10px] text-txt-muted mt-0.5">{desc}</div>
                </div>
                {settings.penStyle === id && <CheckIcon />}
              </button>
            ))}
          </div>
        </Section>
      )}

      {/* Width */}
      <Section label="Stroke Width">
        <div className="flex items-center gap-2.5">
          <input type="range" min={1} max={40} value={settings.strokeWidth} onChange={e => onUpdate({ strokeWidth: Number(e.target.value) })} className="flex-1" />
          <div className="min-w-9 h-7 border border-border rounded-md flex items-center justify-center bg-surface">
            <span className="text-[11px] text-txt-secondary font-mono">{settings.strokeWidth}</span>
          </div>
        </div>
        {/* Preview line */}
        <div className="mt-2 h-8 flex items-center px-1">
          <div className="flex-1 rounded-full" style={{ height: Math.min(settings.strokeWidth, 28), background: settings.strokeColor, opacity: settings.opacity }} />
        </div>
        {/* Presets */}
        <div className="flex gap-1.5 mt-1">
          {[1, 2, 4, 6, 10, 16, 24].map(w => (
            <button
              key={w} title={`${w}px`}
              onClick={() => onUpdate({ strokeWidth: w })}
              className={`w-8 h-8 rounded-md border flex items-center justify-center transition-all cursor-pointer
                ${settings.strokeWidth === w ? 'border-accent bg-accent-subtle' : 'border-border hover:border-accent/40 hover:bg-accent-subtle'}`}
            >
              <div className="rounded-full" style={{
                width: Math.min(w * 1.4, 18), height: Math.min(w * 1.4, 18),
                background: settings.strokeWidth === w ? 'var(--color-accent)' : 'var(--color-txt-muted)',
              }} />
            </button>
          ))}
        </div>
      </Section>

      {/* Opacity */}
      <Section label="Opacity">
        <div className="flex items-center gap-2.5">
          <input type="range" min={5} max={100} value={Math.round(settings.opacity * 100)} onChange={e => onUpdate({ opacity: Number(e.target.value) / 100 })} className="flex-1" />
          <div className="min-w-9 h-7 border border-border rounded-md flex items-center justify-center bg-surface">
            <span className="text-[11px] text-txt-secondary font-mono">{Math.round(settings.opacity * 100)}%</span>
          </div>
        </div>
      </Section>
    </div>
  )
}


function Section({ label, children }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1 mb-1.5">{label}</div>
      {children}
    </div>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="ml-auto shrink-0">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}
