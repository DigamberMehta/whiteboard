import React from "react";
import { Search, Bell, Power, Zap } from "lucide-react";

export default function DashboardHeader({
  user,
  invitations,
  showNotifications,
  setShowNotifications,
  onLogout,
  searchQuery,
  onSearch,
}) {
  const initial = user?.name?.[0]?.toUpperCase() || "?";

  return (
    <header className="h-16 bg-white border-b border-slate-200/60 flex items-center justify-between px-8 sticky top-0 z-20">
      {/* Left: Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search boards by name..."
            className="w-full pl-10 pr-3 py-2 text-sm bg-[#f0f4ff] border border-slate-200 rounded-xl placeholder-slate-400 focus:border-[#1c4ed8]/40 focus:ring-2 focus:ring-[#1c4ed8]/10 outline-none transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3 ml-4">
        {/* Feature badge */}
        <div className="hidden md:flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-1.5">
          <Zap className="w-3.5 h-3.5 text-[#1c4ed8]" />
          <span className="text-xs font-semibold text-[#1c4ed8]">
            Real-time sync active
          </span>
        </div>

        {/* Bell Icon Notifications */}
        <button
          data-bell-button
          className="w-9 h-9 rounded-xl bg-[#f0f4ff] border border-slate-200 flex items-center justify-center text-slate-500 hover:text-[#1c4ed8] hover:border-[#1c4ed8]/30 transition-all cursor-pointer relative"
          onClick={() => setShowNotifications(!showNotifications)}
        >
          <Bell size={16} />
          {invitations.length > 0 && (
            <>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {invitations.length}
              </span>
            </>
          )}
        </button>

        <div className="w-px h-6 bg-slate-200" />

        <div className="flex items-center gap-2.5">
          <div className="text-right hidden md:block">
            <p className="text-sm font-bold text-slate-900 leading-none">
              {user?.name}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-35">
              {user?.email}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#1c4ed8] text-white flex items-center justify-center font-bold text-sm cursor-pointer border-2 border-white shadow-sm">
            {initial}
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center text-red-500 hover:bg-red-100 transition-all cursor-pointer"
          title="Logout"
        >
          <Power size={16} />
        </button>
      </div>
    </header>
  );
}
