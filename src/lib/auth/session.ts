export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  initials: string;
  lastActive: string | null;
};

const TOKEN_KEY = "sinai-auth-token";
const USER_KEY = "sinai-auth-user";
const LAST_ACTIVITY_KEY = "sinai-last-activity";
const RESET_TOKEN_KEY = "sinai-reset-token";

export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function getLastActivity(): number | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(LAST_ACTIVITY_KEY);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function touchActivity(now = Date.now()) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
}

export function isSessionExpired(now = Date.now()): boolean {
  const last = getLastActivity();
  if (last === null) return false;
  return now - last >= INACTIVITY_TIMEOUT_MS;
}

export function setSession(token: string, user: SessionUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  touchActivity();
}

export function clearSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(LAST_ACTIVITY_KEY);
}

export function setResetToken(token: string) {
  window.sessionStorage.setItem(RESET_TOKEN_KEY, token);
}

export function getResetToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(RESET_TOKEN_KEY);
}

export function clearResetToken() {
  window.sessionStorage.removeItem(RESET_TOKEN_KEY);
}
