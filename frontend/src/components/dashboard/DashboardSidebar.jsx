import React from "react";
import {
  LayoutDashboard,
  Share2,
  Cloud,
  Settings,
  LogOut,
  FolderOpen,
  CheckCircle2,
  XCircle,
} from "lucide-react";

function NavItem({ icon, label, active, badge, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer text-left ${
        active
          ? "bg-white/20 text-white border border-white/20"
          : "text-blue-200 hover:bg-white/10 hover:text-white"
      }`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      {badge != null && badge > 0 && (
        <span className="bg-white/20 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4.5 text-center">
          {badge}
        </span>
      )}
      {active && badge == null && (
        <div className="w-1.5 h-1.5 rounded-full bg-white" />
      )}
    </button>
  );
}

export default function DashboardSidebar({
  user,
  rooms = [],
  initial,
  onLogout,
  activeFilter,
  onFilterChange,
  gdriveConnected,
}) {
  const ownedCount = rooms.filter(
    (r) => r.host?._id === user?._id || r.host === user?._id,
  ).length;
  const sharedCount = rooms.length - ownedCount;

  return (
    <aside className="w-64 bg-[#1c4ed8] text-white flex flex-col shadow-2xl z-20 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute -top-20 -left-20 w-64 h-64 bg-white/5 rounded-full pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-white/5 rounded-full pointer-events-none" />

      {/* Logo */}
      <div className="px-6 pt-8 pb-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center border border-white/20">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-base font-bold text-white tracking-tight block leading-none">
              Whiteboard
            </span>
            <span className="text-[10px] font-semibold tracking-widest text-blue-200 uppercase">
              Workspace
            </span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 py-2 space-y-1.5 relative z-10 overflow-y-auto">
        <p className="text-[9px] font-bold tracking-widest text-blue-300/60 uppercase px-4 pb-1 pt-2">
          Boards
        </p>
        <NavItem
          icon={<LayoutDashboard size={18} />}
          label="All Boards"
          active={activeFilter === "all"}
          badge={rooms.length || null}
          onClick={() => onFilterChange("all")}
        />
        <NavItem
          icon={<FolderOpen size={18} />}
          label="My Boards"
          active={activeFilter === "owned"}
          badge={ownedCount || null}
          onClick={() => onFilterChange("owned")}
        />
        <NavItem
          icon={<Share2 size={18} />}
          label="Shared with Me"
          active={activeFilter === "shared"}
          badge={sharedCount || null}
          onClick={() => onFilterChange("shared")}
        />

        <div className="my-3 border-t border-white/10" />

        <p className="text-[9px] font-bold tracking-widest text-blue-300/60 uppercase px-4 pb-1 pt-2">
          Integrations
        </p>
        <NavItem
          icon={<Cloud size={18} />}
          label="Google Drive"
          active={false}
          onClick={() => {}}
          badge={null}
        />
        {gdriveConnected != null && (
          <div className="flex items-center gap-2 px-4 py-1.5">
            {gdriveConnected ? (
              <>
                <CheckCircle2 size={13} className="text-emerald-300" />
                <span className="text-[11px] text-emerald-300 font-semibold">
                  Connected
                </span>
              </>
            ) : (
              <>
                <XCircle size={13} className="text-blue-300/60" />
                <span className="text-[11px] text-blue-300/60 font-semibold">
                  Not connected
                </span>
              </>
            )}
          </div>
        )}

        <div className="my-3 border-t border-white/10" />

        <NavItem
          icon={<Settings size={18} />}
          label="Settings"
          active={false}
          onClick={() => {}}
        />
      </nav>

      {/* User footer */}
      <div className="px-4 py-5 relative z-10 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/20 flex items-center justify-center font-bold text-sm shrink-0">
            {initial || user?.name?.[0]?.toUpperCase() || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate leading-none mb-0.5">
              {user?.name || "—"}
            </p>
            <p className="text-[10px] text-blue-200 truncate">{user?.email}</p>
          </div>
          <button
            onClick={onLogout}
            title="Logout"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-blue-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
