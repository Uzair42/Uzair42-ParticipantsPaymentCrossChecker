export type ParticipantSession = {
  participantId: string;
  name: string;
  email: string;
  phone: string;
  rollNumber: string;
  semester: string;
  shift: string;
};

const PARTICIPANT_SESSION_KEY = "participant-session";

export function getParticipantSession(): ParticipantSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(PARTICIPANT_SESSION_KEY);
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as ParticipantSession;
  } catch {
    window.localStorage.removeItem(PARTICIPANT_SESSION_KEY);
    return null;
  }
}

export function saveParticipantSession(session: ParticipantSession) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(PARTICIPANT_SESSION_KEY, JSON.stringify(session));
}

export function clearParticipantSession() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(PARTICIPANT_SESSION_KEY);
}
