import type { Session } from "@/features/auth/authSlice";

const KEY = "hostel.session";

export function loadSession(): Session | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return saved?.access && saved?.refresh && saved?.user?.role ? saved : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    // Private browsing can block storage. The session then lasts until refresh.
  }
}
