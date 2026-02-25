import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Send,
  Paperclip,
  Image,
  Hash,
  Users,
  Video,
  SmilePlus,
  Check,
  CheckCheck,
  CornerDownRight,
} from "lucide-react";
import toast from "react-hot-toast";
import VideoCall from "../video/VideoCall";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  ChatPanel — premium real-time collaboration sidebar                        */
/* ─────────────────────────────────────────────────────────────────────────── */
export default function ChatPanel({
  messages: propMessages = [],
  onSendMessage,
  onlineUsers = [],
  currentUserId,
  roomId,
  emit,
  on,
}) {
  const isConnected = typeof onSendMessage === "function";
  const [localMsgs, setLocalMsgs] = useState([]);
  const allMessages = isConnected ? propMessages : localMsgs;

  const [input, setInput] = useState("");
  const [activeTab, setActiveTab] = useState("chat");
  const [isUploading, setIsUploading] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeout = useRef(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  /* ── Auto-scroll ────────────────────────────────────────────────────────── */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [allMessages]);

  /* ── Typing indicator ───────────────────────────────────────────────────── */
  useEffect(() => {
    if (!on) return;
    const off1 = on("chat:typing", ({ userName, typing }) => {
      setTypingUsers((prev) =>
        typing
          ? prev.includes(userName)
            ? prev
            : [...prev, userName]
          : prev.filter((u) => u !== userName),
      );
    });
    return () => off1?.();
  }, [on]);

  const handleTyping = useCallback(() => {
    if (!emit || !roomId) return;
    emit("chat:typing", { roomId, typing: true });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      emit("chat:typing", { roomId, typing: false });
    }, 1500);
  }, [emit, roomId]);

  /* ── Send text ──────────────────────────────────────────────────────────── */
  const sendText = useCallback(() => {
    const text = input.trim();
    if (!text) return;
    if (isConnected) {
      onSendMessage(text);
    } else {
      const now = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      setLocalMsgs((prev) => [
        ...prev,
        {
          id: Date.now(),
          from: "user",
          text,
          time: now,
          type: "text",
        },
      ]);
    }
    setInput("");
    emit?.("chat:typing", { roomId, typing: false });
  }, [input, isConnected, onSendMessage, emit, roomId]);

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendText();
    } else handleTyping();
  };

  /* ── Upload media ───────────────────────────────────────────────────────── */
  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = null;

    if (file.size > 4 * 1024 * 1024) {
      toast.error("Max file size is 4 MB");
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target.result;
      const now = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      if (isConnected) {
        emit?.("chat:media", {
          roomId,
          dataUrl,
          fileName: file.name,
          fileType: file.type,
        });
      } else {
        setLocalMsgs((prev) => [
          ...prev,
          {
            id: Date.now(),
            from: "user",
            text: file.name,
            media: dataUrl,
            fileType: file.type,
            time: now,
            type: "media",
          },
        ]);
      }
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  /* ── Quick replies ──────────────────────────────────────────────────────── */
  const quickSend = (text) => {
    if (isConnected) onSendMessage(text);
    else {
      const now = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      setLocalMsgs((prev) => [
        ...prev,
        { id: Date.now(), from: "user", text, time: now, type: "text" },
      ]);
    }
  };

  /* ── Derived data ───────────────────────────────────────────────────────── */
  const users = onlineUsers.length > 0 ? onlineUsers : [];
  const myUser = users.find((u) => u.userId === currentUserId);

  const TAB_ITEMS = [
    { id: "chat", icon: Hash, label: "Chat" },
    { id: "users", icon: Users, label: "People" },
    { id: "call", icon: Video, label: "Call" },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden glass-sm dark:border-l dark:border-white/[0.07] border-l border-blue-100/60 w-full">
      {/* ── Top tab bar ─────────────────────────────────────────────── */}
      <div className="shrink-0 border-b border-border/40">
        {/* Room label */}
        <div className="px-5 pt-4 pb-1 flex items-center justify-between">
          <div>
            <h3
              className="text-sm font-extrabold tracking-tight"
              style={{
                background: "linear-gradient(135deg,#1d4ed8,#2563eb)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Collaboration
            </h3>
            <p className="text-[11px] text-txt-muted mt-0.5 font-mono tracking-wider">
              {roomId}
            </p>
          </div>
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold"
            style={{
              background:
                "color-mix(in srgb, var(--color-success) 12%, transparent)",
              color: "var(--color-success)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ background: "var(--color-success)" }}
            />
            {users.length} online
          </div>
        </div>

        {/* Tabs */}
        <div className="flex mt-1">
          {TAB_ITEMS.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-[11px] font-bold transition-all cursor-pointer border-b-2
                ${
                  activeTab === id
                    ? "border-blue-500 text-blue-600 dark:text-blue-400 dark:border-blue-400"
                    : "border-transparent text-txt-muted hover:text-txt hover:border-border"
                }`}
            >
              <Icon size={14} />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ══ PEOPLE TAB ═══════════════════════════════════════════════════════ */}
      {activeTab === "users" && (
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {users.length === 0 && (
            <div className="text-center py-16 text-txt-muted text-sm">
              No one in room
            </div>
          )}
          {users.map((u, i) => (
            <div
              key={u.socketId || i}
              className="flex items-center gap-3 p-3 rounded-2xl transition-all bg-white/5 dark:bg-white/[0.04] border border-border/50 hover:bg-white/10"
            >
              <div className="relative shrink-0">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black text-white shadow-sm"
                  style={{ background: u.color || "#2563eb" }}
                >
                  {u.name?.[0]?.toUpperCase()}
                </div>
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
                  style={{
                    background: "var(--color-success)",
                    borderColor: "var(--color-surface)",
                  }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-txt truncate">
                  {u.name}
                  {u.userId === currentUserId && (
                    <span className="text-[10px] text-txt-muted font-normal ml-1">
                      (you)
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-txt-muted">Active now</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ══ CALL TAB ═════════════════════════════════════════════════════════ */}
      {activeTab === "call" && (
        <div className="flex-1 overflow-hidden">
          <VideoCall roomId={roomId} roomUsers={onlineUsers} />
        </div>
      )}

      {/* ══ CHAT TAB ═════════════════════════════════════════════════════════ */}
      {activeTab === "chat" && (
        <>
          {/* ── Avatar pile ── */}
          <div className="px-4 py-2 flex items-center gap-2 shrink-0 border-b border-border/40">
            <div className="flex -space-x-2">
              {users.slice(0, 6).map((u, i) => (
                <div
                  key={u.socketId || i}
                  title={u.name}
                  className="w-7 h-7 rounded-full border-2 border-white/20 flex items-center justify-center text-[10px] font-bold text-white shadow-md"
                  style={{
                    background: u.color || "#2563eb",
                  }}
                >
                  {u.name?.[0]?.toUpperCase()}
                </div>
              ))}
              {users.length > 6 && (
                <div className="w-7 h-7 rounded-full border-2 border-white/20 flex items-center justify-center text-[9px] font-bold bg-white/10 text-txt-muted">
                  +{users.length - 6}
                </div>
              )}
            </div>
            <span className="text-[11px] text-txt-muted ml-1">
              {users.length === 0
                ? "No one"
                : users.length === 1
                  ? "1 member"
                  : `${users.length} members`}
            </span>
          </div>

          {/* ── Messages area ── */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
            {/* Welcome pill */}
            <div className="flex justify-center mb-4">
              <span className="text-[11px] px-3 py-1 rounded-full font-medium bg-white/5 dark:bg-white/[0.06] border border-border/40 text-txt-muted">
                Chat history starts here
              </span>
            </div>

            {allMessages.map((msg, idx) => {
              const isUser = msg.from === "user";
              const isSystem = msg.from === "system";
              const prevMsg = allMessages[idx - 1];
              const isSameSender =
                prevMsg &&
                prevMsg.from === msg.from &&
                prevMsg.userName === msg.userName;
              const showName = !isUser && !isSystem && !isSameSender;

              if (isSystem)
                return (
                  <div key={msg.id} className="flex justify-center my-2">
                    <span className="text-[10px] italic px-3 py-1 rounded-full bg-white/5 dark:bg-white/[0.04] border border-border/30 text-txt-muted">
                      {msg.text}
                    </span>
                  </div>
                );

              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"} ${isSameSender ? "mt-0.5" : "mt-3"}`}
                >
                  {/* Avatar for others */}
                  {!isUser && (
                    <div className="mr-2 self-end shrink-0">
                      {!isSameSender ? (
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black text-white"
                          style={{
                            background:
                              users.find((u) => u.userId === msg.userId)
                                ?.color || "#2563eb",
                          }}
                        >
                          {msg.userName?.[0]?.toUpperCase() || "?"}
                        </div>
                      ) : (
                        <div className="w-7" />
                      )}
                    </div>
                  )}

                  <div
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[82%]`}
                  >
                    {showName && (
                      <span
                        className="text-[10px] font-bold mb-1 px-1"
                        style={{
                          color:
                            users.find((u) => u.userId === msg.userId)?.color ||
                            "var(--color-accent)",
                        }}
                      >
                        {msg.userName}
                      </span>
                    )}
                    <div
                      className={`px-4 py-2.5 text-[13px] leading-relaxed
                        ${
                          isUser
                            ? "text-white rounded-[20px] rounded-br-md shadow-lg shadow-blue-700/20"
                            : "rounded-[20px] rounded-bl-md bg-white/10 dark:bg-white/[0.08] border border-white/15 dark:border-white/10 text-txt backdrop-blur-sm"
                        }
                        ${isSameSender && isUser ? "rounded-tr-md" : ""}
                        ${isSameSender && !isUser ? "rounded-tl-md" : ""}
                      `}
                      style={
                        isUser
                          ? {
                              background:
                                "linear-gradient(135deg, #1d4ed8, #2563eb)",
                            }
                          : undefined
                      }
                    >
                      {msg.type === "media" && msg.media ? (
                        <div className="space-y-2">
                          {msg.fileType?.startsWith("image/") ? (
                            <img
                              src={msg.media}
                              alt={msg.text}
                              className="rounded-xl max-w-full cursor-pointer hover:scale-[1.02] transition-transform"
                              style={{ maxHeight: "200px", objectFit: "cover" }}
                              onClick={() => window.open(msg.media, "_blank")}
                            />
                          ) : (
                            <a
                              href={msg.media}
                              download={msg.text}
                              className="flex items-center gap-2 text-xs underline opacity-80"
                            >
                              <Paperclip size={12} />
                              {msg.text}
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      )}
                    </div>
                    <span
                      className="text-[10px] mt-1 px-1 flex items-center gap-1"
                      style={{ color: "var(--color-txt-muted)" }}
                    >
                      {msg.time}
                      {isUser && (
                        <CheckCheck
                          size={11}
                          style={{ color: "var(--color-accent)" }}
                        />
                      )}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2 mt-2 pl-9">
                <div className="flex gap-1 px-3 py-2 rounded-2xl rounded-bl-md bg-white/10 dark:bg-white/[0.06] border border-border/40 backdrop-blur-sm">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full animate-bounce"
                      style={{
                        background: "var(--color-txt-muted)",
                        animationDelay: `${i * 0.15}s`,
                      }}
                    />
                  ))}
                </div>
                <span
                  className="text-[10px]"
                  style={{ color: "var(--color-txt-muted)" }}
                >
                  {typingUsers.join(", ")}{" "}
                  {typingUsers.length === 1 ? "is" : "are"} typing...
                </span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* ── Quick replies ── */}
          <div className="px-4 py-2 flex gap-1.5 overflow-x-auto shrink-0 border-t border-border/40">
            {[
              "\uD83D\uDC4B Hi!",
              "\uD83D\uDCA1 Idea",
              "\u2705 LGTM",
              "\uD83D\uDD25 Nice!",
            ].map((q) => (
              <button
                key={q}
                onClick={() => quickSend(q)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer hover:scale-105 active:scale-95 bg-white/5 dark:bg-white/[0.06] hover:bg-blue-500/10 border border-border/50 hover:border-blue-500/30 text-txt-secondary hover:text-txt"
              >
                {q}
              </button>
            ))}
          </div>

          {/* ── Input row ── */}
          <div className="px-4 py-3 shrink-0 border-t border-border/40 bg-white/[0.02] dark:bg-white/[0.01] backdrop-blur-sm">
            <div className="flex items-end gap-2">
              {/* Attachment */}
              <label
                title="Attach file (max 4 MB)"
                className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:scale-105 bg-white/5 border border-border/50 hover:bg-blue-500/10 hover:border-blue-500/30 text-txt-secondary hover:text-blue-500"
              >
                {isUploading ? (
                  <span className="text-sm animate-spin">⏳</span>
                ) : (
                  <Paperclip size={16} />
                )}
                <input
                  type="file"
                  accept="image/*,video/*,.pdf,.doc,.txt"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>

              {/* Image */}
              <label
                title="Send image"
                className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:scale-105 bg-white/5 border border-border/50 hover:bg-blue-500/10 hover:border-blue-500/30 text-txt-secondary hover:text-blue-500"
              >
                <Image size={16} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>

              {/* Text input */}
              <div
                className="flex-1 flex items-end gap-2 rounded-2xl px-4 pb-2 transition-all border border-border/60 focus-within:border-blue-500/50 focus-within:shadow-[0_0_0_3px_rgba(37,99,235,0.1)]"
                onClick={() => inputRef.current?.focus()}
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    handleTyping();
                  }}
                  onKeyDown={handleKey}
                  placeholder="Message the team..."
                  rows={1}
                  className="flex-1 bg-transparent text-sm outline-none resize-none max-h-24 text-txt placeholder:text-txt-muted"
                  style={{ lineHeight: "1.4" }}
                />
                <button
                  onClick={sendText}
                  disabled={!input.trim()}
                  className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                  style={{
                    background: input.trim()
                      ? "linear-gradient(135deg, #1d4ed8, #2563eb)"
                      : "transparent",
                    color: input.trim() ? "white" : "var(--color-txt-muted)",
                    opacity: input.trim() ? 1 : 0.4,
                    cursor: input.trim() ? "pointer" : "not-allowed",
                    boxShadow: input.trim()
                      ? "0 4px 12px rgba(37,99,235,0.35)"
                      : "none",
                  }}
                >
                  <Send size={15} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
