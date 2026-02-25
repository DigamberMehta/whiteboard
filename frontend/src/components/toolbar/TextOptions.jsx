import React from "react";
import { FONT_SIZES, FONT_FAMILIES } from "../../constants/tools";

export default function TextOptions({ settings, onUpdate }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[10px] text-slate-500 uppercase tracking-wider px-1">
        Text
      </span>

      {/* Font family */}
      <div className="px-1">
        <label className="text-[10px] text-slate-500 block mb-1">Font</label>
        <select
          value={settings.fontFamily}
          onChange={(e) => onUpdate({ fontFamily: e.target.value })}
          className="w-full bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2 py-1.5 cursor-pointer"
          style={{ fontFamily: settings.fontFamily }}
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f} value={f} style={{ fontFamily: f }}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {/* Font size */}
      <div className="px-1">
        <label className="text-[10px] text-slate-500 block mb-1">Size</label>
        <div className="flex flex-wrap gap-1">
          {FONT_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => onUpdate({ fontSize: size })}
              className={`px-2 py-1 text-xs rounded-lg border transition-all ${
                settings.fontSize === size
                  ? "border-blue-500 text-blue-400 bg-blue-500/15"
                  : "border-slate-700 text-slate-400 hover:border-slate-500 hover:bg-slate-700/30"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Preview */}
      <div className="px-1">
        <div
          className="w-full rounded-lg border border-slate-700 p-3 text-center text-slate-300 min-h-[40px]"
          style={{
            fontFamily: settings.fontFamily,
            fontSize: settings.fontSize,
            color: settings.strokeColor,
          }}
        >
          Aa
        </div>
      </div>
    </div>
  );
}
