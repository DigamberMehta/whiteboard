import React from "react";
import { FONT_FAMILIES, FONT_SIZES } from "../../../constants/tools";

export default function TextPanel({ settings, onUpdate }) {
  return (
    <div className="flex flex-col gap-3.5">
      {/* Font family */}
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1 mb-1.5">
          Font Family
        </div>
        <div className="flex flex-col gap-1">
          {FONT_FAMILIES.map((f) => (
            <button
              key={f}
              onClick={() => onUpdate({ fontFamily: f })}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer
                ${settings.fontFamily === f ? "border-accent bg-accent-subtle" : "border-border hover:bg-surface-hover"}`}
            >
              <span
                className={`text-[13px] ${settings.fontFamily === f ? "text-accent" : "text-txt"}`}
                style={{ fontFamily: f }}
              >
                {f}
              </span>
              <span
                className="text-[11px] text-txt-muted"
                style={{ fontFamily: f }}
              >
                Aa Bb
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Font size */}
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1 mb-1.5">
          Font Size
        </div>
        <div className="flex flex-wrap gap-1">
          {FONT_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => onUpdate({ fontSize: s })}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all
                ${settings.fontSize === s ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-500/10" : "border-border/60 text-txt-secondary hover:border-blue-500/30 hover:bg-white/10"}`}
            >
              {s}px
            </button>
          ))}
        </div>
        <input
          type="range"
          min={8}
          max={72}
          value={settings.fontSize}
          onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
          className="w-full mt-2"
        />
      </div>

      {/* Preview */}
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1 mb-1.5">
          Preview
        </div>
        <div
          className="px-3.5 py-3 border border-border rounded-lg bg-surface text-center min-h-[52px] flex items-center justify-center leading-snug"
          style={{
            fontFamily: settings.fontFamily,
            fontSize: Math.min(settings.fontSize, 32),
            color: settings.strokeColor,
          }}
        >
          The quick brown fox
        </div>
      </div>
    </div>
  );
}
