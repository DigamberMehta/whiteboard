import React, { useState } from "react";
import {
  Grid3X3,
  Plus,
  MonitorPlay,
  Clock,
  Copy,
  ChevronRight,
  ChevronUp,
  Search,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const BOARD_COLORS = [
  { from: "#FB6164", to: "#FFB86B", tag: "bg-red-100 text-red-600" },
  { from: "#4C7FFF", to: "#6FB1FF", tag: "bg-blue-100 text-blue-600" },
  { from: "#34C759", to: "#5AC866", tag: "bg-green-100 text-green-600" },
  { from: "#FF9500", to: "#FFAA33", tag: "bg-orange-100 text-orange-600" },
  { from: "#AF52DE", to: "#C77DFF", tag: "bg-purple-100 text-purple-600" },
  { from: "#00C7BE", to: "#30B0C0", tag: "bg-teal-100 text-teal-600" },
  { from: "#FF2D55", to: "#FF6B9D", tag: "bg-pink-100 text-pink-600" },
  { from: "#5856D6", to: "#7C3AED", tag: "bg-indigo-100 text-indigo-600" },
];

const PAGE_SIZE = 8;

function RoomCard({ room, color, isOwner, user, onNavigate }) {
  const initial = user?.name?.[0]?.toUpperCase() || "?";

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col group cursor-pointer"
      onClick={() => onNavigate(`/board/${room.roomId}`)}
    >
      {/* Thumbnail */}
      <div
        className="h-28 flex items-center justify-center relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${color.from}18 0%, ${color.to}20 100%)`,
          borderBottom: `1px solid ${color.from}20`,
        }}
      >
        <div
          className="absolute top-3 left-3 w-10 h-2.5 rounded-full opacity-30"
          style={{ background: color.from }}
        />
        <div
          className="absolute top-7 left-3 w-16 h-2.5 rounded-full opacity-20"
          style={{ background: color.from }}
        />
        <div
          className="absolute bottom-3 right-3 w-12 h-12 rounded-xl opacity-10 rotate-12"
          style={{ background: color.to }}
        />
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center"
          style={{ background: `${color.from}20` }}
        >
          <MonitorPlay
            size={22}
            style={{ color: color.from }}
            className="group-hover:scale-110 transition-transform"
          />
        </div>
        <span
          className={`absolute top-2.5 right-2.5 text-[8px] font-bold tracking-widest px-2 py-0.5 rounded-full ${color.tag}`}
        >
          {isOwner ? "OWNER" : "SHARED"}
        </span>
      </div>

      {/* Info */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-slate-900 truncate text-sm mb-1 group-hover:text-[#1c4ed8] transition-colors">
            {room.name}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <Clock size={11} />
            <span>
              {new Date(room.updatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-3">
          {/* Copy ID */}
          <div
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-[#1c4ed8] hover:text-white transition-all px-2 py-1 rounded-lg text-xs font-mono text-slate-500 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              navigator.clipboard.writeText(room.roomId);
              toast.success("Room ID copied!");
            }}
          >
            {room.roomId.substring(0, 6)}…
            <Copy size={11} />
          </div>

          {/* Participant avatars */}
          <div className="flex -space-x-1.5">
            <div
              className="w-6 h-6 rounded-lg border-2 border-white flex items-center justify-center text-[8px] text-white font-bold z-10 shadow-sm"
              style={{ background: color.from }}
            >
              {initial}
            </div>
            {(room.participants?.length || 1) > 1 && (
              <div className="w-6 h-6 rounded-lg bg-slate-200 border-2 border-white flex items-center justify-center text-[8px] text-slate-600 font-bold z-0 shadow-sm">
                +{room.participants.length - 1}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onCreate, searchQuery, activeFilter }) {
  if (searchQuery) {
    return (
      <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-16 text-center flex flex-col items-center justify-center">
        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
          <Search size={28} className="text-slate-300" />
        </div>
        <h3 className="text-slate-900 font-bold text-base mb-1">
          No results for "{searchQuery}"
        </h3>
        <p className="text-slate-400 text-sm max-w-xs">
          Try a different search term or clear the search.
        </p>
      </div>
    );
  }

  if (activeFilter === "shared") {
    return (
      <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-16 text-center flex flex-col items-center justify-center">
        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
          <MonitorPlay size={28} className="text-[#1c4ed8]/40" />
        </div>
        <h3 className="text-slate-900 font-bold text-base mb-1">
          No shared boards yet
        </h3>
        <p className="text-slate-400 text-sm max-w-xs">
          Boards shared with you by teammates will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-16 text-center flex flex-col items-center justify-center">
      <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
        <MonitorPlay size={28} className="text-[#1c4ed8]/40" />
      </div>
      <h3 className="text-slate-900 font-bold text-base mb-1">No boards yet</h3>
      <p className="text-slate-400 text-sm max-w-xs mb-5">
        Create your first board or join a team workspace to get started.
      </p>
      <button
        onClick={onCreate}
        className="bg-[#1c4ed8] text-white font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-[#1e40af] transition-all flex items-center gap-2 cursor-pointer shadow-sm shadow-blue-200"
      >
        <Plus size={16} /> Create First Board
      </button>
    </div>
  );
}

const FILTER_LABELS = {
  all: "All Workspaces",
  owned: "My Boards",
  shared: "Shared with Me",
};

export default function RoomsList({
  rooms,
  user,
  onCreate,
  activeFilter = "all",
  searchQuery = "",
}) {
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);

  const displayed = showAll ? rooms : rooms.slice(0, PAGE_SIZE);
  const hasMore = rooms.length > PAGE_SIZE;

  return (
    <>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Grid3X3 size={17} className="text-[#1c4ed8]" />
          {searchQuery
            ? `Search results`
            : FILTER_LABELS[activeFilter] || "Recent Workspaces"}
          {rooms.length > 0 && (
            <span className="text-xs bg-blue-100 text-[#1c4ed8] font-bold px-2 py-0.5 rounded-full">
              {rooms.length}
            </span>
          )}
        </h2>
        {hasMore && (
          <button
            onClick={() => setShowAll((v) => !v)}
            className="text-xs font-semibold text-[#1c4ed8] hover:underline transition-colors flex items-center gap-1"
          >
            {showAll ? (
              <>
                Show Less <ChevronUp size={13} />
              </>
            ) : (
              <>
                View All ({rooms.length}) <ChevronRight size={13} />
              </>
            )}
          </button>
        )}
      </div>

      {/* Content */}
      {rooms.length === 0 ? (
        <EmptyState
          onCreate={onCreate}
          searchQuery={searchQuery}
          activeFilter={activeFilter}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-12">
          {displayed.map((room, idx) => {
            const color = BOARD_COLORS[idx % BOARD_COLORS.length];
            const isOwner =
              room.host?._id === user?._id || room.host === user?._id;
            return (
              <RoomCard
                key={room._id}
                room={room}
                color={color}
                isOwner={isOwner}
                user={user}
                onNavigate={navigate}
              />
            );
          })}
        </div>
      )}
    </>
  );
}
