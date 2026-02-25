import React from "react";
import { COLORS } from "../../constants/tools";

export default function ColorPalette({
  strokeColor,
  fillColor,
  onStrokeChange,
  onFillChange,
}) {
  return (
    <div className="flex flex-col gap-2">
      {/* Stroke color */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider px-1">
          Stroke
        </span>
        <ColorGrid value={strokeColor} onChange={onStrokeChange} />
        <div className="flex items-center gap-2 mt-1 px-1">
          <label className="text-[10px] text-slate-500">Custom</label>
          <input
            type="color"
            value={strokeColor}
            onChange={(e) => onStrokeChange(e.target.value)}
            className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
            title="Custom stroke color"
          />
          <div
            className="w-5 h-5 rounded-full border-2 border-slate-600 ml-auto"
            style={{ background: strokeColor }}
          />
        </div>
      </div>

      {/* Fill color */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider px-1">
          Fill
        </span>
        <div className="flex items-center gap-2 px-1">
          <button
            onClick={() => onFillChange("transparent")}
            className={`text-[10px] px-2 py-1 rounded border transition-all ${
              fillColor === "transparent"
                ? "border-blue-500 text-blue-400 bg-blue-500/10"
                : "border-slate-700 text-slate-500 hover:border-slate-500"
            }`}
          >
            None
          </button>
          <input
            type="color"
            value={fillColor === "transparent" ? "#ffffff" : fillColor}
            onChange={(e) => onFillChange(e.target.value)}
            className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
            title="Fill color"
          />
          {fillColor !== "transparent" && (
            <div
              className="w-5 h-5 rounded border border-slate-600"
              style={{ background: fillColor }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function ColorGrid({ value, onChange }) {
  return (
    <div className="grid grid-cols-5 gap-1 px-1">
      {COLORS.map((color) => (
        <button
          key={color}
          onClick={() => onChange(color)}
          className="w-6 h-6 rounded-full transition-all duration-150 hover:scale-110"
          style={{
            background: color,
            border:
              value === color ? "2px solid #2563eb" : "2px solid transparent",
            boxShadow:
              value === color
                ? "0 0 0 1px #2563eb"
                : "inset 0 0 0 1px rgba(255,255,255,0.1)",
          }}
          title={color}
        />
      ))}
    </div>
  );
}
