import React, { useState, useEffect } from "react";
import { X, UserPlus, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

export default function InvitationNotification({
  from,
  room,
  onAccept,
  onDismiss,
}) {
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsOpen(false);
      onDismiss?.();
    }, 8000); // Auto-dismiss after 8 seconds

    return () => clearTimeout(timer);
  }, [onDismiss]);

  if (!isOpen) return null;

  const handleAccept = () => {
    onAccept?.();
    toast.success(`Joining ${room.name}...`);
    setIsOpen(false);
  };

  const handleDismiss = () => {
    setIsOpen(false);
    onDismiss?.();
  };

  return (
    <div className="fixed bottom-6 right-6 z-150 animate-slide-up">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl shadow-black/30 border border-blue-200 dark:border-blue-800 p-4 max-w-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <UserPlus size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">
                Room Invitation
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="mb-4">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            <strong>{from.name}</strong> invited you to collaborate
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
            Room:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {room.name}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-500 mt-2 whitespace-nowrap overflow-hidden text-ellipsis">
            {room.joinUrl}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={handleAccept}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors"
          >
            Join
            <ArrowRight size={13} />
          </button>
          <button
            onClick={handleDismiss}
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 font-semibold text-xs transition-colors"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
