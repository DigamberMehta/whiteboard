export const TOOLS = {
  SELECT: "select",
  PEN: "pen",
  LASER: "laser",
  ERASER: "eraser",
  LINE: "line",
  RECT: "rect",
  CIRCLE: "circle",
  TRIANGLE: "triangle",
  ARROW: "arrow",
  TEXT: "text",
  STICKER: "sticker",
};

// ─── Pen Styles ──────────────────────────────────────────────────────────────
export const PEN_STYLES = {
  NORMAL: "normal",
  MARKER: "marker",
  HIGHLIGHTER: "highlighter",
  CALLIGRAPHY: "calligraphy",
  DASHED: "dashed",
  DOTTED: "dotted",
};

// ─── Default Stroke Widths ────────────────────────────────────────────────────
export const STROKE_WIDTHS = [1, 2, 3, 4, 6, 8, 12, 16, 24];

// ─── Color Palette ────────────────────────────────────────────────────────────
export const COLORS = [
  "#ffffff",
  "#e2e8f0",
  "#94a3b8",
  "#475569",
  "#0f172a",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
  "#84cc16",
  "#fbbf24",
  "#fb923c",
  "#f43f5e",
  "#38bdf8",
  "#818cf8",
];

// ─── Stickers ─────────────────────────────────────────────────────────────────
export const STICKERS = [
  "😀",
  "😂",
  "🥰",
  "😎",
  "🤔",
  "😱",
  "🎉",
  "🔥",
  "⭐",
  "💡",
  "✅",
  "❌",
  "❓",
  "💯",
  "🚀",
  "🎯",
  "💎",
  "🌈",
  "⚡",
  "🎨",
  "📝",
  "🗒️",
  "📌",
  "🗂️",
  "💬",
  "💭",
  "🔔",
  "🎵",
  "🌟",
  "👍",
];

// ─── Font sizes ───────────────────────────────────────────────────────────────
export const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64];

// ─── Font families ────────────────────────────────────────────────────────────
export const FONT_FAMILIES = [
  "Inter",
  "Arial",
  "Georgia",
  "Courier New",
  "Impact",
  "Comic Sans MS",
];

// ─── Eraser Types ─────────────────────────────────────────────────────────────
export const ERASER_TYPES = {
  STROKE: "stroke",
  PRECISION: "precision",
};

// ─── Canvas Templates ─────────────────────────────────────────────────────────
export const TEMPLATES = {
  BLANK: "blank",
  DOT: "dot",
  GRID: "grid",
  RULED: "ruled",
  MATHS: "maths",
  ISOMETRIC: "isometric",
  HEXAGONAL: "hexagonal",
};

export const TEMPLATE_META = [
  { id: "blank", label: "Blank", icon: "⬜" },
  { id: "dot", label: "Dot Grid", icon: "⠿" },
  { id: "grid", label: "Grid", icon: "⊞" },
  { id: "ruled", label: "Ruled", icon: "≡" },
  { id: "maths", label: "Graph", icon: "⊟" },
  { id: "isometric", label: "Isometric", icon: "⬡" },
  { id: "hexagonal", label: "Hexagonal", icon: "⬢" },
];

// ─── Default tool settings ────────────────────────────────────────────────────
export const DEFAULT_SETTINGS = {
  tool: TOOLS.PEN,
  penStyle: PEN_STYLES.NORMAL,
  eraserType: ERASER_TYPES.STROKE,
  strokeWidth: 3,
  strokeColor: "#ffffff",
  fillColor: "transparent",
  fontSize: 18,
  fontFamily: "Inter",
  opacity: 1,
};
