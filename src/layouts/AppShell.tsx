"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import "./AppLayout.css";

type ShellContextValue = {
  navOpen: boolean;
  openNav: () => void;
  closeNav: () => void;
  toggleNav: () => void;
};

const ShellContext = createContext<ShellContextValue | null>(null);
const COLLAPSE_KEY = "sinai-sidebar-collapsed";

export function useAppShell() {
  return useContext(ShellContext);
}

export function useInAppShell() {
  return useContext(ShellContext) != null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [navOpen]);

  const toggleCollapse = () => {
    setCollapsed((value) => {
      const next = !value;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const value = useMemo<ShellContextValue>(
    () => ({
      navOpen,
      openNav: () => setNavOpen(true),
      closeNav: () => setNavOpen(false),
      toggleNav: () => setNavOpen((open) => !open),
    }),
    [navOpen],
  );

  return (
    <ShellContext.Provider value={value}>
      <div className={`app-shell${collapsed ? " sidebar-is-collapsed" : ""}`}>
        <div
          className={`sidebar-backdrop${navOpen ? " open" : ""}`}
          onClick={() => setNavOpen(false)}
          aria-hidden={!navOpen}
        />
        <Sidebar
          mobileOpen={navOpen}
          onNavigate={() => setNavOpen(false)}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
        />
        <div className="app-main">{children}</div>
      </div>
    </ShellContext.Provider>
  );
}
