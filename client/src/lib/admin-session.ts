const ADMIN_EMAIL = "murraycollege@gmail.com";
const ADMIN_PASSWORD = "Party2026GMCIT_Honey";
const ADMIN_SESSION_KEY = "admin-session";

type AdminSession = {
  email: string;
  role: "admin";
};

export function isValidAdminCredentials(email: string, password: string) {
  return email.trim().toLowerCase() === ADMIN_EMAIL && password === ADMIN_PASSWORD;
}

export function getAdminSession(): AdminSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(ADMIN_SESSION_KEY);
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as AdminSession;
  } catch {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    return null;
  }
}

export function saveAdminSession() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    ADMIN_SESSION_KEY,
    JSON.stringify({
      email: ADMIN_EMAIL,
      role: "admin",
    } satisfies AdminSession)
  );
}

export function clearAdminSession() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(ADMIN_SESSION_KEY);
}
