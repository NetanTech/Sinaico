"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiRequest, ApiError } from "../api/client";
import { clearApiCache } from "../api/data";
import {
  clearSession,
  getLastActivity,
  getToken,
  getUser,
  INACTIVITY_TIMEOUT_MS,
  isSessionExpired,
  setSession,
  touchActivity,
  type SessionUser,
} from "./session";

type AuthContextValue = {
  user: SessionUser | null;
  token: string | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  applySession: (token: string, user: SessionUser) => void;
  logout: () => void;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const PUBLIC_PATHS = new Set([
  "/login",
  "/reset-password",
  "/email-verification",
  "/new-password",
  "/accept-invitation",
  "/success",
]);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const storedToken = getToken();
    const storedUser = getUser();
    if (storedToken && isSessionExpired()) {
      clearApiCache();
      clearSession();
      setToken(null);
      setUser(null);
      setReady(true);
      const isPublic = PUBLIC_PATHS.has(pathname) || pathname.startsWith("/accept-invitation");
      if (!isPublic) router.replace("/login?reason=timeout");
      return;
    }
    if (storedToken && getLastActivity() === null) {
      touchActivity();
    }
    setToken(storedToken);
    setUser(storedUser);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const isPublic = PUBLIC_PATHS.has(pathname) || pathname.startsWith("/accept-invitation");
    if (!token && !isPublic) {
      router.replace("/login");
    }
  }, [ready, token, pathname, router]);

  useEffect(() => {
    if (!ready || !token) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastWrite = 0;

    const expireSession = () => {
      clearApiCache();
      clearSession();
      setToken(null);
      setUser(null);
      router.replace("/login?reason=timeout");
    };

    const scheduleCheck = () => {
      if (timer) clearTimeout(timer);
      const last = getLastActivity() ?? Date.now();
      const remaining = INACTIVITY_TIMEOUT_MS - (Date.now() - last);
      if (remaining <= 0) {
        expireSession();
        return;
      }
      timer = setTimeout(() => {
        if (isSessionExpired()) {
          expireSession();
        } else {
          scheduleCheck();
        }
      }, Math.min(remaining, 60_000));
    };

    const onActivity = () => {
      const now = Date.now();
      if (now - lastWrite < 15_000) return;
      lastWrite = now;
      touchActivity(now);
      scheduleCheck();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        if (isSessionExpired()) {
          expireSession();
        } else {
          scheduleCheck();
        }
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === "sinai-auth-token" && !event.newValue) {
        clearApiCache();
        setToken(null);
        setUser(null);
        router.replace("/login");
      } else if (event.key === "sinai-last-activity") {
        scheduleCheck();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
      "mousemove",
    ];
    for (const eventName of events) {
      window.addEventListener(eventName, onActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);
    scheduleCheck();

    return () => {
      if (timer) clearTimeout(timer);
      for (const eventName of events) {
        window.removeEventListener(eventName, onActivity);
      }
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
  }, [ready, token, router]);

  const applySession = useCallback((nextToken: string, nextUser: SessionUser) => {
    setSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: SessionUser }>("/api/v1/auth/login", {
      method: "POST",
      body: { email, password },
    });
    applySession(data.token, data.user);
  }, [applySession]);

  const logout = useCallback(() => {
    clearApiCache();
    clearSession();
    setToken(null);
    setUser(null);
    router.push("/login");
  }, [router]);

  const refreshMe = useCallback(async () => {
    const current = getToken();
    if (!current) return;
    try {
      const me = await apiRequest<SessionUser>("/api/v1/auth/me", { token: current });
      setSession(current, me);
      setUser(me);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearApiCache();
        clearSession();
        setToken(null);
        setUser(null);
      }
    }
  }, []);

  const value = useMemo(
    () => ({ user, token, ready, login, applySession, logout, refreshMe }),
    [user, token, ready, login, applySession, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
