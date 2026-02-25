import React from "react";
import { FilePlus, Link2, ArrowRight, X, Plus } from "lucide-react";

export default function QuickCards({
  showCreate,
  showJoin,
  boardName,
  joinId,
  loading,
  setBoardName,
  setShowCreate,
  setJoinId,
  setShowJoin,
  onCreate,
  onJoin,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
      {/* Create Room Card */}
      <div className="bg-gradient-to-br from-white via-blue-50 to-white rounded-2xl border border-blue-100 p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
        <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-[#1c4ed8]/5 rounded-full group-hover:scale-125 transition-transform duration-500 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-11 h-11 bg-blue-100 rounded-xl flex items-center justify-center shrink-0 border border-blue-200">
              <FilePlus size={20} className="text-[#1c4ed8]" />
            </div>
            <div>
              <span className="text-[9px] font-bold tracking-widest uppercase text-blue-600 bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-full">
                CREATE
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">
                New Board
              </h3>
              <p className="text-xs text-slate-500">Start a fresh whiteboard</p>
            </div>
          </div>

          {showCreate ? (
            <div className="flex flex-col gap-2">
              <input
                type="text"
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                placeholder="Board name..."
                onKeyDown={(e) => e.key === "Enter" && onCreate()}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#1c4ed8] outline-none bg-white text-slate-900 font-medium"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={onCreate}
                  disabled={loading}
                  className="flex-1 bg-[#1c4ed8] text-white text-sm py-2.5 rounded-xl hover:bg-[#1e40af] transition font-bold cursor-pointer disabled:opacity-50 shadow-sm shadow-blue-200"
                >
                  {loading ? "Creating..." : "Create"}
                </button>
                <button
                  onClick={() => {
                    setShowCreate(false);
                    setBoardName("");
                  }}
                  className="w-10 h-10 flex items-center justify-center text-slate-400 hover:bg-slate-100 rounded-xl text-sm cursor-pointer transition"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowCreate(true)}
              className="w-full bg-[#1c4ed8] text-white text-sm px-4 py-2.5 rounded-xl font-bold hover:bg-[#1e40af] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm shadow-blue-200"
            >
              <Plus size={16} />
              Create Now
            </button>
          )}
        </div>
      </div>

      {/* Join Room Card */}
      <div className="bg-[#1c4ed8] rounded-2xl border border-[#1e40af] p-5 shadow-sm hover:shadow-md transition-all relative overflow-hidden group text-white">
        <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/5 rounded-full group-hover:scale-125 transition-transform duration-500 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-11 h-11 bg-white/15 rounded-xl flex items-center justify-center shrink-0 border border-white/20">
              <Link2 size={20} className="text-white" />
            </div>
            <div>
              <span className="text-[9px] font-bold tracking-widest uppercase text-emerald-300 bg-emerald-400/20 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                COLLABORATE
              </span>
              <h3 className="text-base font-bold text-white mt-1">
                Join a Room
              </h3>
              <p className="text-xs text-blue-200">
                Enter a Room ID to join teammates
              </p>
            </div>
          </div>

          {showJoin ? (
            <div className="flex flex-col gap-2">
              <input
                type="text"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onJoin()}
                placeholder="Paste Room ID..."
                className="w-full px-3 py-2.5 text-sm rounded-xl border-none focus:ring-2 focus:ring-blue-400 font-mono text-slate-800 font-bold outline-none bg-white"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={onJoin}
                  disabled={loading}
                  className="flex-1 bg-white text-[#1c4ed8] text-sm py-2.5 rounded-xl hover:bg-blue-50 transition font-bold cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {loading ? "Joining..." : "Join Room"}
                </button>
                <button
                  onClick={() => {
                    setShowJoin(false);
                    setJoinId("");
                  }}
                  className="w-10 h-10 flex items-center justify-center text-blue-200 hover:bg-white/10 rounded-xl cursor-pointer transition"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowJoin(true)}
              className="w-full bg-white/15 border border-white/20 text-white text-sm px-4 py-2.5 rounded-xl font-bold hover:bg-white hover:text-[#1c4ed8] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <ArrowRight size={16} />
              Enter Room ID
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
