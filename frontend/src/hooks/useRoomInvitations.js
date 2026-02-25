import { useState, useCallback, useEffect } from "react";
import { useSocket } from "../context/SocketContext";

export function useRoomInvitations() {
  const { on, off } = useSocket();
  const [invitations, setInvitations] = useState([]);

  useEffect(() => {
    // Listen for room invitations
    const cleanup = on("room:invite", (data) => {
      const invitation = {
        id: Date.now(),
        ...data,
      };
      setInvitations((prev) => [...prev, invitation]);
    });

    return () => cleanup?.();
  }, [on]);

  const dismissInvitation = useCallback((id) => {
    setInvitations((prev) => prev.filter((inv) => inv.id !== id));
  }, []);

  const clearInvitations = useCallback(() => {
    setInvitations([]);
  }, []);

  return {
    invitations,
    dismissInvitation,
    clearInvitations,
  };
}
