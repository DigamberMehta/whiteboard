import React from 'react'

const CATEGORIES = [
  { label: 'Faces',   stickers: ['😀','😂','🥰','😎','🤔','😱','🙄','😤','🤩','😜'] },
  { label: 'Objects', stickers: ['🔥','⭐','💡','✅','❌','💯','🚀','🎯','💎','🌈'] },
  { label: 'Symbols', stickers: ['⚡','🎨','📝','📌','💬','💭','🔔','🎵','🌟','👍'] },
  { label: 'Nature',  stickers: ['🌸','🌿','☀️','🌙','⛅','🌊','🍀','🦋','🌺','🍃'] },
]

export default function StickerPanel({ settings, onUpdate }) {
  return (
    <div className="flex flex-col gap-3.5">
      {/* Current */}
      <div className="flex items-center gap-2.5 p-2 rounded-lg border border-border bg-surface">
        <span className="text-[28px]">{settings.selectedSticker || '😀'}</span>
        <div>
          <div className="text-xs font-medium text-txt">Selected Sticker</div>
          <div className="text-[10px] text-txt-muted mt-0.5">Click canvas to stamp</div>
        </div>
      </div>

      {CATEGORIES.map(({ label, stickers }) => (
        <div key={label}>
          <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1 mb-1.5">{label}</div>
          <div className="grid grid-cols-5 gap-1">
            {stickers.map(s => (
              <button
                key={s}
                onClick={() => onUpdate({ selectedSticker: s })}
                className={`w-9 h-9 text-lg rounded-md border flex items-center justify-center transition-all cursor-pointer hover:scale-110
                  ${settings.selectedSticker === s ? 'border-accent bg-accent-subtle' : 'border-transparent hover:bg-surface-hover hover:border-border'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Size */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1">Size</div>
          <span className="text-[10px] text-txt-muted font-mono">{settings.fontSize * 2}px</span>
        </div>
        <input type="range" min={8} max={48} value={settings.fontSize} onChange={e => onUpdate({ fontSize: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  )
}
