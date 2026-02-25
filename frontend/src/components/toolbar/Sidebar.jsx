import React, { useState } from "react";
import { TOOLS } from "../../constants/tools";
import ToolPicker from "./ToolPicker";
import ColorPalette from "./ColorPalette";
import StrokeOptions from "./StrokeOptions";
import StickerPicker from "./StickerPicker";
import TextOptions from "./TextOptions";
import Divider from "../ui/Divider";

const SECTION_IDS = {
  STROKE: "stroke",
  COLOR: "color",
  TEXT: "text",
  STICKER: "sticker",
};

export default function Sidebar({ settings, onUpdate }) {
  const [collapsed, setCollapsed] = useState({});

  const toggle = (id) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  const showText = settings.tool === TOOLS.TEXT;
  const showSticker = settings.tool === TOOLS.STICKER;
  const showStroke = ![TOOLS.STICKER, TOOLS.TEXT, TOOLS.SELECT].includes(
    settings.tool,
  );
  const showColor = settings.tool !== TOOLS.SELECT;

  return (
    <aside className="glass flex flex-col h-full w-[200px] min-w-[200px] overflow-y-auto py-3 px-2 gap-3 anim-slide z-20">
      {/* Logo / Brand */}
      <div className="flex items-center gap-2 px-2 mb-1">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center text-white text-sm font-bold shadow-lg">
          W
        </div>
        <span className="text-sm font-semibold text-slate-200 tracking-wide">
          Whiteboard
        </span>
      </div>

      <Divider horizontal />

      {/* Tool Picker */}
      <Section
        label="Tools"
        id={SECTION_IDS.STROKE}
        collapsed={collapsed}
        toggle={toggle}
      >
        <ToolPicker
          activeTool={settings.tool}
          onToolChange={(tool) => onUpdate({ tool })}
        />
      </Section>

      <Divider horizontal />

      {/* Color palette */}
      {showColor && (
        <>
          <Section
            label="Colors"
            id={SECTION_IDS.COLOR}
            collapsed={collapsed}
            toggle={toggle}
          >
            <ColorPalette
              strokeColor={settings.strokeColor}
              fillColor={settings.fillColor}
              onStrokeChange={(strokeColor) => onUpdate({ strokeColor })}
              onFillChange={(fillColor) => onUpdate({ fillColor })}
            />
          </Section>
          <Divider horizontal />
        </>
      )}

      {/* Stroke options */}
      {showStroke && (
        <>
          <Section
            label="Stroke"
            id="stroke2"
            collapsed={collapsed}
            toggle={toggle}
          >
            <StrokeOptions
              settings={settings}
              onUpdate={onUpdate}
              activeTool={settings.tool}
            />
          </Section>
          <Divider horizontal />
        </>
      )}

      {/* Text options */}
      {showText && (
        <>
          <Section
            label="Text"
            id={SECTION_IDS.TEXT}
            collapsed={collapsed}
            toggle={toggle}
          >
            <TextOptions settings={settings} onUpdate={onUpdate} />
          </Section>
          <Divider horizontal />
        </>
      )}

      {/* Sticker picker */}
      {showSticker && (
        <>
          <Section
            label="Stickers"
            id={SECTION_IDS.STICKER}
            collapsed={collapsed}
            toggle={toggle}
          >
            <StickerPicker
              selectedSticker={settings.selectedSticker}
              onSelect={(selectedSticker) => onUpdate({ selectedSticker })}
            />
          </Section>
          <Divider horizontal />
        </>
      )}

      {/* Version */}
      <div className="mt-auto px-2 pt-2">
        <p className="text-[9px] text-slate-600 text-center">Whiteboard v1.0</p>
      </div>
    </aside>
  );
}

function Section({ label, id, collapsed, toggle, children }) {
  const isCollapsed = collapsed[id];
  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={() => toggle(id)}
        className="flex items-center justify-between px-1 group"
      >
        <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest group-hover:text-slate-300 transition-colors">
          {label}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`text-slate-600 transition-transform duration-200 ${isCollapsed ? "-rotate-90" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {!isCollapsed && <div className="anim-fade">{children}</div>}
    </div>
  );
}
