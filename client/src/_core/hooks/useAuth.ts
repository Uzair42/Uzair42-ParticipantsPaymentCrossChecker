import { clearParticipantSession, getParticipantSession } from "@/lib/participant-session";
import { useCallback, useMemo } from "react";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export function useAuth(_options?: UseAuthOptions) {
  const participant = getParticipantSession();

  const logout = useCallback(async () => {
    clearParticipantSession();
  }, []);

  return useMemo(
    () => ({
      user: participant
        ? {
            name: participant.name,
            email: participant.email,
            role: "participant" as const,
          }
        : null,
      loading: false,
      error: null,
      isAuthenticated: Boolean(participant),
      refresh: async () => ({ data: participant }),
      logout,
    }),
    [logout, participant]
  );
}
