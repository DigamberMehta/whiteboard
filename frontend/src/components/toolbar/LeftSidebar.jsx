import React, { useState, useRef, useEffect } from "react";
import { TOOLS } from "../../constants/tools";
import ColorPanel from "./panels/ColorPanel";
import StrokePanel from "./panels/StrokePanel";
import StickerPanel from "./panels/StickerPanel";
import TextPanel from "./panels/TextPanel";
import {
  Pen,
  Eraser,
  Minus,
  Square,
  Circle,
  Triangle,
  MoveUpRight,
  Type,
  Smile,
  Palette,
  Brush,
  X,
  Wrench,
  Flame,
  Sparkles,
  Pointer,
} from "lucide-react";

const TOOL_GROUPS = [
  {
    label: "Select",
    tools: [
      {
        id: TOOLS.SELECT,
        label: "Select",
        kbd: "V",
        Icon: () => <Pointer size={17} />,
      },
    ],
  },
  {
    label: "Drawing",
    tools: [
      { id: TOOLS.PEN, label: "Pen", kbd: "P", Icon: () => <Pen size={17} /> },
      {
        id: TOOLS.LASER,
        label: "Laser",
        kbd: "F",
        Icon: () => <Flame size={17} />,
      },
      {
        id: TOOLS.ERASER,
        label: "Eraser",
        kbd: "E",
        Icon: () => <Eraser size={17} />,
      },
    ],
  },
  {
    label: "Shapes",
    tools: [
      {
        id: TOOLS.LINE,
        label: "Line",
        kbd: "L",
        Icon: () => <Minus size={17} />,
      },
      {
        id: TOOLS.RECT,
        label: "Rectangle",
        kbd: "R",
        Icon: () => <Square size={17} />,
      },
      {
        id: TOOLS.CIRCLE,
        label: "Ellipse",
        kbd: "O",
        Icon: () => <Circle size={17} />,
      },
      {
        id: TOOLS.TRIANGLE,
        label: "Triangle",
        kbd: "T",
        Icon: () => <Triangle size={17} />,
      },
      {
        id: TOOLS.ARROW,
        label: "Arrow",
        kbd: "A",
        Icon: () => <MoveUpRight size={17} />,
      },
    ],
  },
  {
    label: "Content",
    tools: [
      {
        id: TOOLS.TEXT,
        label: "Text",
        kbd: "X",
        Icon: () => <Type size={17} />,
      },
      {
        id: TOOLS.STICKER,
        label: "Sticker",
        kbd: "S",
        Icon: () => <Smile size={17} />,
      },
    ],
  },
];

const UTIL_PANELS = [
  { id: "colors", tip: "Colors", Icon: () => <Palette size={17} /> },
  { id: "stroke", tip: "Stroke & Width", Icon: () => <Brush size={17} /> },
];

export default function LeftSidebar({
  settings,
  onUpdate,
  onToggleAI,
  aiOpen,
}) {
  const [openPanel, setOpenPanel] = useState(null);
  const sidebarRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target))
        setOpenPanel(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const togglePanel = (id) => setOpenPanel((prev) => (prev === id ? null : id));

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
        return;
      const map = {
        v: TOOLS.SELECT,
        p: TOOLS.PEN,
        f: TOOLS.LASER,
        e: TOOLS.ERASER,
        l: TOOLS.LINE,
        r: TOOLS.RECT,
        o: TOOLS.CIRCLE,
        t: TOOLS.TRIANGLE,
        a: TOOLS.ARROW,
        x: TOOLS.TEXT,
        s: TOOLS.STICKER,
      };
      if (!e.ctrlKey && !e.metaKey && map[e.key?.toLowerCase()]) {
        onUpdate({ tool: map[e.key.toLowerCase()] });
        setOpenPanel(null);
      }
      // AI shortcut
      if (!e.ctrlKey && !e.metaKey && e.key?.toLowerCase() === "i") {
        onToggleAI?.();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onUpdate, onToggleAI]);

  return (
    <div ref={sidebarRef} className="flex shrink-0 z-40 relative h-full">
      <div className="w-[60px] glass-sm dark:border-r dark:border-white/[0.07] border-r border-blue-100/60 flex flex-col items-center pt-4 gap-1 shrink-0">
        <div className="text-txt-muted/60 mb-2 transition-all hover:scale-110 hover:text-accent">
          <Wrench size={16} />
        </div>

        <div className="w-8 h-px bg-border/60 my-1.5" />

        {TOOL_GROUPS.map((group, gi) => (
          <React.Fragment key={group.label}>
            {gi > 0 && <div className="w-8 h-px bg-border/50 my-1" />}
            {group.tools.map(({ id, label, kbd, Icon }) => (
              <ToolBtn
                key={id}
                Icon={Icon}
                label={`${label} [${kbd}]`}
                active={settings.tool === id}
                onClick={() => {
                  onUpdate({ tool: id });
                  setOpenPanel(null);
                }}
              />
            ))}
          </React.Fragment>
        ))}

        <div className="w-8 h-px bg-border/50 my-1.5" />

        {UTIL_PANELS.map(({ id, tip, Icon }) => (
          <ToolBtn
            key={id}
            Icon={Icon}
            label={tip}
            active={openPanel === id}
            onClick={() => togglePanel(id)}
          />
        ))}

        <div className="flex-1" />

        {/* AI Assistant Button */}
        <div className="mb-4">
          <div className="w-8 h-px bg-border/50 mx-auto mb-1.5" />
          <ToolBtn
            Icon={() => <Sparkles size={17} />}
            label="AI Assistant [I]"
            active={aiOpen}
            onClick={() => {
              setOpenPanel(null);
              onToggleAI?.();
            }}
            gradient
          />
        </div>
      </div>

      {/* Floating Panels */}
      {openPanel && (
        <FloatingPanel
          title={
            openPanel === "colors"
              ? "Color Palette"
              : openPanel === "stroke"
                ? "Stroke & Width"
                : openPanel === "sticker"
                  ? "Sticker Picker"
                  : "Text Options"
          }
          onClose={() => setOpenPanel(null)}
        >
          {openPanel === "colors" && (
            <ColorPanel settings={settings} onUpdate={onUpdate} />
          )}
          {openPanel === "stroke" && (
            <StrokePanel
              settings={settings}
              onUpdate={onUpdate}
              activeTool={settings.tool}
            />
          )}
          {openPanel === "sticker" && (
            <StickerPanel settings={settings} onUpdate={onUpdate} />
          )}
          {openPanel === "text" && (
            <TextPanel settings={settings} onUpdate={onUpdate} />
          )}
        </FloatingPanel>
      )}
    </div>
  );
}

function ToolBtn({ Icon, label, active, onClick, gradient }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`w-[42px] h-[42px] rounded-2xl flex items-center justify-center transition-all cursor-pointer group hover:scale-105 active:scale-95
        ${
          active
            ? "text-white shadow-lg"
            : "text-txt-secondary hover:bg-white/10 hover:text-txt"
        }`}
      style={
        active
          ? {
              background: gradient
                ? "linear-gradient(135deg, #8b5cf6, #6366f1)"
                : "linear-gradient(135deg, #1d4ed8, #2563eb)",
              boxShadow: gradient
                ? "0 4px 15px rgba(139, 92, 246, 0.4)"
                : "0 4px 15px rgba(37, 99, 235, 0.4)",
            }
          : {}
      }
    >
      <Icon />
    </button>
  );
}

function FloatingPanel({ title, onClose, children }) {
  return (
    <div className="absolute left-[68px] top-4 max-h-[calc(100vh-80px)] overflow-y-auto min-w-[280px] glass-elevated rounded-2xl shadow-2xl shadow-black/30 z-[100] anim-pop-in">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 sticky top-0 glass-sm z-10 rounded-t-2xl">
        <span
          className="text-[11px] font-bold uppercase tracking-widest"
          style={{
            background: "linear-gradient(135deg,#1d4ed8,#2563eb)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          {title}
        </span>

        <button
          onClick={onClose}
          className="w-6 h-6 rounded-lg flex items-center justify-center text-txt-muted hover:bg-red-500/15 hover:text-red-400 transition-all cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}
