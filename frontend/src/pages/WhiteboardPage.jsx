import React, { useState, useCallback, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCanvas } from "../hooks/useCanvas";
import { useDraggable } from "../hooks/useDraggable";
import { DEFAULT_SETTINGS } from "../constants/tools";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { roomAPI, gdriveAPI } from "../services/api";
import WhiteboardCanvas from "../components/canvas/WhiteboardCanvas";
import StatusBar from "../components/canvas/StatusBar";
import QuickMenu from "../components/canvas/QuickMenu";
import LeftSidebar from "../components/toolbar/LeftSidebar";
import TopBar from "../components/toolbar/TopBar";
import ChatPanel from "../components/chat/ChatPanel";
import VideoCall from "../components/video/VideoCall";
import AIChatPanel from "../components/ai/AIChatPanel";
import { X, Video, MessageCircle, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

export default function WhiteboardPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { joinRoom, leaveRoom, roomUsers, emit, on, off, connected } =
    useSocket();

  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    strokeColor: theme === "dark" ? "#ffffff" : "#0f172a",
  }));
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [roomInfo, setRoomInfo] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [userRole, setUserRole] = useState("participant");
  const [remoteCursors, setRemoteCursors] = useState({}); // { userId: { x, y, name } }
  const [quickMenu, setQuickMenu] = useState(null); // { x, y } or null
  const [showFloatingVideo, setShowFloatingVideo] = useState(false);
  const [textInput, setTextInput] = useState(null); // { pos, settings } when active
  const [aiActive, setAiActive] = useState(false); // Show AI in right sidebar instead of chat
  const [template, setTemplate] = useState("dot"); // Canvas background template

  // Draggable video window
  const videoDraggable = useDraggable(window.innerWidth - 370, 100);

  // Sync color with theme
  useEffect(() => {
    if (settings.strokeColor === "#ffffff" && theme === "light") {
      updateSettings({ strokeColor: "#0f172a" });
    } else if (settings.strokeColor === "#0f172a" && theme === "dark") {
      updateSettings({ strokeColor: "#ffffff" });
    }
  }, [theme]);

  const updateSettings = useCallback((updates) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const handleElementAdded = useCallback(
    (newElement) => {
      if (roomId && connected) {
        emit("draw:stroke", { roomId, stroke: newElement });
      }
    },
    [roomId, connected, emit],
  );

  const {
    canvasRef,
    overlayRef,
    undo,
    redo,
    clearCanvas,
    downloadCanvas,
    removeLatestDots,
    elements,
    canUndo,
    canRedo,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    addElement,
    setElements,
  } = useCanvas(settings, handleElementAdded, emit, roomId, setTextInput);

  // ─── Handle text input submission ──────────────────────────────────────────
  const handleTextSubmit = useCallback(
    (text) => {
      if (!text || !textInput) return;
      const newEl = {
        type: "text",
        text,
        points: [textInput.pos],
        settings: textInput.settings,
        timestamp: Date.now(),
      };
      setElements((prev) => [...prev, newEl]);
      handleElementAdded(newEl);
      setTextInput(null);
    },
    [textInput, setElements, handleElementAdded],
  );

  // ─── Google Drive Autosave ────────────────────────────────────────────────
  useEffect(() => {
    if (!user?.gdriveConnected || elements.length === 0) return;

    const timer = setTimeout(async () => {
      if (!canvasRef.current) return;
      try {
        const imageData = canvasRef.current.toDataURL("image/png");
        await gdriveAPI.save({
          roomId: roomId || "untitled",
          imageData,
        });
        console.log("Autosaved to Google Drive");
      } catch (err) {
        console.error("Autosave to GDrive failed", err);
      }
    }, 5000); // 5s debounce

    return () => clearTimeout(timer);
  }, [elements, user?.gdriveConnected, roomId, canvasRef]);

  // ─── Join room on mount ────────────────────────────────────────────────────
  useEffect(() => {
    if (!roomId) return;

    // Fetch room details
    roomAPI
      .joinRoom(roomId)
      .then((res) => {
        setRoomInfo(res.data.room);
        // Determine role
        const myParticipant = res.data.room.participants?.find(
          (p) => p.user?._id === user?._id,
        );
        setUserRole(myParticipant?.role || "participant");

        // Load existing session data
        if (res.data.session) {
          if (res.data.session.strokes?.length > 0) {
            setElements(
              res.data.session.strokes.filter((s) => s.type !== "laser"),
            );
          }
          if (res.data.session.chatMessages?.length > 0) {
            setChatMessages(
              res.data.session.chatMessages.map((m, i) => ({
                id: i,
                from: m.userId === user?._id ? "user" : "other",
                text: m.text,
                userName: m.userName,
                time: new Date(m.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              })),
            );
          }
        }
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to join room");
        navigate("/dashboard");
      });

    // Join socket room
    if (connected) {
      joinRoom(roomId);
    }

    return () => leaveRoom();
  }, [roomId, connected]);

  // ─── Socket listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!connected) return;

    // Receive strokes from others
    const cleanup1 = on("draw:stroke", ({ stroke }) => {
      if (stroke) {
        if (stroke.type === "laser" && stroke.points?.length > 0) {
          const now = Date.now();
          const lastTime = stroke.points[stroke.points.length - 1].time || now;
          const diff = now - lastTime;
          stroke.points = stroke.points.map((p) => ({
            ...p,
            time: (p.time || now) + diff,
          }));
        }
        addElement(stroke);
      }
    });

    // Receive undo from others
    const cleanup2 = on("draw:undo", () => {
      undo();
    });

    // Receive clear from others
    const cleanup3 = on("draw:clear", () => {
      clearCanvas();
    });

    // Receive chat messages
    const cleanup4 = on("chat:message", (msg) => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          from: msg.userId === user?._id ? "user" : "other",
          text: msg.text,
          userName: msg.userName,
          time: new Date(msg.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    });

    // User joined notification
    const cleanup5 = on("room:user-joined", ({ name }) => {
      toast(`${name} joined the room`, { icon: "👋" });
    });

    // User left notification
    const cleanup6 = on("room:user-left", ({ name }) => {
      toast(`${name} left the room`, { icon: "👋" });
    });

    // Receive cursor moves
    const cleanup7 = on("cursor:move", (data) => {
      setRemoteCursors((prev) => ({
        ...prev,
        [data.userId]: { x: data.x, y: data.y, name: data.name },
      }));
    });

    // Receive media messages from others
    const cleanup8 = on("chat:media", (data) => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          from: data.userId === user?._id ? "user" : "other",
          userName: data.userName,
          text: data.fileName,
          media: data.dataUrl,
          fileType: data.fileType,
          time: new Date(data.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          type: "media",
        },
      ]);
    });

    // Receive session data (strokes) from server on join
    const cleanup9 = on("room:session", ({ strokes }) => {
      if (strokes?.length > 0) {
        setElements(
          strokes
            .filter((s) => s.type !== "laser")
            .map((s) => ({ ...s, selected: false })),
        );
      }
    });

    // Receive images from others
    const cleanup10 = on("draw:image", ({ image }) => {
      if (image) {
        addElement({ ...image, selected: false });
      }
    });

    // Receive image updates from others
    const cleanup11 = on("draw:image-update", ({ image }) => {
      if (image) {
        setElements((prev) =>
          prev.map((el) =>
            el.timestamp === image.timestamp
              ? { ...image, selected: false }
              : el,
          ),
        );
      }
    });

    // Receive image deletions from others
    const cleanup12 = on("draw:image-delete", ({ timestamp }) => {
      setElements((prev) => prev.filter((el) => el.timestamp !== timestamp));
    });

    return () => {
      cleanup1?.();
      cleanup2?.();
      cleanup3?.();
      cleanup4?.();
      cleanup5?.();
      cleanup6?.();
      cleanup7?.();
      cleanup8?.();
      cleanup9?.();
      cleanup10?.();
      cleanup11?.();
      cleanup12?.();
    };
  }, [connected, on, off, addElement, undo, clearCanvas, user, setElements]);

  // ─── Handle draggable video window ─────────────────────────────────────────
  useEffect(() => {
    if (!showFloatingVideo) return;
    document.addEventListener("mousemove", videoDraggable.handleMouseMove);
    document.addEventListener("mouseup", videoDraggable.handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", videoDraggable.handleMouseMove);
      document.removeEventListener("mouseup", videoDraggable.handleMouseUp);
    };
  }, [showFloatingVideo, videoDraggable]);

  // ─── Wrap canvas actions to also broadcast ─────────────────────────────────
  const handleDraw = useCallback(
    (e) => {
      handlePointerDown(e);
    },
    [handlePointerDown],
  );

  const handleDoubleClick = useCallback(
    (e) => {
      e.preventDefault();
      setQuickMenu({ x: e.clientX, y: e.clientY });
      // Remove accidental dots left by the two mouse clicks that trigger a double-click event
      const removedCount = removeLatestDots();
      if (removedCount > 0) {
        for (let i = 0; i < removedCount; i++) {
          emit("undo", { roomId });
        }
      }
    },
    [emit, roomId, removeLatestDots],
  );

  const handleDrawEnd = useCallback(
    (e) => {
      handlePointerUp(e);
      // Broadcast the last element after it's been added
      // This is handled via a useEffect in useCanvas that we wire up
    },
    [handlePointerUp],
  );

  const handleUndo = useCallback(() => {
    undo();
    if (roomId) emit("draw:undo", { roomId });
  }, [undo, emit, roomId]);

  const handleRedo = useCallback(() => {
    redo();
    if (roomId) emit("draw:redo", { roomId });
  }, [redo, emit, roomId]);

  const handleClear = useCallback(() => {
    if (userRole !== "host") {
      return toast.error("Only the host can clear the board");
    }
    clearCanvas();
    if (roomId) emit("draw:clear", { roomId });
  }, [clearCanvas, emit, roomId, userRole]);

  const handleSendChat = useCallback(
    (text) => {
      if (roomId && text.trim()) {
        emit("chat:message", { roomId, text: text.trim() });
      }
    },
    [emit, roomId],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
        return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "z") {
        e.preventDefault();
        handleUndo();
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "y" || (e.shiftKey && e.key === "z"))
      ) {
        e.preventDefault();
        handleRedo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        setShowRightSidebar((s) => !s);
      } // Delete selected image
      if (e.key === "Delete" || e.key === "Backspace") {
        const selectedImage = elements.find(
          (el) => el.selected && el.type === "image",
        );
        if (selectedImage) {
          e.preventDefault();
          setElements((prev) =>
            prev.filter((el) => el.timestamp !== selectedImage.timestamp),
          );
          if (roomId && connected) {
            emit("draw:image-delete", {
              roomId,
              timestamp: selectedImage.timestamp,
            });
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleUndo, handleRedo, elements, setElements, roomId, connected, emit]);

  // Track mouse for status bar
  const trackMouse = useCallback(
    (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pos = {
        x: Math.round(e.clientX - rect.left),
        y: Math.round(e.clientY - rect.top),
      };
      setMousePos(pos);
      handlePointerMove(e);

      // Broadcast cursor with slight throttle
      if (roomId && connected && Date.now() % 3 === 0) {
        emit("cursor:move", { roomId, ...pos });
      }
    },
    [handlePointerMove, canvasRef, roomId, connected, emit],
  );

  const handleLeaveRoom = () => {
    leaveRoom();
    navigate("/dashboard");
  };

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    toast.success("Room ID copied!");
  };

  // ─── AI panel helpers ───────────────────────────────────────────────────
  const toggleAI = useCallback(() => {
    setShowRightSidebar(true);
    setAiActive((s) => !s);
  }, []);

  // Counter to ensure unique timestamps for AI elements
  const aiElementCounter = useRef(0);

  const handleInsertAIElement = useCallback(
    (element) => {
      if (!element) return;
      // Add unique timestamp for proper element tracking and selection
      const elementWithTimestamp = {
        ...element,
        timestamp: Date.now() + aiElementCounter.current++,
      };
      addElement(elementWithTimestamp);
      if (roomId && connected) {
        emit("draw:stroke", { roomId, stroke: elementWithTimestamp });
      }
    },
    [addElement, roomId, connected, emit],
  );

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#f0f4ff] dark:bg-[#050d1a] dark:text-white">
      <TopBar
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClear={handleClear}
        onDownload={downloadCanvas}
        settings={settings}
        onUpdate={updateSettings}
        canvasRef={canvasRef}
        roomId={roomId}
        addElement={addElement}
        emit={emit}
        roomInfo={roomInfo}
        userRole={userRole}
        roomUsers={roomUsers}
        user={user}
        onLeave={handleLeaveRoom}
        copyRoomId={copyRoomId}
        template={template}
        onTemplateChange={setTemplate}
      />

      <div className="flex flex-1 overflow-hidden relative">
        <LeftSidebar
          settings={settings}
          onUpdate={updateSettings}
          onToggleAI={toggleAI}
          aiOpen={aiActive}
        />

        <main className="flex-1 flex flex-col relative overflow-hidden">
          <WhiteboardCanvas
            canvasRef={canvasRef}
            overlayRef={overlayRef}
            onPointerDown={handleDraw}
            onPointerMove={trackMouse}
            onPointerUp={handleDrawEnd}
            onDoubleClick={handleDoubleClick}
            activeTool={settings.tool}
            settings={settings}
            remoteCursors={remoteCursors}
            textInput={textInput}
            onTextSubmit={handleTextSubmit}
            template={template}
          />
          {quickMenu && (
            <QuickMenu
              position={quickMenu}
              settings={settings}
              onUpdate={(updates) => {
                updateSettings(updates);
              }}
              onClose={() => setQuickMenu(null)}
            />
          )}

          {/* Floating Video Call Window */}
          {showFloatingVideo && (
            <div
              ref={videoDraggable.dragRef}
              style={{
                position: "fixed",
                left: `${videoDraggable.pos.x}px`,
                top: `${videoDraggable.pos.y}px`,
                zIndex: 100,
              }}
              className="w-80 h-64 rounded-lg overflow-hidden shadow-2xl flex flex-col bg-bg-primary border border-border-light dark:border-border-dark"
            >
              {/* Draggable Header */}
              <div
                onMouseDown={videoDraggable.handleMouseDown}
                className="w-full h-10 bg-[#1c4ed8] flex items-center justify-between px-4 cursor-grab active:cursor-grabbing select-none"
              >
                <div className="flex items-center gap-2">
                  <Video size={13} className="text-white/80" />
                  <span className="text-sm font-bold text-white">
                    Video Call
                  </span>
                </div>
                <button
                  onClick={() => setShowFloatingVideo(false)}
                  className="w-6 h-6 rounded-lg bg-white/15 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
                  title="Close video window"
                >
                  <X size={12} className="text-white" />
                </button>
              </div>

              {/* Video Content */}
              <div className="flex-1 overflow-hidden">
                <VideoCall />
              </div>
            </div>
          )}
        </main>

        {/* ── Right Sidebar: Chat or AI ──────────────────────────────────────── */}
        {showRightSidebar && (
          <aside className="w-90 h-full hidden lg:flex flex-col anim-slide-left z-40 relative shrink-0">
            {/* Tab Switcher */}
            <div className="flex gap-2 px-4 pt-3 pb-2 border-b border-border/30 bg-white/60 dark:bg-white/3">
              <button
                onClick={() => setAiActive(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  !aiActive
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                    : "text-txt-muted hover:bg-white/5"
                }`}
              >
                <MessageCircle size={16} />
                Chat
              </button>
              <button
                onClick={() => setAiActive(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  aiActive
                    ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                    : "text-txt-muted hover:bg-white/5"
                }`}
              >
                <Sparkles size={16} />
                AI
              </button>
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-hidden">
              {aiActive ? (
                <AIChatPanel
                  canvasRef={canvasRef}
                  onInsertElements={handleInsertAIElement}
                  onClose={() => setShowRightSidebar(false)}
                />
              ) : (
                <ChatPanel
                  messages={chatMessages}
                  onSendMessage={handleSendChat}
                  onlineUsers={roomUsers}
                  currentUserId={user?._id}
                  roomId={roomId}
                  emit={emit}
                  on={on}
                />
              )}
            </div>

            <button
              onClick={() => setShowRightSidebar(false)}
              className="absolute top-1/2 -left-4 w-8 h-8 rounded-full bg-white dark:bg-[#0d1b33] border border-slate-200 dark:border-white/10 shadow-md flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-[#1c4ed8] dark:hover:text-blue-400 hover:border-[#1c4ed8]/30 transition-all cursor-pointer z-50 transform -translate-y-1/2 hover:scale-110"
            >
              <ChevronRightIcon />
            </button>
          </aside>
        )}

        {!showRightSidebar && (
          <button
            onClick={() => setShowRightSidebar(true)}
            className="absolute top-4 right-4 w-11 h-11 rounded-2xl bg-white dark:bg-[#0d1b33] border border-slate-200 dark:border-white/10 shadow-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#1c4ed8] dark:hover:text-blue-400 hover:border-[#1c4ed8]/30 transition-all cursor-pointer z-50 hover:scale-110 active:scale-95"
            title="Open Chat"
          >
            <ChatIcon />
          </button>
        )}
      </div>

      <StatusBar settings={settings} mousePos={mousePos} />
    </div>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
