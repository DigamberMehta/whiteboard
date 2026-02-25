import React from "react";
import { COLORS } from "../../../constants/tools";

const RECENT_KEY = "wb_recent_colors";

export default function ColorPanel({ settings, onUpdate }) {
  const [recent, setRecent] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
    } catch {
      return [];
    }
  });

  const pickColor = (color, key = "strokeColor") => {
    onUpdate({ [key]: color });
    if (key === "strokeColor") {
      const next = [color, ...recent.filter((c) => c !== color)].slice(0, 5);
      setRecent(next);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Stroke */}
      <Section label="Stroke Color">
        <ColorGrid
          value={settings.strokeColor}
          onChange={(c) => pickColor(c, "strokeColor")}
        />
        <div className="flex items-center gap-2 mt-2">
          <label className="flex items-center gap-2 cursor-pointer flex-1">
            <Swatch color={settings.strokeColor} size={26} />
            <div className="flex-1">
              <div className="text-[10px] text-txt-muted mb-0.5">Custom</div>
              <code className="text-[11px] text-txt-secondary">
                {settings.strokeColor}
              </code>
            </div>
            <input
              type="color"
              value={settings.strokeColor}
              onChange={(e) => pickColor(e.target.value, "strokeColor")}
              className="absolute opacity-0 w-0 h-0"
            />
          </label>
        </div>
      </Section>

      {/* Fill */}
      <Section label="Fill Color">
        <div className="flex items-center gap-1.5 mb-2">
          <button
            onClick={() => onUpdate({ fillColor: "transparent" })}
            className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all
              ${settings.fillColor === "transparent" ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-500/10" : "border-border/60 text-txt-secondary hover:border-blue-500/30 hover:bg-white/10"}`}
          >
            No fill
          </button>
          <button
            onClick={() =>
              onUpdate({
                fillColor:
                  settings.fillColor === "transparent"
                    ? "#4f8ef7"
                    : settings.fillColor,
              })
            }
            className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all
              ${settings.fillColor !== "transparent" ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-500/10" : "border-border/60 text-txt-secondary hover:border-blue-500/30 hover:bg-white/10"}`}
          >
            Filled
          </button>
        </div>
        {settings.fillColor !== "transparent" && (
          <>
            <ColorGrid
              value={settings.fillColor}
              onChange={(c) => pickColor(c, "fillColor")}
            />
            <div className="flex items-center gap-2 mt-2">
              <label className="flex items-center gap-2 cursor-pointer flex-1">
                <Swatch color={settings.fillColor} size={26} />
                <div className="flex-1">
                  <div className="text-[10px] text-txt-muted mb-0.5">
                    Custom
                  </div>
                  <code className="text-[11px] text-txt-secondary">
                    {settings.fillColor}
                  </code>
                </div>
                <input
                  type="color"
                  value={settings.fillColor}
                  onChange={(e) => pickColor(e.target.value, "fillColor")}
                  className="absolute opacity-0 w-0 h-0"
                />
              </label>
            </div>
          </>
        )}
      </Section>

      {/* Recent */}
      {recent.length > 0 && (
        <Section label="Recent">
          <div className="flex gap-1.5 flex-wrap">
            {recent.map((c) => (
              <button
                key={c}
                onClick={() => pickColor(c, "strokeColor")}
                className="border-none p-0 cursor-pointer rounded-full"
              >
                <Swatch
                  color={c}
                  size={22}
                  selected={settings.strokeColor === c}
                />
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function ColorGrid({ value, onChange }) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {COLORS.map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          className="border-none p-0 cursor-pointer rounded-full"
        >
          <Swatch color={c} size={26} selected={value === c} />
        </button>
      ))}
    </div>
  );
}

function Swatch({ color, size = 22, selected = false }) {
  return (
    <div
      className={`rounded-full border-2 shrink-0 transition-transform hover:scale-115
        ${selected ? "border-accent shadow-[0_0_0_1px_var(--color-accent)]" : "border-border shadow-none"}`}
      style={{
        width: size,
        height: size,
        background:
          color === "transparent"
            ? "repeating-conic-gradient(#888 0% 25%, #555 0% 50%) 0 0 / 8px 8px"
            : color,
      }}
    />
  );
}

function Section({ label, children }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-widest text-txt-muted px-1 mb-1.5">
        {label}
      </div>
      {children}
    </div>
  );
}
