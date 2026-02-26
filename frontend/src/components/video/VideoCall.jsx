import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useSocket } from "../../context/SocketContext";
import { useAuth } from "../../context/AuthContext";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Phone,
  Minimize2,
  Maximize2,
  Users,
  ChevronDown,
  ScreenShare,
  ScreenShareOff,
} from "lucide-react";
import toast from "react-hot-toast";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

/**
 * Group video call via mesh WebRTC.
 * Each participant is a { socketId, userId, name, color, stream, pc } entry in peersRef.
 */
export default function VideoCall({ roomId, roomUsers }) {
  const { user } = useAuth();
  const { emit, on } = useSocket();

  // ── State ─────────────────────────────────────────────────────────────────
  const [callActive, setCallActive] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null); // { from, fromName, fromSocketId, offer }
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState([]); // [{ socketId, name, color, stream }]
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  // ── Refs ──────────────────────────────────────────────────────────────────
  // ── Refs ──────────────────────────────────────────────────────────────────
  const localStreamRef = useRef(null);
  // Map: socketId -> { pc: RTCPeerConnection, name, color }
  const peersRef = useRef(new Map());

  // ── Helper: create a single PC for one remote peer ────────────────────────
  const createPC = useCallback(
    (remoteSocketId, remoteName, remoteColor, stream) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      // Add local tracks
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      // When we receive remote track, update state
      pc.ontrack = (evt) => {
        const remoteStream = evt.streams[0];
        setRemoteStreams((prev) => {
          const exists = prev.find((r) => r.socketId === remoteSocketId);
          if (exists)
            return prev.map((r) =>
              r.socketId === remoteSocketId
                ? { ...r, stream: remoteStream }
                : r,
            );
          return [
            ...prev,
            {
              socketId: remoteSocketId,
              name: remoteName,
              color: remoteColor,
              stream: remoteStream,
            },
          ];
        });
      };

      // ICE candidates
      pc.onicecandidate = (evt) => {
        if (evt.candidate) {
          emit("call:ice", {
            toSocketId: remoteSocketId,
            candidate: evt.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
          removePeer(remoteSocketId);
        }
      };

      peersRef.current.set(remoteSocketId, {
        pc,
        name: remoteName,
        color: remoteColor,
      });
      return pc;
    },
    [emit],
  );

  // ── Remove a peer ─────────────────────────────────────────────────────────
  const removePeer = useCallback((socketId) => {
    const peer = peersRef.current.get(socketId);
    if (peer) {
      peer.pc.close();
      peersRef.current.delete(socketId);
    }
    setRemoteStreams((prev) => prev.filter((r) => r.socketId !== socketId));
  }, []);

  // ── Get local media ───────────────────────────────────────────────────────
  const getMedia = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localStreamRef.current = stream;
    setLocalStream(stream);
    return stream;
  }, []);

  // ── Start group call ──────────────────────────────────────────────────────
  const startCall = useCallback(async () => {
    try {
      const stream = await getMedia();
      setCallActive(true);

      // Create offer for ALL other users in the room
      const others = roomUsers.filter((u) => u.userId !== user?._id);
      if (others.length === 0) {
        toast("No one else in the room yet", { icon: "🤷" });
        return;
      }

      for (const peer of others) {
        const pc = createPC(peer.socketId, peer.name, peer.color, stream);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        // Send uniquely generated offer directly to this peer
        emit("call:offer", { toSocketId: peer.socketId, offer });
      }
      toast.success("Call started — waiting for others to join");
    } catch (err) {
      console.error("Start call err:", err);
      toast.error("Could not access camera/mic");
      endCall();
    }
  }, [roomUsers, user, getMedia, createPC, emit, roomId]);

  // ── End call ─────────────────────────────────────────────────────────────
  const endCall = useCallback(() => {
    peersRef.current.forEach((peer) => peer.pc.close());
    peersRef.current.clear();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStreams([]);
    setCallActive(false);
    setIncomingCall(null);
    emit("call:end", { roomId });
  }, [emit, roomId]);

  // ── Accept incoming call ──────────────────────────────────────────────────
  const acceptCall = useCallback(async () => {
    if (!incomingCall) return;
    try {
      const stream = await getMedia();
      setCallActive(true);

      const { fromSocketId, fromName, from, offer } = incomingCall;
      const color =
        roomUsers.find((u) => u.userId === from)?.color || "#2563eb";
      const pc = createPC(fromSocketId, fromName, color, stream);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      emit("call:answer", { toSocketId: fromSocketId, answer });
      setIncomingCall(null);
      toast.success(`Joined call with ${fromName}`);
    } catch (err) {
      console.error("Accept call err:", err);
      toast.error("Could not join call");
    }
  }, [incomingCall, getMedia, createPC, emit, roomUsers]);

  // ── Reject call ───────────────────────────────────────────────────────────
  const rejectCall = useCallback(() => {
    if (incomingCall)
      emit("call:end", { toSocketId: incomingCall.fromSocketId });
    setIncomingCall(null);
  }, [incomingCall, emit]);

  // ── Controls ──────────────────────────────────────────────────────────────
  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setIsMuted((m) => !m);
  };
  const toggleVideo = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setIsVideoOff((v) => !v);
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
        const camTrack = camStream.getVideoTracks()[0];

        peersRef.current.forEach((peer) => {
          const sender = peer.pc
            .getSenders()
            .find((s) => s.track?.kind === "video");
          if (sender) sender.replaceTrack(camTrack);
        });

        const oldTrack = localStreamRef.current.getVideoTracks()[0];
        if (oldTrack) {
          oldTrack.stop();
          localStreamRef.current.removeTrack(oldTrack);
        }

        localStreamRef.current.addTrack(camTrack);
        camTrack.enabled = !isVideoOff;

        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
        setIsScreenSharing(false);
      } catch (err) {
        console.error("Revert camera err:", err);
      }
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const screenTrack = screenStream.getVideoTracks()[0];

        screenTrack.onended = () => {
          toggleScreenShare(); // Auto-revert to camera if stopped via browser UI
        };

        peersRef.current.forEach((peer) => {
          const sender = peer.pc
            .getSenders()
            .find((s) => s.track?.kind === "video");
          if (sender) sender.replaceTrack(screenTrack);
        });

        const oldTrack = localStreamRef.current.getVideoTracks()[0];
        if (oldTrack) {
          oldTrack.stop();
          localStreamRef.current.removeTrack(oldTrack);
        }

        localStreamRef.current.addTrack(screenTrack);
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
        setIsScreenSharing(true);
        setIsVideoOff(false);

        // Maximize if minimzed so they see what they share
        if (minimized) setMinimized(false);
      } catch (err) {
        toast.error("Could not share screen");
      }
    }
  };

  // ── Socket listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    const off1 = on(
      "call:offer",
      async ({ from, fromName, fromSocketId, offer }) => {
        // If we're in a call already, auto-join (group call)
        if (callActive) {
          const stream = localStreamRef.current;
          if (!stream) return;
          const color =
            roomUsers.find((u) => u.userId === from)?.color || "#2563eb";
          const pc = createPC(fromSocketId, fromName, color, stream);
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          emit("call:answer", { toSocketId: fromSocketId, answer });
          return;
        }
        // Otherwise show incoming call modal
        setIncomingCall({ from, fromName, fromSocketId, offer });
      },
    );

    const off2 = on("call:answer", async ({ from, fromSocketId, answer }) => {
      const peer = peersRef.current.get(fromSocketId);
      if (peer) {
        await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    const off3 = on("call:ice", async ({ fromSocketId, candidate }) => {
      const peer = peersRef.current.get(fromSocketId);
      if (peer && candidate) {
        try {
          await peer.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (_) {}
      }
    });

    const off4 = on("call:end", ({ fromSocketId }) => {
      if (fromSocketId) {
        removePeer(fromSocketId);
        toast("A participant left the call", { icon: "📵" });
      } else {
        // Full call ended
        endCall();
        toast("Call ended", { icon: "📵" });
      }
    });

    return () => {
      off1?.();
      off2?.();
      off3?.();
      off4?.();
    };
  }, [on, callActive, createPC, emit, removePeer, endCall, roomUsers]);

  // Sync call status to server
  useEffect(() => {
    emit("call:status-update", { roomId, isInCall: callActive });
  }, [callActive, emit, roomId]);

  // ─────────────────────────────────────────────────────────────────────────
  const otherUsers = roomUsers.filter((u) => u.userId !== user?._id);
  const totalParticipants = remoteStreams.length + (callActive ? 1 : 0);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* ── Incoming Call Modal ─────────────────────────────────────────── */}
      {incomingCall && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 backdrop-blur-md">
          <div className="bg-slate-800 rounded-3xl p-8 shadow-2xl border border-slate-600/50 flex flex-col items-center gap-6 w-80 animate-bounce-subtle">
            {/* Animated ring */}
            <div className="relative">
              <div className="absolute inset-0 rounded-full animate-ring" />
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-white shadow-xl relative z-10"
                style={{
                  background: `linear-gradient(135deg, #1d4ed8, #2563eb)`,
                }}
              >
                {incomingCall.fromName?.[0]?.toUpperCase() || "?"}
              </div>
            </div>
            <div className="text-center">
              <p className="text-white font-black text-xl">
                {incomingCall.fromName}
              </p>
              <p className="text-slate-400 text-sm mt-1 flex items-center justify-center gap-2">
                <Video size={14} />
                Incoming video call
              </p>
            </div>
            <div className="flex gap-6">
              <button
                onClick={rejectCall}
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg cursor-pointer transition-all active:scale-90 hover:scale-110"
              >
                <PhoneOff className="text-white" size={24} />
              </button>
              <button
                onClick={acceptCall}
                className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center shadow-lg cursor-pointer transition-all active:scale-90 hover:scale-110 animate-ring"
              >
                <Phone className="text-white" size={24} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Active Call Panel ───────────────────────────────────────────── */}
      {callActive &&
        (fullscreen ? (
          createPortal(
            <div className="fixed inset-0 z-[9999] overflow-hidden border-0 shadow-2xl bg-slate-950 flex flex-col">
              {/* ── Fullscreen header ── */}
              <div className="flex items-center justify-between px-4 py-3 bg-slate-900/80 backdrop-blur border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-white text-xs font-bold">
                    Live Call
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Users size={11} /> {totalParticipants}
                  </span>
                </div>
                <button
                  onClick={() => setFullscreen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  title="Exit fullscreen"
                >
                  <Minimize2 size={16} />
                </button>
              </div>
              {/* Video grid fills remaining height */}
              <div
                className={`flex-1 grid gap-1 p-2 bg-black overflow-auto ${
                  remoteStreams.length === 0
                    ? "grid-cols-1"
                    : remoteStreams.length <= 3
                      ? "grid-cols-2"
                      : "grid-cols-3"
                }`}
              >
                <VideoTile
                  stream={localStream}
                  name={`${user?.name} (you)`}
                  muted
                  mirror={!isScreenSharing}
                />
                {remoteStreams.map((r) => (
                  <RemoteVideoTile
                    key={r.socketId}
                    stream={r.stream}
                    name={r.name}
                    color={r.color}
                  />
                ))}
              </div>
              {/* Controls */}
              <div className="flex items-center justify-center gap-3 py-4 bg-slate-950 shrink-0">
                <CallBtn onClick={toggleMute} danger={isMuted}>
                  {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                </CallBtn>
                <CallBtn onClick={toggleScreenShare} danger={isScreenSharing}>
                  {isScreenSharing ? (
                    <ScreenShareOff size={20} />
                  ) : (
                    <ScreenShare size={20} />
                  )}
                </CallBtn>
                <CallBtn onClick={endCall} end>
                  <PhoneOff size={20} />
                </CallBtn>
                <CallBtn onClick={toggleVideo} danger={isVideoOff}>
                  {isVideoOff ? <VideoOff size={20} /> : <Video size={20} />}
                </CallBtn>
              </div>
            </div>,
            document.body,
          )
        ) : (
          <div
            className={`fixed overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950 transition-all duration-300
          ${
            minimized
              ? "bottom-4 right-4 z-[200] rounded-2xl w-72 h-14"
              : "bottom-4 right-4 z-[200] rounded-2xl w-[340px]"
          }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900/80 backdrop-blur border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-white text-xs font-bold">Live Call</span>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Users size={11} /> {totalParticipants}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {/* Fullscreen — expand over canvas via portal */}
                {!minimized && (
                  <button
                    onClick={() => setFullscreen(true)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                    title="Fullscreen over canvas"
                  >
                    <Maximize2 size={14} />
                  </button>
                )}
                {/* Minimize */}
                <button
                  onClick={() => setMinimized((m) => !m)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  title={minimized ? "Expand" : "Minimise"}
                >
                  {minimized ? (
                    <Maximize2 size={14} />
                  ) : (
                    <Minimize2 size={14} />
                  )}
                </button>
              </div>
            </div>

            {!minimized && (
              <>
                {/* Video grid */}
                <div
                  className={`grid gap-1 p-1 bg-black ${
                    remoteStreams.length === 0 ? "grid-cols-1" : "grid-cols-2"
                  }`}
                  style={{ maxHeight: "280px", overflow: "auto" }}
                >
                  <VideoTile
                    stream={localStream}
                    name={`${user?.name} (you)`}
                    muted
                    mirror={!isScreenSharing}
                  />
                  {remoteStreams.map((r) => (
                    <RemoteVideoTile
                      key={r.socketId}
                      stream={r.stream}
                      name={r.name}
                      color={r.color}
                    />
                  ))}
                </div>

                {/* Controls */}
                <div className="flex items-center justify-center gap-3 py-3 bg-slate-950">
                  <CallBtn onClick={toggleMute} danger={isMuted}>
                    {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                  </CallBtn>
                  <CallBtn onClick={toggleScreenShare} danger={isScreenSharing}>
                    {isScreenSharing ? (
                      <ScreenShareOff size={18} />
                    ) : (
                      <ScreenShare size={18} />
                    )}
                  </CallBtn>
                  <CallBtn onClick={endCall} end>
                    <PhoneOff size={18} />
                  </CallBtn>
                  <CallBtn onClick={toggleVideo} danger={isVideoOff}>
                    {isVideoOff ? <VideoOff size={18} /> : <Video size={18} />}
                  </CallBtn>
                </div>
              </>
            )}
          </div>
        ))}

      {/* ── Idle: People to call ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {!callActive && (
          <div className="p-4">
            <p className="text-[11px] font-bold text-txt-muted uppercase tracking-widest mb-3 flex items-center gap-2">
              <Users size={12} /> People in Room
            </p>

            {otherUsers.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-6xl mb-3">🎙️</p>
                <p className="text-txt-muted text-xs">No one else here yet.</p>
                <p className="text-txt-muted text-[11px] mt-1">
                  Share the Room ID to invite.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {otherUsers.map((u) => (
                  <div
                    key={u.userId || u.socketId}
                    className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-border/50"
                  >
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
                      style={{ background: u.color || "#2563eb" }}
                    >
                      {u.name?.[0]?.toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold text-txt flex-1 truncate">
                      {u.name}
                    </span>
                    {u.isInCall && (
                      <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-500 text-[10px] font-bold border border-green-500/20">
                        In Call
                      </span>
                    )}
                    <div
                      className={`w-1.5 h-1.5 rounded-full animate-pulse ${u.isInCall ? "bg-green-500" : "bg-green-400"}`}
                    />
                  </div>
                ))}

                {/* Start/Join group call button */}
                <button
                  onClick={startCall}
                  className={`w-full mt-4 py-3 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg cursor-pointer transition-all active:scale-[0.98]
                    ${
                      otherUsers.some((u) => u.isInCall)
                        ? "bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 shadow-blue-700/20 hover:shadow-blue-700/30"
                        : "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-green-500/20 hover:shadow-green-500/30"
                    }`}
                >
                  <Video size={18} />
                  {otherUsers.some((u) => u.isInCall)
                    ? "Join Active Call"
                    : `Start Group Call (${otherUsers.length + 1} people)`}
                </button>
              </div>
            )}
          </div>
        )}

        {callActive && remoteStreams.length === 0 && (
          <div className="p-4 text-center text-txt-muted text-xs mt-4">
            <p>Waiting for others to join...</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

function VideoTile({ stream, name, muted, mirror = true }) {
  const videoRef = useRef(null);
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="relative aspect-video bg-slate-900 rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className="w-full h-full object-cover"
        style={{ transform: mirror ? "scaleX(-1)" : "none" }}
      />
      <div className="absolute bottom-1 left-1.5 text-[10px] text-white/80 font-semibold bg-black/50 px-1.5 py-0.5 rounded-md backdrop-blur-sm truncate max-w-[90%]">
        {name}
      </div>
    </div>
  );
}

function RemoteVideoTile({ stream, name, color }) {
  const videoRef = useRef(null);
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative aspect-video bg-slate-900 rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      {!stream && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: `${color}22` }}
        >
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-black text-white"
            style={{ background: color }}
          >
            {name?.[0]?.toUpperCase()}
          </div>
        </div>
      )}
      <div className="absolute bottom-1 left-1.5 text-[10px] text-white/80 font-semibold bg-black/50 px-1.5 py-0.5 rounded-md backdrop-blur-sm truncate max-w-[90%]">
        {name}
      </div>
    </div>
  );
}

function CallBtn({ onClick, children, end, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 shadow-md
        ${
          end
            ? "bg-red-600 hover:bg-red-700 shadow-red-500/30 text-white"
            : danger
              ? "bg-slate-600 hover:bg-slate-700 text-orange-300"
              : "bg-slate-700 hover:bg-slate-600 text-white"
        }`}
    >
      {children}
    </button>
  );
}
