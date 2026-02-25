import React from "react";
import {
  TOOLS,
  PEN_STYLES,
  ERASER_TYPES,
  STICKERS,
} from "../../constants/tools";
import {
  Wand2,
  Minus,
  Droplet,
  PaintBucket,
  Type,
  Locate,
  Scissors,
  Crosshair,
  Baseline,
  Pen,
  Brush,
  Highlighter,
  PenTool,
  ScanLine,
  MoreHorizontal,
  Smile,
} from "lucide-react";

const PEN_STYLE_LIST = [
  { id: PEN_STYLES.NORMAL, label: "Normal", icon: <Pen size={14} /> },
  { id: PEN_STYLES.MARKER, label: "Marker", icon: <Brush size={14} /> },
  {
    id: PEN_STYLES.HIGHLIGHTER,
    label: "Highlighter",
    icon: <Highlighter size={14} />,
  },
  {
    id: PEN_STYLES.CALLIGRAPHY,
    label: "Calligraphy",
    icon: <PenTool size={14} />,
  },
  { id: PEN_STYLES.DASHED, label: "Dashed", icon: <ScanLine size={14} /> },
  {
    id: PEN_STYLES.DOTTED,
    label: "Dotted",
    icon: <MoreHorizontal size={14} />,
  },
];

export default function ContextRibbon({ settings, onUpdate }) {
  const { tool } = settings;

  return (
    <div className="flex items-center gap-3 px-3 h-10 overflow-x-auto overflow-y-hidden flex-1">
      {/* ── PEN ────────────────────────────────────────────────────────── */}
      {tool === TOOLS.PEN && (
        <>
          <RibbonGroup icon={<Wand2 size={13} />} tip="Pen style">
            <div className="flex gap-1">
              {PEN_STYLE_LIST.map(({ id, label, icon }) => (
                <button
                  key={id}
                  title={label}
                  onClick={() => onUpdate({ penStyle: id })}
                  className={`px-2 h-[26px] rounded-full border text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center justify-center
                    ${
                      settings.penStyle === id
                        ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-500/10"
                        : "border-border/60 text-txt-secondary hover:border-blue-500/30 hover:text-txt hover:bg-white/10"
                    }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </RibbonGroup>
          <Sep />
          <RibbonGroup icon={<Minus size={13} />} tip="Stroke width">
            <WidthSlider settings={settings} onUpdate={onUpdate} />
          </RibbonGroup>
          <Sep />
          <RibbonGroup icon={<Droplet size={13} />} tip="Opacity">
            <OpacitySlider settings={settings} onUpdate={onUpdate} />
          </RibbonGroup>
        </>
      )}

      {/* ── ERASER ─────────────────────────────────────────────────────── */}
      {tool === TOOLS.ERASER && (
        <>
          <RibbonGroup icon={<Locate size={13} />} tip="Eraser Type">
            <div className="flex bg-white/5 dark:bg-white/[0.04] p-1 rounded-xl border border-border/50">
              {[
                {
                  id: ERASER_TYPES.STROKE,
                  label: "Stroke",
                  icon: <Scissors size={12} />,
                  desc: "Deletes whole lines",
                },
                {
                  id: ERASER_TYPES.PRECISION,
                  label: "Precision",
                  icon: <Crosshair size={12} />,
                  desc: "Erases pixels",
                },
              ].map(({ id, label, icon }) => (
                <button
                  key={id}
                  onClick={() => onUpdate({ eraserType: id })}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer
                    ${
                      settings.eraserType === id
                        ? "bg-white/15 shadow-sm text-blue-400"
                        : "text-txt-muted hover:text-txt hover:bg-white/10"
                    }`}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </div>
          </RibbonGroup>
          <Sep />
          <RibbonGroup icon={<Minus size={13} />} tip="Eraser size">
            <WidthSlider settings={settings} onUpdate={onUpdate} />
          </RibbonGroup>
        </>
      )}

      {/* ── SHAPES ─────────────────────────────────────────────────────── */}
      {[
        TOOLS.RECT,
        TOOLS.CIRCLE,
        TOOLS.TRIANGLE,
        TOOLS.LINE,
        TOOLS.ARROW,
      ].includes(tool) && (
        <>
          <RibbonGroup icon={<Minus size={13} />} tip="Stroke width">
            <WidthSlider settings={settings} onUpdate={onUpdate} />
          </RibbonGroup>
          <Sep />
          <RibbonGroup icon={<PaintBucket size={13} />} tip="Fill color">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onUpdate({ fillColor: "transparent" })}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all
                  ${
                    settings.fillColor === "transparent"
                      ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-500/10"
                      : "border-border/60 text-txt-secondary hover:border-blue-500/30 hover:bg-white/10"
                  }`}
              >
                None
              </button>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <div
                  className="w-[18px] h-[18px] rounded border border-border shrink-0"
                  style={{
                    background:
                      settings.fillColor === "transparent"
                        ? "repeating-conic-gradient(#888 0% 25%, #555 0% 50%) 0 0 / 8px 8px"
                        : settings.fillColor,
                  }}
                />
                <input
                  type="color"
                  value={
                    settings.fillColor === "transparent"
                      ? "#4f8ef7"
                      : settings.fillColor
                  }
                  onChange={(e) => onUpdate({ fillColor: e.target.value })}
                  className="sr-only"
                />
              </label>
            </div>
          </RibbonGroup>
          <Sep />
          <RibbonGroup icon={<Droplet size={13} />} tip="Opacity">
            <OpacitySlider settings={settings} onUpdate={onUpdate} />
          </RibbonGroup>
        </>
      )}

      {/* ── TEXT ────────────────────────────────────────────────────────── */}
      {tool === TOOLS.TEXT && (
        <>
          <RibbonGroup icon={<Type size={13} />} tip="Font family">
            <select
              value={settings.fontFamily}
              onChange={(e) => onUpdate({ fontFamily: e.target.value })}
              className="text-xs px-2 py-1 rounded-lg border border-border/60 bg-white/5 text-txt cursor-pointer outline-0 backdrop-blur-sm"
              style={{ fontFamily: settings.fontFamily }}
            >
              {[
                "Inter",
                "Arial",
                "Georgia",
                "Courier New",
                "Impact",
                "Comic Sans MS",
              ].map((f) => (
                <option key={f} value={f} style={{ fontFamily: f }}>
                  {f}
                </option>
              ))}
            </select>
          </RibbonGroup>
          <Sep />
          <RibbonGroup icon={<Baseline size={13} />} tip="Font size">
            <div className="flex items-center gap-1">
              {[12, 16, 20, 24, 32, 40, 64].map((s) => (
                <button
                  key={s}
                  onClick={() => onUpdate({ fontSize: s })}
                  className={`px-2 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all
                    ${
                      settings.fontSize === s
                        ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-500/10"
                        : "border-border/60 text-txt-secondary hover:border-blue-500/30 hover:bg-white/10"
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </RibbonGroup>
        </>
      )}

      {/* ── STICKER ────────────────────────────────────────────────────── */}
      {tool === TOOLS.STICKER && (
        <RibbonGroup icon={<Smile size={13} />} tip="Select sticker">
          <div className="flex gap-1 overflow-x-auto max-w-xs">
            {STICKERS.map((sticker) => (
              <button
                key={sticker}
                title={sticker}
                onClick={() => onUpdate({ selectedSticker: sticker })}
                className={`w-8 h-8 text-xl rounded-lg border transition-all shrink-0 flex items-center justify-center
                  ${
                    settings.selectedSticker === sticker
                      ? "border-blue-500/60 bg-blue-500/10 scale-110"
                      : "border-border/60 hover:border-blue-500/30 hover:bg-white/10"
                  }`}
              >
                {sticker}
              </button>
            ))}
          </div>
        </RibbonGroup>
      )}

      {/* ── SELECT ─────────────────────────────────────────────────────── */}
      {tool === TOOLS.SELECT && (
        <span className="text-xs text-txt-muted italic">
          Selection coming soon
        </span>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function RibbonGroup({ icon, tip, children }) {
  return (
    <div className="flex items-center gap-2 shrink-0" title={tip}>
      <span className="text-txt-muted flex items-center">{icon}</span>
      {children}
    </div>
  );
}

function Sep() {
  return <div className="w-px h-5 bg-border shrink-0" />;
}

function WidthSlider({ settings, onUpdate }) {
  return (
    <div className="flex items-center gap-2 min-w-[130px]">
      <input
        type="range"
        min={1}
        max={40}
        value={settings.strokeWidth}
        onChange={(e) => onUpdate({ strokeWidth: Number(e.target.value) })}
      />
      <span className="text-[11px] font-mono text-txt-secondary w-5.5 text-right shrink-0">
        {settings.strokeWidth}
      </span>
    </div>
  );
}

function OpacitySlider({ settings, onUpdate }) {
  return (
    <div className="flex items-center gap-2 min-w-[110px]">
      <input
        type="range"
        min={5}
        max={100}
        value={Math.round(settings.opacity * 100)}
        onChange={(e) => onUpdate({ opacity: Number(e.target.value) / 100 })}
      />
      <span className="text-[11px] font-mono text-txt-secondary w-7.5 text-right shrink-0">
        {Math.round(settings.opacity * 100)}%
      </span>
    </div>
  );
}
