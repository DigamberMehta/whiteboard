import React, { useEffect } from "react";
import { TOOLS, PEN_STYLES, ERASER_TYPES } from "../../constants/tools";

// ─── Template background styles ────────────────────────────────────────────
const ISOMETRIC_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="120" height="69.28">
  <line x1="0" y1="69.28" x2="60" y2="0" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="60" y1="69.28" x2="120" y2="0" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="120" y1="69.28" x2="180" y2="0" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="-60" y1="69.28" x2="0" y2="0" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="0" y1="0" x2="60" y2="69.28" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="60" y1="0" x2="120" y2="69.28" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="-60" y1="0" x2="0" y2="69.28" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="120" y1="0" x2="180" y2="69.28" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
  <line x1="0" y1="34.64" x2="120" y2="34.64" stroke="#64748b" stroke-width="0.8" opacity="0.7"/>
</svg>`);

const HEX_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="60" height="103.92">
  <polygon points="30,2 58,17.96 58,51.96 30,67.92 2,51.96 2,17.96"
    fill="none" stroke="#64748b" stroke-width="0.9" opacity="0.75"/>
  <polygon points="30,37.92 58,53.88 58,87.88 30,103.84 2,87.88 2,53.88"
    fill="none" stroke="#64748b" stroke-width="0.9" opacity="0.75"/>
  <polygon points="-30,2 -2,17.96 -2,51.96 -30,67.92 -58,51.96 -58,17.96"
    fill="none" stroke="#64748b" stroke-width="0.9" opacity="0.75"/>
  <polygon points="90,2 118,17.96 118,51.96 90,67.92 62,51.96 62,17.96"
    fill="none" stroke="#64748b" stroke-width="0.9" opacity="0.75"/>
</svg>`);

function getTemplateStyle(template) {
  switch (template) {
    case "blank":
      return {};
    case "grid":
      return {
        backgroundImage: [
          "linear-gradient(rgba(100,116,139,0.7) 1px, transparent 1px)",
          "linear-gradient(90deg, rgba(100,116,139,0.7) 1px, transparent 1px)",
        ].join(", "),
        backgroundSize: "28px 28px",
      };
    case "ruled":
      return {
        backgroundImage:
          "repeating-linear-gradient(" +
          "transparent, transparent 27px, rgba(59,130,246,0.55) 27px, rgba(59,130,246,0.55) 28px" +
          ")",
        backgroundPositionY: "40px",
      };
    case "maths":
      return {
        backgroundImage: [
          "linear-gradient(rgba(37,99,235,0.55) 1px, transparent 1px)",
          "linear-gradient(90deg, rgba(37,99,235,0.55) 1px, transparent 1px)",
          "linear-gradient(rgba(37,99,235,0.2) 1px, transparent 1px)",
          "linear-gradient(90deg, rgba(37,99,235,0.2) 1px, transparent 1px)",
        ].join(", "),
        backgroundSize: "100px 100px, 100px 100px, 20px 20px, 20px 20px",
      };
    case "isometric":
      return {
        backgroundImage: `url("data:image/svg+xml,${ISOMETRIC_SVG}")`,
        backgroundSize: "120px 69.28px",
      };
    case "hexagonal":
      return {
        backgroundImage: `url("data:image/svg+xml,${HEX_SVG}")`,
        backgroundSize: "60px 103.92px",
      };
    case "dot":
    default:
      return {
        backgroundImage:
          "radial-gradient(circle, var(--color-canvas-dot) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      };
  }
}

function getDynamicCursor(activeTool, settings) {
  if (!settings) return "crosshair";
  let size = 0;
  let isSquare = false;
  let border = "#000000";
  let fill = "none";
  let opacity = "0.7";

  if (activeTool === TOOLS.PEN || activeTool === TOOLS.LASER) {
    size = settings.strokeWidth || 3;
    if (activeTool === TOOLS.LASER) {
      size = 6; // Fixed small cursor size for laser
    }
    if (
      settings.penStyle === PEN_STYLES.HIGHLIGHTER &&
      activeTool !== TOOLS.LASER
    )
      size *= 4;
    if (settings.penStyle === PEN_STYLES.MARKER && activeTool !== TOOLS.LASER)
      isSquare = true;
    if (
      settings.penStyle === PEN_STYLES.CALLIGRAPHY &&
      activeTool !== TOOLS.LASER
    )
      size *= 1.5;
    border =
      activeTool === TOOLS.LASER
        ? "#ff4444"
        : settings.strokeColor || "#000000";
    fill =
      activeTool === TOOLS.LASER
        ? "#ff0000"
        : settings.strokeColor || "#000000";
    opacity = activeTool === TOOLS.LASER ? "1" : "0.6";
  } else if (activeTool === TOOLS.ERASER) {
    size =
      settings.eraserType === ERASER_TYPES.PRECISION
        ? settings.strokeWidth * 4 || 12
        : settings.strokeWidth * 6 || 18;
    border = "#666666";
    fill = "#ffffff";
    opacity = "0.5";
  }

  if (size > 0) {
    size = Math.min(Math.max(Math.round(size), 6), 128);
    const center = size / 2;
    let shape = "";

    if (isSquare) {
      shape = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" fill="${fill}" stroke="${border}" stroke-width="1.5" opacity="${opacity}"/>`;
    } else {
      shape = `<circle cx="${center}" cy="${center}" r="${center - 1}" fill="${fill}" stroke="${border}" stroke-width="1.5" opacity="${opacity}"/>`;
    }

    // Add a small crosshair in the center for precision
    const crossWidth = activeTool === TOOLS.LASER ? 0 : 0.5;
    let cross = "";
    if (crossWidth > 0) {
      cross = `<line x1="${center}" y1="${center - 3}" x2="${center}" y2="${center + 3}" stroke="#000" stroke-width="${crossWidth}" opacity="0.4"/>
        <line x1="${center - 3}" y1="${center}" x2="${center + 3}" y2="${center}" stroke="#000" stroke-width="${crossWidth}" opacity="0.4"/>`;
    }

    // Give laser a glow effect
    const glow =
      activeTool === TOOLS.LASER
        ? `<circle cx="${center}" cy="${center}" r="${center + 1}" fill="none" stroke="${border}" stroke-width="2" opacity="0.4"/>`
        : "";

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size + 4}" height="${size + 4}">${glow}${shape}${cross}</svg>`;
    const encoded = btoa(svg);
    return `url('data:image/svg+xml;base64,${encoded}') ${Math.round(center)} ${Math.round(center)}, crosshair`;
  }

  const CURSOR_MAP = {
    [TOOLS.SELECT]: "default",
    [TOOLS.LINE]: "crosshair",
    [TOOLS.RECT]: "crosshair",
    [TOOLS.CIRCLE]: "crosshair",
    [TOOLS.TRIANGLE]: "crosshair",
    [TOOLS.ARROW]: "crosshair",
    [TOOLS.TEXT]: "text",
    [TOOLS.STICKER]: "copy",
  };
  return CURSOR_MAP[activeTool] || "crosshair";
}

export default function WhiteboardCanvas({
  canvasRef,
  overlayRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onDoubleClick,
  activeTool,
  settings,
  remoteCursors = {},
  textInput,
  onTextSubmit,
  template = "dot",
}) {
  const cursor = getDynamicCursor(activeTool, settings);
  const templateStyle = getTemplateStyle(template);

  // Prevent default touch behavior
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prevent = (e) => e.preventDefault();
    canvas.addEventListener("touchstart", prevent, { passive: false });
    canvas.addEventListener("touchmove", prevent, { passive: false });
    return () => {
      canvas.removeEventListener("touchstart", prevent);
      canvas.removeEventListener("touchmove", prevent);
    };
  }, [canvasRef]);

  return (
    <div className="relative flex-1 overflow-hidden bg-canvas-bg">
      {/* Template background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={templateStyle}
      />

      {/* Main canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ cursor, touchAction: "none" }}
        onMouseDown={onPointerDown}
        onMouseMove={onPointerMove}
        onMouseUp={onPointerUp}
        onMouseLeave={onPointerUp}
        onTouchStart={onPointerDown}
        onTouchMove={onPointerMove}
        onTouchEnd={onPointerUp}
        onDoubleClick={onDoubleClick}
      />

      {/* Shape preview overlay */}
      <canvas
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none"
        style={{ cursor }}
      />

      {/* ── Remote Cursors ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Object.entries(remoteCursors).map(([id, data]) => (
          <div
            key={id}
            className="absolute transition-all duration-75"
            style={{
              left: data.x,
              top: data.y,
              zIndex: 100,
            }}
          >
            {/* Minimal cursor arrow */}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              className="drop-shadow-sm"
              style={{
                fill: "#3b82f6",
                filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.3))",
              }}
            >
              <path
                d="M7.33 24l-2.83-2.829 9.339-9.171-9.339-9.171 2.83-2.829 12.17 12z"
                transform="rotate(-135 12 12)"
              />
            </svg>

            {/* Name tag */}
            <div
              className="absolute left-3 top-3 px-2 py-0.5 rounded-md text-[10px] font-bold text-white whitespace-nowrap shadow-lg backdrop-blur-sm"
              style={{ backgroundColor: "#3b82f6" }}
            >
              {data.name || "Collaborator"}
            </div>
          </div>
        ))}
      </div>

      {/* Text input box - displays when text tool is active */}
      {textInput && (
        <TextInputBox
          position={textInput.pos}
          settings={textInput.settings}
          onSubmit={onTextSubmit}
          onCancel={() => onTextSubmit("")}
        />
      )}
    </div>
  );
}

/**
 * Text input box component - appears on canvas where user clicked
 */
function TextInputBox({ position, settings, onSubmit, onCancel }) {
  const [text, setText] = React.useState("");
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (text.trim()) {
        onSubmit(text);
      } else {
        onCancel();
      }
    } else if (e.key === "Escape") {
      onCancel();
    }
  };

  const handleBlur = () => {
    // Always submit with the stored position, regardless of where blur happens
    if (text.trim()) {
      onSubmit(text);
    } else {
      onCancel();
    }
  };

  return (
    <div
      className="absolute z-50 pointer-events-auto"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      <input
        ref={inputRef}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder="Enter text... (Enter ✓ or Esc ✕)"
        className="px-2 py-1 bg-transparent outline-none border-none text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
        style={{
          color: settings.strokeColor,
          fontFamily: settings.fontFamily,
          fontSize: "14px",
          minWidth: "200px",
          backgroundColor: "rgba(255, 255, 255, 0.9)",
          borderRadius: "4px",
          padding: "6px 8px",
        }}
        autoFocus
      />
    </div>
  );
}
