import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useRoomInvitations } from "../hooks/useRoomInvitations";
import { roomAPI, gdriveAPI } from "../services/api";
import InvitationNotification from "../components/notifications/InvitationNotification";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import QuickCards from "../components/dashboard/QuickCards";
import RoomsList from "../components/dashboard/RoomsList";
import NotificationsPanel from "../components/dashboard/NotificationsPanel";
import toast from "react-hot-toast";
import { Activity, FolderOpen, Share2, Users, Plus, Link2 } from "lucide-react";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { invitations, dismissInvitation } = useRoomInvitations();
  const [rooms, setRooms] = useState([]);
  const [joinId, setJoinId] = useState("");
  const [boardName, setBoardName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [gdriveConnected, setGdriveConnected] = useState(null);

  // Fetch rooms on mount
  useEffect(() => {
    roomAPI
      .getMyRooms()
      .then((res) => setRooms(res.data.rooms))
      .catch(() => {});
  }, []);

  // Fetch Google Drive status
  useEffect(() => {
    gdriveAPI
      .getStatus()
      .then((res) => setGdriveConnected(res.data?.connected ?? false))
      .catch(() => setGdriveConnected(false));
  }, []);

  // Close notifications panel on outside click
  useEffect(() => {
    if (!showNotifications) return;
    const handleClickOutside = (e) => {
      if (
        e.target.closest("[data-notifications-panel]") === null &&
        e.target.closest("[data-bell-button]") === null
      ) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showNotifications]);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const res = await roomAPI.create({ name: boardName || "Untitled Board" });
      const room = res.data.room;
      setRooms((prev) => [room, ...prev]);
      toast.success("Room created!");
      navigate(`/board/${room.roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!joinId.trim()) return toast.error("Enter a Room ID");
    setLoading(true);
    try {
      await roomAPI.joinRoom(joinId.trim());
      toast.success("Joined room!");
      navigate(`/board/${joinId.trim()}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Room not found");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initial = user?.name?.[0]?.toUpperCase() || "?";
  const now = new Date();
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  const ownedRooms = rooms.filter(
    (r) => r.host?._id === user?._id || r.host === user?._id,
  );
  const sharedRooms = rooms.filter(
    (r) => r.host?._id !== user?._id && r.host !== user?._id,
  );
  const totalCollab = rooms.reduce(
    (acc, room) => acc + Math.max(0, (room.participants?.length || 1) - 1),
    0,
  );

  // Apply filter then search
  const baseRooms =
    activeFilter === "owned"
      ? ownedRooms
      : activeFilter === "shared"
        ? sharedRooms
        : rooms;

  const filteredRooms = searchQuery.trim()
    ? baseRooms.filter((r) =>
        r.name?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : baseRooms;

  return (
    <div className="flex h-screen bg-[#f0f4ff] font-sans overflow-hidden">
      {/* Sidebar */}
      <DashboardSidebar
        user={user}
        rooms={rooms}
        initial={initial}
        onLogout={handleLogout}
        activeFilter={activeFilter}
        onFilterChange={(f) => {
          setActiveFilter(f);
          setSearchQuery("");
        }}
        gdriveConnected={gdriveConnected}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <DashboardHeader
          user={user}
          invitations={invitations}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          onLogout={handleLogout}
          searchQuery={searchQuery}
          onSearch={(q) => {
            setSearchQuery(q);
            if (q) setActiveFilter("all");
          }}
        />

        {/* Notifications Panel */}
        {showNotifications && (
          <NotificationsPanel
            invitations={invitations}
            dismissInvitation={dismissInvitation}
            onClose={() => setShowNotifications(false)}
          />
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-8">
          {/* ── Welcome Banner ── */}
          <div className="bg-[#1c4ed8] rounded-2xl p-6 mb-6 relative overflow-hidden">
            {/* blobs */}
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/5 rounded-full pointer-events-none" />
            <div className="absolute right-24 bottom-0 w-32 h-32 bg-white/5 rounded-full pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    WORKSPACE
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-white leading-tight">
                  {greeting},{" "}
                  <span className="text-blue-200">{user?.name}</span> 👋
                </h1>
                <p className="text-blue-200 text-sm mt-1">
                  {now.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}{" "}
                  ·{" "}
                  {now.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex gap-3 shrink-0">
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 bg-white text-[#1c4ed8] font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-blue-50 transition-all shadow-sm cursor-pointer"
                >
                  <Plus size={16} />
                  New Board
                </button>
                <button
                  onClick={() => setShowJoin(true)}
                  className="flex items-center gap-2 bg-white/15 border border-white/20 text-white font-bold text-sm px-4 py-2.5 rounded-xl hover:bg-white/25 transition-all cursor-pointer"
                >
                  <Link2 size={16} />
                  Join Room
                </button>
              </div>
            </div>
          </div>

          {/* ── Stat Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              tag="BOARDS"
              tagColor="bg-blue-100 text-[#1c4ed8]"
              icon={<Activity size={18} className="text-[#1c4ed8]" />}
              iconBg="bg-blue-100"
              value={rooms.length}
              label="Total Boards"
            />
            <StatCard
              tag="OWNED"
              tagColor="bg-emerald-100 text-emerald-700"
              icon={<FolderOpen size={18} className="text-emerald-600" />}
              iconBg="bg-emerald-100"
              value={ownedRooms.length}
              label="My Boards"
            />
            <StatCard
              tag="SHARED"
              tagColor="bg-violet-100 text-violet-700"
              icon={<Share2 size={18} className="text-violet-600" />}
              iconBg="bg-violet-100"
              value={sharedRooms.length}
              label="Shared with Me"
            />
            <StatCard
              tag="NETWORK"
              tagColor="bg-amber-100 text-amber-700"
              icon={<Users size={18} className="text-amber-600" />}
              iconBg="bg-amber-100"
              value={totalCollab}
              label="Collaborators"
            />
          </div>

          {/* Quick Cards */}
          <QuickCards
            showCreate={showCreate}
            setShowCreate={setShowCreate}
            boardName={boardName}
            setBoardName={setBoardName}
            onCreate={handleCreate}
            loading={loading}
            showJoin={showJoin}
            setShowJoin={setShowJoin}
            joinId={joinId}
            setJoinId={setJoinId}
            onJoin={handleJoin}
          />

          {/* Rooms List */}
          <RoomsList
            rooms={filteredRooms}
            allRoomsCount={rooms.length}
            user={user}
            activeFilter={activeFilter}
            searchQuery={searchQuery}
            onCreate={() => setShowCreate(true)}
          />
        </div>
      </main>

      {/* Invitations */}
      {invitations.map((invitation) => (
        <InvitationNotification
          key={invitation.id}
          from={invitation.from}
          room={invitation.room}
          onAccept={() => navigate(`/board/${invitation.room.roomId}`)}
          onDismiss={() => dismissInvitation(invitation.id)}
        />
      ))}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────

function StatCard({ tag, tagColor, icon, iconBg, value, label }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-10 h-10 ${iconBg} rounded-xl flex items-center justify-center`}
        >
          {icon}
        </div>
        <span
          className={`text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full ${tagColor}`}
        >
          {tag}
        </span>
      </div>
      <p className="text-3xl font-black text-slate-900 leading-none mb-1">
        {value}
      </p>
      <p className="text-xs text-slate-400 font-medium">{label}</p>
    </div>
  );
}
