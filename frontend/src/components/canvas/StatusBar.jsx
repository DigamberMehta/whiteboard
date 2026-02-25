import React, { useState, useEffect } from "react";
import { TOOLS } from "../../constants/tools";
import { Clock } from "lucide-react";

const TIPS = {
  [TOOLS.SELECT]: "Click to select • Drag to move",
  [TOOLS.PEN]: "Drag to draw freely",
  [TOOLS.ERASER]: "Drag over strokes to erase",
  [TOOLS.LINE]: "Drag from start to end",
  [TOOLS.RECT]: "Drag to draw a rectangle",
  [TOOLS.CIRCLE]: "Drag to draw an ellipse",
  [TOOLS.TRIANGLE]: "Drag to draw a triangle",
  [TOOLS.ARROW]: "Drag from tail to head",
  [TOOLS.TEXT]: "Click to place text",
  [TOOLS.STICKER]: "Click to stamp emoji",
};

export default function StatusBar({ settings, mousePos }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const formattedTime = time.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const hint = TIPS[settings.tool] || "Select a tool to begin drawing";

  return (
    <footer className="flex items-center gap-6 h-9 px-4 glass-sm dark:border-t dark:border-white/[0.07] border-t border-blue-100/60 text-[10px] font-semibold text-txt-secondary shrink-0 z-50 select-none">
      {/* Tool hint */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 glow-pulse" />
        <span className="truncate italic text-txt-muted uppercase tracking-widest text-[9px]">
          {hint}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0 uppercase tracking-widest text-[9px]">
        {/* Mouse position */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 dark:bg-white/[0.04] border border-border/50">
          <span className="text-txt-muted">XY</span>
          <span className="text-txt font-mono min-w-[60px] text-right font-bold">
            {mousePos.x} , {mousePos.y}
          </span>
        </div>

        {/* Current color */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-white/5 dark:bg-white/[0.04] border border-border/50">
          <div
            className="w-2.5 h-2.5 rounded-full shadow-md"
            style={{
              background: settings.strokeColor,
              boxShadow: `0 0 6px ${settings.strokeColor}60`,
            }}
          />
          <span className="font-mono text-txt font-bold">
            {settings.strokeColor.toUpperCase()}
          </span>
        </div>

        {/* Stroke info */}
        <div className="flex items-center gap-3 px-2.5 py-1 rounded-xl bg-white/5 dark:bg-white/[0.04] border border-border/50">
          <div className="flex items-center gap-1.5">
            <span className="text-txt-muted font-normal">WD</span>
            <span className="text-txt font-bold">{settings.strokeWidth}</span>
          </div>
          <div className="w-px h-3 bg-border/60" />
          <div className="flex items-center gap-1.5">
            <span className="text-txt-muted font-normal">OP</span>
            <span className="text-txt font-bold">
              {Math.round(settings.opacity * 100)}%
            </span>
          </div>
        </div>

        {/* Time */}
        <div
          className="flex items-center gap-2 px-2.5 py-1 rounded-xl border font-extrabold"
          style={{
            background: "rgba(37,99,235,0.1)",
            borderColor: "rgba(37,99,235,0.25)",
            color: "#3b82f6",
          }}
        >
          <Clock size={10} />
          <span>{formattedTime}</span>
        </div>
      </div>
    </footer>
  );
}
