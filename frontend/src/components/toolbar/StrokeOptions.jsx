import React from "react";
import { PEN_STYLES, STROKE_WIDTHS } from "../../constants/tools";
import { TOOLS } from "../../constants/tools";

const PEN_STYLE_META = [
  { id: PEN_STYLES.NORMAL, label: "Normal", preview: "—" },
  { id: PEN_STYLES.MARKER, label: "Marker", preview: "━" },
  { id: PEN_STYLES.HIGHLIGHTER, label: "Highlight", preview: "▬" },
  { id: PEN_STYLES.CALLIGRAPHY, label: "Calligraphy", preview: "𝒮" },
  { id: PEN_STYLES.DASHED, label: "Dashed", preview: "- -" },
  { id: PEN_STYLES.DOTTED, label: "Dotted", preview: "· · ·" },
];

export default function StrokeOptions({ settings, onUpdate, activeTool }) {
  const isPen = activeTool === TOOLS.PEN;

  return (
    <div className="flex flex-col gap-3">
      {/* Pen style (only when pen is active) */}
      {isPen && (
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider px-1">
            Pen Style
          </span>
          <div className="grid grid-cols-2 gap-1 px-1">
            {PEN_STYLE_META.map(({ id, label, preview }) => (
              <button
                key={id}
                onClick={() => onUpdate({ penStyle: id })}
                className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded-lg border transition-all ${
                  settings.penStyle === id
                    ? "border-blue-500 text-blue-400 bg-blue-500/15"
                    : "border-slate-700 text-slate-400 hover:border-slate-500 hover:bg-slate-700/30"
                }`}
              >
                <span className="text-base leading-none w-5 text-center">
                  {preview}
                </span>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stroke width */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">
            Width
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            {settings.strokeWidth}px
          </span>
        </div>

        {/* Quick presets */}
        <div className="flex items-center gap-1 px-1">
          {[1, 2, 4, 8, 16].map((w) => (
            <button
              key={w}
              onClick={() => onUpdate({ strokeWidth: w })}
              className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-all ${
                settings.strokeWidth === w
                  ? "border-blue-500 bg-blue-500/15"
                  : "border-slate-700 hover:border-slate-500 hover:bg-slate-700/30"
              }`}
              title={`${w}px`}
            >
              <div
                className="rounded-full bg-current"
                style={{
                  width: Math.min(w * 1.5, 20),
                  height: Math.min(w * 1.5, 20),
                  maxWidth: 20,
                  color: settings.strokeWidth === w ? "#3b82f6" : "#64748b",
                }}
              />
            </button>
          ))}
        </div>

        {/* Slider */}
        <div className="px-1">
          <input
            type="range"
            min={1}
            max={48}
            value={settings.strokeWidth}
            onChange={(e) => onUpdate({ strokeWidth: Number(e.target.value) })}
            className="w-full accent-blue-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Opacity */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">
            Opacity
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            {Math.round(settings.opacity * 100)}%
          </span>
        </div>
        <div className="px-1">
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={settings.opacity}
            onChange={(e) => onUpdate({ opacity: Number(e.target.value) })}
            className="w-full accent-blue-500 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
