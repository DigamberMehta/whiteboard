import React, { useState, useRef, useEffect } from "react";
import { COLORS, TEMPLATE_META } from "../../constants/tools";
import MenuBar from "./MenuBar";
import ContextRibbon from "./ContextRibbon";
import InviteModal from "../modals/InviteModal";
import { useTheme } from "../../context/ThemeContext";
import { gdriveAPI } from "../../services/api";
import toast from "react-hot-toast";
import {
  Undo2,
  Redo2,
  Download,
  Pencil,
  Sun,
  Moon,
  CloudUpload,
  Link2,
  Loader2,
  Check,
  Unlink,
  Paperclip,
  Copy,
  Trash2,
  Users,
  LogOut,
  UserPlus,
  ChevronDown,
  LayoutTemplate,
} from "lucide-react";
import { SiGoogledrive } from "react-icons/si";

const TOOL_NAMES = {
  select: "Select",
  pen: "Pen",
  laser: "Laser",
  eraser: "Eraser",
  line: "Line",
  rect: "Rectangle",
  circle: "Ellipse",
  triangle: "Triangle",
  arrow: "Arrow",
  text: "Text",
  sticker: "Sticker",
};

export default function TopBar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  onDownload,
  settings,
  onUpdate,
  canvasRef,
  roomId,
  addElement,
  emit,
  // Room header props
  roomInfo,
  userRole,
  roomUsers,
  user,
  onLeave,
  copyRoomId,
  // Template
  template,
  onTemplateChange,
}) {
  const { theme, toggle } = useTheme();
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const colorPickerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target))
        setShowColorPicker(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleAttachment = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = ""; // Reset file input

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgDataUrl = event.target?.result;
      if (!imgDataUrl) return;

      const img = new Image();
      img.onload = () => {
        // Get canvas center position
        const canvas = canvasRef?.current;
        if (!canvas) {
          toast.error("Canvas not ready");
          return;
        }

        // Scale image to reasonable size (max 350x350px)
        let scaledWidth = img.width;
        let scaledHeight = img.height;
        const maxDim = 350;

        if (img.width > maxDim || img.height > maxDim) {
          const ratio = Math.min(maxDim / img.width, maxDim / img.height);
          scaledWidth = img.width * ratio;
          scaledHeight = img.height * ratio;
        }

        // Use clientWidth/clientHeight (logical CSS pixels), not canvas.width (physical pixels)
        const logicalW = canvas.clientWidth || window.innerWidth;
        const logicalH = canvas.clientHeight || window.innerHeight;
        const centerX = logicalW / 2 - scaledWidth / 2;
        const centerY = logicalH / 2 - scaledHeight / 2;

        // Create image element for canvas
        const imageElement = {
          type: "image",
          dataUrl: imgDataUrl,
          x: Math.max(0, centerX),
          y: Math.max(0, centerY),
          width: scaledWidth,
          height: scaledHeight,
          originalWidth: img.width,
          originalHeight: img.height,
          timestamp: Date.now(),
          selected: false,
        };

        // Add to canvas
        addElement(imageElement);

        // Broadcast to other users via socket
        if (roomId && emit) {
          emit("draw:image", { roomId, image: imageElement });
        }

        toast.success(`Attached: ${file.name} (${img.width}×${img.height}px)`);
      };
      img.onerror = () => {
        toast.error("Failed to load image");
      };
      img.src = imgDataUrl;
    };
    reader.onerror = () => {
      toast.error("Failed to read file");
    };
    reader.readAsDataURL(file);
  };

  return (
    <header className="flex flex-col glass-sm dark:border-b dark:border-white/[0.07] border-b border-blue-100/60 shrink-0 z-50">
      {/* ── Row 0: Room Header ────────────────────────────────────────────── */}
      <div className="flex items-center h-9 px-4 gap-2 border-b border-border/40 bg-white/2 shrink-0">
        {/* Live indicator */}
        <span className="flex items-center gap-1.5 text-[9px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </span>

        {/* Room ID copy */}
        <button
          onClick={copyRoomId}
          className="flex items-center gap-1.5 font-mono text-[10px] font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 hover:border-blue-500/50 px-2.5 py-0.5 rounded-lg transition-all cursor-pointer group"
          title="Click to copy Room ID"
        >
          {roomId}
          <Copy size={9} className="opacity-60 group-hover:opacity-100" />
        </button>

        {/* Board name */}
        {roomInfo?.name && (
          <span className="hidden md:inline text-[10px] font-medium text-txt-muted truncate max-w-40 bg-white/5 px-2.5 py-0.5 rounded-full border border-border/30">
            {roomInfo.name}
          </span>
        )}

        <div className="flex-1" />

        {/* Google Drive sync badge */}
        {user?.gdriveConnected && (
          <span className="hidden sm:flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            Drive Sync
          </span>
        )}

        {/* Online users */}
        <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
          <Users size={11} />
          <span className="font-bold text-[9px]">
            {roomUsers?.length || 1} online
          </span>
        </div>

        {/* Role badge */}
        <span className="uppercase text-[8px] tracking-widest font-bold border px-2.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border-violet-500/20">
          {userRole}
        </span>

        {/* Invite button */}
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 hover:border-blue-500/40 text-blue-400 hover:text-blue-300 transition-all cursor-pointer"
          title="Invite user to whiteboard"
        >
          <UserPlus size={10} />
          Invite
        </button>

        {/* Leave button */}
        <button
          onClick={onLeave}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-400 hover:text-red-300 transition-all cursor-pointer"
        >
          <LogOut size={10} />
          Leave
        </button>
      </div>

      {/* ── Row 1: Tools ─────────────────────────────────────────────────── */}
      <div className="flex items-center h-12 px-4 gap-1 border-b border-border/50">
        {/* Brand */}
        <div className="flex items-center gap-2.5 mr-2 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center text-white font-black text-sm shrink-0 shadow-lg shadow-blue-700/30 ring-1 ring-white/20">
            W
          </div>
          <span
            className="text-sm font-extrabold tracking-tight hidden sm:block"
            style={{
              background: "linear-gradient(135deg,#1d4ed8,#2563eb,#3b82f6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Whiteboard
          </span>
        </div>

        <div className="w-px h-5 bg-border/60 mx-2" />

        <MenuBar
          onUndo={onUndo}
          onRedo={onRedo}
          onClear={onClear}
          onDownload={onDownload}
          canUndo={canUndo}
          canRedo={canRedo}
        />

        <div className="flex-1" />

        {/* Theme toggle */}
        <button
          onClick={toggle}
          title={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          className="w-9 h-9 rounded-xl flex items-center justify-center text-txt-secondary hover:bg-white/10 hover:text-txt transition-all cursor-pointer border border-transparent hover:border-border"
        >
          {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div className="w-px h-5 bg-border/60 mx-2" />

        {/* Undo / Redo */}
        <TopBtn
          onClick={onUndo}
          disabled={!canUndo}
          tip="Undo (Ctrl+Z)"
          icon={<Undo2 size={15} />}
        />
        <TopBtn
          onClick={onRedo}
          disabled={!canRedo}
          tip="Redo (Ctrl+Y)"
          icon={<Redo2 size={15} />}
        />

        <div className="w-px h-5 bg-border/60 mx-2" />

        {/* Export */}
        <button
          onClick={() => onDownload("png")}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer transition-all shadow-lg shadow-blue-700/30 active:scale-95 hover:shadow-blue-700/50 hover:scale-105"
          style={{ background: "linear-gradient(135deg,#1d4ed8,#2563eb)" }}
        >
          <Download size={13} />
          Export
        </button>

        <div className="w-px h-5 bg-border/60 mx-1" />

        {/* Attachment */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf"
          onChange={handleFileSelect}
          className="hidden"
        />
        <TopBtn
          onClick={handleAttachment}
          tip="Attach file (Images, Ctrl+Alt+A) - Click to add, then drag/resize on canvas"
          icon={<Paperclip size={15} />}
        />

        {/* Clear Canvas */}
        <TopBtn
          onClick={onClear}
          tip="Clear canvas (⚠️ Host only)"
          icon={<Trash2 size={15} />}
        />

        <div className="w-px h-5 bg-border/60 mx-1" />

        {/* Google Drive */}
        <GDriveButton canvasRef={canvasRef} roomId={roomId} />
      </div>

      {/* ── Row 2: Context Ribbon ─────────────────────────────────────────── */}
      <div className="flex items-center h-10 bg-white/[0.03] backdrop-blur-sm">
        {/* Active tool */}
        <div className="flex items-center gap-2 px-4 h-full border-r border-border/40 shrink-0">
          <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.7)] shrink-0 glow-pulse" />
          <span className="text-[10px] font-bold text-txt-secondary uppercase tracking-widest">
            {TOOL_NAMES[settings.tool] || settings.tool}
          </span>
        </div>

        {/* Color chip */}
        <div
          ref={colorPickerRef}
          className="relative flex items-center gap-1.5 px-3 h-full border-r border-border/40 shrink-0"
        >
          <button
            title={`Color: ${settings.strokeColor}`}
            className="flex items-center gap-1.5 cursor-pointer"
            onClick={() => setShowColorPicker((p) => !p)}
          >
            <div
              className="w-5 h-5 rounded-full border-2 border-white/20 shrink-0 shadow-md"
              style={{ background: settings.strokeColor }}
            />
            <Pencil size={12} className="text-txt-muted" />
          </button>

          {showColorPicker && (
            <div className="absolute top-[calc(100%+8px)] left-0 glass-elevated rounded-2xl shadow-2xl shadow-black/30 z-[200] p-3 w-48 anim-fade-down">
              <div className="grid grid-cols-5 gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      onUpdate({ strokeColor: c });
                      setShowColorPicker(false);
                    }}
                    className={`w-6 h-6 rounded-full border-2 transition-all hover:scale-110 cursor-pointer hover:shadow-lg ${settings.strokeColor === c ? "border-accent shadow-lg scale-110" : "border-white/10 dark:border-black/20"}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-border/40 pt-3">
                <label className="flex items-center justify-center gap-2 w-full text-xs font-semibold text-txt-secondary hover:text-txt cursor-pointer bg-white/5 hover:bg-white/10 py-1.5 rounded-xl border border-border/50 transition-all">
                  <span>Custom Color</span>
                  <input
                    type="color"
                    value={settings.strokeColor}
                    onChange={(e) => onUpdate({ strokeColor: e.target.value })}
                    className="w-0 h-0 opacity-0 absolute"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <ContextRibbon settings={settings} onUpdate={onUpdate} />

        {/* Template picker – right side */}
        <TemplatePicker
          template={template}
          onTemplateChange={onTemplateChange}
        />
      </div>

      {/* Invite Modal */}
      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        roomId={roomId}
        roomName={roomInfo?.name}
      />
    </header>
  );
}

function TopBtn({ onClick, disabled, tip, icon }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={tip}
      className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all
        ${
          disabled
            ? "text-txt-muted/40 cursor-not-allowed"
            : "text-txt-secondary hover:bg-white/10 hover:text-txt cursor-pointer hover:scale-105 active:scale-95"
        }`}
    >
      {icon}
    </button>
  );
}

// No custom SVGs needed — using lucide-react

// ─── Google Drive Button ─────────────────────────────────────────────────────
function GDriveButton({ canvasRef, roomId }) {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

  // Check status on mount
  useEffect(() => {
    gdriveAPI
      .getStatus()
      .then((res) => setConnected(res.data.connected))
      .catch(() => {});
  }, []);

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const res = await gdriveAPI.getAuthUrl(roomId);
      window.location.href = res.data.url;
    } catch (err) {
      toast.error("Failed to get auth URL");
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await gdriveAPI.disconnect();
      setConnected(false);
      setShowMenu(false);
      toast.success("Google Drive disconnected");
    } catch (err) {
      toast.error("Failed to disconnect");
    }
  };

  const handleSave = async () => {
    if (!canvasRef?.current) return;
    setSaving(true);
    setSaved(false);
    try {
      const imageData = canvasRef.current.toDataURL("image/png");
      await gdriveAPI.save({
        roomId: roomId || "untitled",
        imageData,
      });
      setSaved(true);
      toast.success("Saved to Google Drive!");
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      if (err.response?.status === 401) {
        toast.error("Please connect Google Drive first");
        setConnected(false);
      } else {
        toast.error("Failed to save to Drive");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!connected) {
    return (
      <button
        onClick={handleConnect}
        disabled={loading}
        title="Connect Google Drive"
        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all border border-emerald-500/30 hover:border-emerald-500 text-emerald-500 hover:bg-emerald-500/10 active:scale-95 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7.74 2L1 14L4.25 19.94L11 7.94L7.74 2ZM16.26 2L9.75 14L13 19.94L19.75 7.94L16.26 2ZM14.34 14H4.66L8 19.94H17.66L14.34 14Z" />
          </svg>
        )}
        <span className="hidden sm:inline">Connect Drive</span>
      </button>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <div className="flex items-center gap-1">
        <button
          onClick={handleSave}
          disabled={saving}
          title="Save to Google Drive"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all border border-emerald-500/30 hover:border-emerald-500 text-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/15 active:scale-95 disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={13} className="animate-spin" />
          ) : saved ? (
            <Check size={13} />
          ) : (
            <SiGoogledrive size={13} />
          )}
          <span className="hidden sm:inline">
            {saving ? "Saving…" : saved ? "Saved!" : "Save"}
          </span>
        </button>
        <button
          onClick={() => setShowMenu((p) => !p)}
          title="Google Drive options"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-emerald-500 hover:bg-emerald-500/10 cursor-pointer transition-all"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <circle cx="6" cy="2" r="1.2" />
            <circle cx="6" cy="6" r="1.2" />
            <circle cx="6" cy="10" r="1.2" />
          </svg>
        </button>
      </div>

      {showMenu && (
        <div className="absolute top-[calc(100%+6px)] right-0 glass-elevated rounded-xl shadow-2xl shadow-black/30 z-[200] p-2 min-w-[180px] anim-fade-down">
          <div className="flex items-center gap-2 px-3 py-2 text-[11px] font-semibold text-emerald-500">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]" />
            Google Drive Connected
          </div>
          <div className="mx-2 my-1 border-t border-border/40" />
          <button
            onClick={handleDisconnect}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-[11px] font-medium text-red-400 hover:bg-red-500/10 cursor-pointer transition-all"
          >
            <Unlink size={12} />
            Disconnect Google Drive
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Template Preview (mini canvas-style swatch) ─────────────────────────────
function TemplatePreviewBox({ id, size = "full" }) {
  const { theme } = useTheme();
  const small = size === "tiny";
  const w = small ? 22 : 48;
  const h = small ? 16 : 34;

  const base = {
    width: w,
    height: h,
    borderRadius: small ? 3 : 6,
    border:
      theme === "dark"
        ? "1px solid rgba(255,255,255,0.08)"
        : "1px solid rgba(148,163,184,0.3)",
    backgroundColor: theme === "dark" ? "#0b1628" : "#f8fafc",
    overflow: "hidden",
    flexShrink: 0,
    position: "relative",
  };

  const patterns = {
    blank: {},
    dot: {
      backgroundImage:
        "radial-gradient(circle, rgba(148,163,184,0.7) 1px, transparent 1px)",
      backgroundSize: small ? "5px 5px" : "7px 7px",
    },
    grid: {
      backgroundImage: [
        "linear-gradient(rgba(148,163,184,0.55) 1px, transparent 1px)",
        "linear-gradient(90deg, rgba(148,163,184,0.55) 1px, transparent 1px)",
      ].join(","),
      backgroundSize: small ? "5px 5px" : "8px 8px",
    },
    ruled: {
      backgroundImage:
        "repeating-linear-gradient(transparent, transparent 4px, rgba(99,149,255,0.5) 4px, rgba(99,149,255,0.5) 5px)",
    },
    maths: {
      backgroundImage: [
        "linear-gradient(rgba(37,99,235,0.25) 1px, transparent 1px)",
        "linear-gradient(90deg, rgba(37,99,235,0.25) 1px, transparent 1px)",
        "linear-gradient(rgba(37,99,235,0.1) 1px, transparent 1px)",
        "linear-gradient(90deg, rgba(37,99,235,0.1) 1px, transparent 1px)",
      ].join(","),
      backgroundSize: small
        ? "15px 15px, 15px 15px, 3px 3px, 3px 3px"
        : "24px 24px, 24px 24px, 6px 6px, 6px 6px",
    },
    isometric: {
      backgroundImage: [
        "repeating-linear-gradient(60deg, rgba(148,163,184,0.5) 0, rgba(148,163,184,0.5) 1px, transparent 0, transparent 50%)",
        "repeating-linear-gradient(-60deg, rgba(148,163,184,0.5) 0, rgba(148,163,184,0.5) 1px, transparent 0, transparent 50%)",
        "repeating-linear-gradient(0deg, rgba(148,163,184,0.3) 0, rgba(148,163,184,0.3) 1px, transparent 0, transparent 50%)",
      ].join(","),
      backgroundSize: small ? "6px 10px" : "10px 17px",
    },
    hexagonal: {
      backgroundImage:
        "radial-gradient(circle, rgba(148,163,184,0.6) 1.5px, transparent 1.5px)",
      backgroundSize: small ? "5px 9px" : "8px 14px",
      backgroundPosition: "0 0, 4px 7px",
    },
  };

  return <div style={{ ...base, ...patterns[id] }} />;
}

// ─── Template Picker Dropdown ─────────────────────────────────────────────────
function TemplatePicker({ template, onTemplateChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const current =
    TEMPLATE_META.find((t) => t.id === template) || TEMPLATE_META[1];

  return (
    <div
      ref={ref}
      className="relative flex items-center h-full border-l border-border/40 shrink-0"
    >
      <button
        onClick={() => setOpen((p) => !p)}
        title="Change canvas template"
        className="flex items-center gap-1.5 px-3 h-full cursor-pointer hover:bg-white/5 transition-all"
      >
        <LayoutTemplate size={13} className="text-txt-muted" />
        <TemplatePreviewBox id={template} size="tiny" />
        <span className="text-[10px] font-bold text-txt-secondary uppercase tracking-widest hidden md:block">
          {current.label}
        </span>
        <ChevronDown
          size={10}
          className={`text-txt-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute top-[calc(100%+8px)] right-0 glass-elevated rounded-2xl shadow-2xl shadow-black/30 z-200 p-3 w-64 anim-fade-down">
          <p className="text-[9px] font-bold uppercase tracking-widest text-txt-muted mb-2.5 px-0.5">
            Canvas Template
          </p>
          <div className="grid grid-cols-4 gap-2">
            {TEMPLATE_META.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  onTemplateChange(t.id);
                  setOpen(false);
                }}
                title={t.label}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 transition-all cursor-pointer ${
                  template === t.id
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-border/20 hover:border-border/60 hover:bg-white/5"
                }`}
              >
                <TemplatePreviewBox id={t.id} />
                <span className="text-[9px] font-semibold text-txt-secondary leading-none text-center">
                  {t.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
