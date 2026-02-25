import React, { useState, useRef, useEffect } from "react";
import { FilePlus, Download, Trash2, Undo2, Redo2 } from "lucide-react";

const MENUS = [
  {
    label: "File",
    items: (props) => [
      {
        icon: <FilePlus size={14} />,
        label: "New Canvas",
        kbd: "Ctrl+N",
        action: props.onClear,
      },
      "sep",
      {
        icon: <Download size={14} />,
        label: "Export as PNG",
        kbd: "Ctrl+Shift+E",
        action: () => props.onDownload("png"),
      },
      {
        icon: <Download size={14} />,
        label: "Export as JPG",
        action: () => props.onDownload("jpg"),
      },
      {
        icon: <Download size={14} />,
        label: "Export as SVG",
        action: () => props.onDownload("svg"),
      },
      "sep",
      {
        icon: <Trash2 size={14} />,
        label: "Clear Canvas",
        action: props.onClear,
        danger: true,
      },
    ],
  },
  {
    label: "Edit",
    items: (props) => [
      {
        icon: <Undo2 size={14} />,
        label: "Undo",
        kbd: "Ctrl+Z",
        action: props.onUndo,
        disabled: !props.canUndo,
      },
      {
        icon: <Redo2 size={14} />,
        label: "Redo",
        kbd: "Ctrl+Y",
        action: props.onRedo,
        disabled: !props.canRedo,
      },
    ],
  },
  {
    label: "View",
    items: () => [
      { label: "Zoom In", kbd: "Ctrl+=" },
      { label: "Zoom Out", kbd: "Ctrl+-" },
      { label: "Reset", kbd: "Ctrl+0" },
    ],
  },
];

export default function MenuBar(props) {
  const [openIdx, setOpenIdx] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpenIdx(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <nav ref={ref} className="flex items-center gap-1">
      {MENUS.map((menu, i) => (
        <div key={menu.label} className="relative">
          <button
            onClick={() => setOpenIdx((prev) => (prev === i ? null : i))}
            onMouseEnter={() => openIdx !== null && setOpenIdx(i)}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap tracking-wide
              ${
                openIdx === i
                  ? "bg-white/10 text-txt ring-1 ring-white/15"
                  : "text-txt-secondary hover:bg-white/10 hover:text-txt"
              }`}
          >
            {menu.label}
          </button>

          {openIdx === i && (
            <div className="absolute top-[calc(100%+6px)] left-0 glass-elevated rounded-2xl shadow-2xl shadow-black/30 z-[200] min-w-[200px] p-1.5 anim-fade-down">
              {menu.items(props).map((item, j) =>
                item === "sep" ? (
                  <div key={j} className="h-px bg-border my-1.5 mx-1" />
                ) : (
                  <button
                    key={j}
                    onClick={() => {
                      item.action?.();
                      setOpenIdx(null);
                    }}
                    disabled={item.disabled}
                    className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl text-[12px] font-semibold transition-all cursor-pointer text-left
                        ${
                          item.danger
                            ? "text-red-400 hover:bg-red-500/10"
                            : item.disabled
                              ? "text-txt-muted/40 cursor-not-allowed"
                              : "text-txt-secondary hover:bg-white/10 hover:text-txt"
                        }`}
                  >
                    {item.icon && <span className="shrink-0">{item.icon}</span>}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.kbd && (
                      <span className="text-[10px] text-txt-muted/80 font-mono tracking-tighter bg-surface-alt px-1.5 py-0.5 rounded-md border border-border/40 ml-auto">
                        {item.kbd}
                      </span>
                    )}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}
