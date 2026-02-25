import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Sparkles,
  Send,
  Loader2,
  Eye,
  Wand2,
  Plus,
  Trash2,
  Camera,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { askGemini, agentGemini } from "../../services/gemini";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  AIChatPanel — Gemini-powered AI assistant for the whiteboard               */
/* ─────────────────────────────────────────────────────────────────────────── */
export default function AIChatPanel({ canvasRef, onInsertElements, onClose }) {
  const [mode, setMode] = useState("ask"); // "ask" | "agent"
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const prevMessagesLength = useRef(0);

  // Auto-scroll ONLY when new message is added (not on every state change)
  useEffect(() => {
    if (messages.length > prevMessagesLength.current) {
      prevMessagesLength.current = messages.length;
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [messages]);

  // Focus input on mount and mode change
  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  // ─── Capture canvas screenshot ──────────────────────────────────────────
  const captureCanvas = useCallback(() => {
    if (!canvasRef?.current) return null;
    try {
      return canvasRef.current.toDataURL("image/png");
    } catch {
      return null;
    }
  }, [canvasRef]);

  // ─── Send message ──────────────────────────────────────────────────────
  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput("");
    // Build history for context
    const history = messages
      .filter((m) => m.type === "text")
      .map((m) => ({
        role: m.from === "user" ? "user" : "model",
        text: m.text,
      }));

    // Add user message
    const userMsg = { id: Date.now(), from: "user", text, type: "text" };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      if (mode === "ask") {
        // Capture canvas screenshot
        const screenshot = captureCanvas();
        if (!screenshot) {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              from: "ai",
              text: "Could not capture the canvas. Make sure you're on the whiteboard.",
              type: "text",
            },
          ]);
          setLoading(false);
          return;
        }

        const response = await askGemini(screenshot, text, history);
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + 1, from: "ai", text: response, type: "text" },
        ]);
      } else {
        // Agent mode — auto-insert elements to canvas
        const elements = await agentGemini(text, history);

        // Generate a unique groupId for this batch of elements
        const groupId = `ai-group-${Date.now()}`;

        // Insert elements directly onto the canvas with groupId
        if (onInsertElements && elements.length > 0) {
          elements.forEach((el) => onInsertElements({ ...el, groupId }));
        }

        // Show clean confirmation in chat
        const typeList = elements.map((el) => el.type).join(", ");
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            from: "ai",
            text: `✓ Inserted ${elements.length} element${elements.length !== 1 ? "s" : ""} to canvas (${typeList}). Use the **Select** tool to move or resize them.`,
            type: "text",
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          from: "ai",
          text: `Error: ${err.message}`,
          type: "error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, mode, messages, captureCanvas]);

  // ─── Clear chat ─────────────────────────────────────────────────────────
  const clearChat = () => {
    setMessages([]);
  };

  // ─── Key handler ────────────────────────────────────────────────────────
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 glass-sm shrink-0">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
            }}
          >
            <Sparkles size={14} className="text-white" />
          </div>
          <span
            className="text-[11px] font-bold uppercase tracking-widest"
            style={{
              background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            AI Assistant
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={clearChat}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-txt-muted hover:bg-white/10 hover:text-orange-400 transition-all cursor-pointer"
            title="Clear chat"
          >
            <Trash2 size={12} />
          </button>
          <button
            onClick={onClose}
            className="w-6 h-6 rounded-lg flex items-center justify-center text-txt-muted hover:bg-red-500/15 hover:text-red-400 transition-all cursor-pointer"
            title="Close"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* ── Mode Switcher ──────────────────────────────────────────────── */}
      <div className="flex gap-1 px-3 py-2 border-b border-border/30 shrink-0">
        <ModeTab
          active={mode === "ask"}
          icon={<Eye size={13} />}
          label="Ask"
          desc="Analyze canvas"
          onClick={() => setMode("ask")}
        />
        <ModeTab
          active={mode === "agent"}
          icon={<Wand2 size={13} />}
          label="Agent"
          desc="Draw shapes"
          onClick={() => setMode("agent")}
        />
      </div>

      {/* ── Messages ───────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {messages.length === 0 && <EmptyState mode={mode} />}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-txt-muted text-xs py-2">
            <Loader2 size={14} className="animate-spin text-indigo-400" />
            <span>
              {mode === "ask" ? "Analyzing canvas..." : "Generating shapes..."}
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input ──────────────────────────────────────────────────────── */}
      <div className="px-3 py-3 border-t border-border/30 shrink-0">
        {mode === "ask" && (
          <div className="flex items-center gap-1.5 mb-2 text-[10px] text-txt-muted/70"></div>
        )}
        <div className="flex items-center gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === "ask"
                ? "Ask about the canvas..."
                : "Describe what to draw..."
            }
            rows={1}
            className="flex-1 bg-white/[0.06] border border-border/30 rounded-xl px-3 py-2 text-sm text-txt resize-none outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all placeholder:text-txt-muted/50"
            style={{ maxHeight: "80px" }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0
              ${
                input.trim() && !loading
                  ? "text-white shadow-lg shadow-indigo-500/30 hover:scale-105 active:scale-95"
                  : "bg-white/[0.06] text-txt-muted/40 cursor-not-allowed"
              }`}
            style={
              input.trim() && !loading
                ? { background: "linear-gradient(135deg, #8b5cf6, #6366f1)" }
                : {}
            }
          >
            {loading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Send size={15} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Mode Tab ──────────────────────────────────────────────────────────── */
function ModeTab({ active, icon, label, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition-all cursor-pointer
        ${
          active
            ? "text-white shadow-md"
            : "text-txt-muted hover:bg-white/[0.06] hover:text-txt"
        }`}
      style={
        active
          ? { background: "linear-gradient(135deg, #8b5cf6, #6366f1)" }
          : {}
      }
    >
      {icon}
      <div className="text-left">
        <div className="font-semibold leading-tight">{label}</div>
        <div
          className={`text-[9px] leading-tight ${active ? "text-white/70" : "text-txt-muted/60"}`}
        >
          {desc}
        </div>
      </div>
    </button>
  );
}

/* ─── Empty State ──────────────────────────────────────────────────────── */
function EmptyState({ mode }) {
  const suggestions =
    mode === "ask"
      ? [
          "What's drawn on the canvas?",
          "Solve the equation on the board",
          "Explain this diagram",
          "How can I improve this?",
        ]
      : [
          "Draw a flowchart for login flow",
          "Create a simple house",
          "Draw a mind map about AI",
          "Add 3 colorful circles",
        ];

  return (
    <div className="flex flex-col items-center justify-center py-6 text-center">
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
        style={{
          background: "linear-gradient(135deg, #8b5cf620, #6366f120)",
        }}
      >
        {mode === "ask" ? (
          <Eye size={22} className="text-indigo-400" />
        ) : (
          <Wand2 size={22} className="text-indigo-400" />
        )}
      </div>
      <p className="text-xs text-txt-muted mb-3">
        {mode === "ask"
          ? "Ask AI to analyze your whiteboard"
          : "Tell AI what to draw for you"}
      </p>
      <div className="flex flex-wrap gap-1.5 justify-center max-w-[280px]">
        {suggestions.map((s) => (
          <span
            key={s}
            className="text-[10px] px-2.5 py-1 rounded-full bg-white/[0.06] text-txt-muted/70 border border-border/20"
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── Message Bubble ───────────────────────────────────────────────────── */
function MessageBubble({ msg }) {
  const isUser = msg.from === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed
          ${
            isUser
              ? "text-white rounded-br-md"
              : msg.type === "error"
                ? "bg-red-500/10 text-red-300 border border-red-500/20 rounded-bl-md"
                : "bg-white/[0.06] text-txt border border-border/20 rounded-bl-md"
          }`}
        style={
          isUser
            ? { background: "linear-gradient(135deg, #8b5cf6, #6366f1)" }
            : {}
        }
      >
        {/* Render markdown with LaTeX support */}
        {isUser ? (
          <div>{msg.text}</div>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkMath]}
            rehypePlugins={[rehypeKatex]}
            components={{
              p: ({ node, ...props }) => (
                <p className="mb-2 last:mb-0" {...props} />
              ),
              ul: ({ node, ...props }) => (
                <ul
                  className="list-disc list-inside mb-2 space-y-1"
                  {...props}
                />
              ),
              ol: ({ node, ...props }) => (
                <ol
                  className="list-decimal list-inside mb-2 space-y-1"
                  {...props}
                />
              ),
              li: ({ node, ...props }) => (
                <li className="text-inherit" {...props} />
              ),
              strong: ({ node, ...props }) => (
                <strong className="font-semibold" {...props} />
              ),
              code: ({ node, inline, ...props }) =>
                inline ? (
                  <code
                    className="bg-black/20 px-1.5 py-0.5 rounded text-[11px] font-mono text-emerald-300/80"
                    {...props}
                  />
                ) : (
                  <code
                    className="block bg-black/20 rounded-lg px-3 py-2 my-1.5 text-[11px] overflow-x-auto font-mono text-emerald-300/90"
                    {...props}
                  />
                ),
              h1: ({ node, ...props }) => (
                <h1 className="text-base font-bold mb-2 mt-2" {...props} />
              ),
              h2: ({ node, ...props }) => (
                <h2 className="text-sm font-bold mb-2 mt-2" {...props} />
              ),
              h3: ({ node, ...props }) => (
                <h3 className="text-sm font-semibold mb-1 mt-1" {...props} />
              ),
            }}
          >
            {msg.text}
          </ReactMarkdown>
        )}
      </div>
    </div>
  );
}
