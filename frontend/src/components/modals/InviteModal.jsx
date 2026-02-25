import React, { useState, useRef, useEffect } from "react";
import { X, Send, Loader2, Check, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { roomAPI } from "../../services/api";

export default function InviteModal({ isOpen, onClose, roomId, roomName }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleInvite = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Please enter an email");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email");
      return;
    }

    setLoading(true);
    try {
      await roomAPI.inviteUser({
        roomId,
        email: email.trim(),
      });
      setSent(true);
      toast.success(`Invitation sent to ${email}`);
      setTimeout(() => {
        setEmail("");
        setSent(false);
      }, 2000);
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to send invitation";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 min-h-screen animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-96 p-6 relative animate-scale-in my-auto">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 transition-colors"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Invite to Whiteboard
          </h2>
          {roomName && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Room:{" "}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {roomName}
              </span>
            </p>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Email Address
            </label>
            <input
              ref={inputRef}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="digamber@gmail.com"
              disabled={loading || sent}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            />
          </div>

 
          {/* Submit button */}
          <button
            type="submit"
            disabled={loading || sent || !email.trim()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: sent
                ? "linear-gradient(135deg, #10b981, #059669)"
                : "linear-gradient(135deg, #1d4ed8, #2563eb)",
            }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Sending...
              </>
            ) : sent ? (
              <>
                <Check size={16} />
                Sent!
              </>
            ) : (
              <>
                <Send size={16} />
                Send Invite
              </>
            )}
          </button>
        </form>

        {/* Alternative: Send another */}
        {sent && (
          <button
            onClick={() => setEmail("")}
            className="w-full mt-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
          >
            Invite another user
          </button>
        )}
      </div>
    </div>
  );
}
