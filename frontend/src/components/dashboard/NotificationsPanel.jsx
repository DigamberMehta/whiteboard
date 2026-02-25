import React from "react";
import { Bell, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function NotificationsPanel({
  invitations,
  dismissInvitation,
  onClose,
}) {
  const navigate = useNavigate();

  return (
    <div
      data-notifications-panel
      className="absolute top-20 right-8 w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/60 dark:border-slate-700 z-40 max-h-96 overflow-y-auto"
    >
      {invitations.length === 0 ? (
        <div className="p-6 text-center text-slate-500">
          <Bell size={24} className="mx-auto mb-2 opacity-50" />
          <p className="text-sm">No pending invitations</p>
        </div>
      ) : (
        <>
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 sticky top-0 bg-white dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Invitations ({invitations.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {invitation.from.name}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      invited you to:
                    </p>
                    <p className="text-sm font-bold text-[#1c4ed8] mt-1">
                      {invitation.room.name}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => {
                      navigate(`/whiteboard/${invitation.room.roomId}`);
                      onClose();
                    }}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#1c4ed8] hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1"
                  >
                    Join
                    <ArrowRight size={12} />
                  </button>
                  <button
                    onClick={() => dismissInvitation(invitation.id)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
