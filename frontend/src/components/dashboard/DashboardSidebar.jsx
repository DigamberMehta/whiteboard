import React from "react";
import {
  LayoutDashboard,
  Zap,
  MessageSquare,
  Cloud,
  ShieldCheck,
  Settings,
  HelpCircle,
} from "lucide-react";

function NavItem({ icon, label, active }) {
  return (
    <a
      href="#"
      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-sm font-semibold cursor-pointer ${
        active
          ? "bg-white/20 text-white border border-white/20"
          : "text-blue-200 hover:bg-white/10 hover:text-white"
      }`}
    >
      {icon}
      <span>{label}</span>
      {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
    </a>
  );
}

export default function DashboardSidebar() {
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
      <nav className="flex-1 px-4 py-6 space-y-1.5 relative z-10 overflow-y-auto">
        <NavItem
          icon={<LayoutDashboard size={18} />}
          label="Dashboard"
          active={true}
        />
        <NavItem icon={<Zap size={18} />} label="Quick access" />
        <NavItem icon={<MessageSquare size={18} />} label="Collaborations" />

        {/* Divider */}
        <div className="my-4 border-t border-white/10" />

        <NavItem icon={<Cloud size={18} />} label="Cloud storage" />
        <NavItem icon={<ShieldCheck size={18} />} label="Privacy & sharing" />
        <NavItem icon={<Settings size={18} />} label="Settings" />
        <NavItem icon={<HelpCircle size={18} />} label="Help & support" />
      </nav>

      {/* Footer teaser */}
      <div className="px-4 py-6 relative z-10 border-t border-white/10">
        <div className="bg-white/10 border border-white/20 rounded-xl p-3 text-center">
          <p className="text-xs font-semibold mb-2">Upgrade to Pro</p>
          <p className="text-[10px] text-blue-100 mb-3">
            Unlimited boards & advanced features
          </p>
          <button className="w-full bg-white text-[#1c4ed8] text-xs font-bold py-1.5 rounded-lg hover:bg-blue-50 transition-colors">
            Learn more
          </button>
        </div>
      </div>
    </aside>
  );
}
