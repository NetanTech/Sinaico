"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import notification from "../assets/notification.svg";
import { useAppShell, useInAppShell } from "./AppShell";
import { Sidebar } from "./Sidebar";
import "./AppLayout.css";

type Props = {
  breadcrumb: ReactNode;
  children: ReactNode;
  headerActions?: ReactNode;
  contentClassName?: string;
};

const COLLAPSE_KEY = "sinai-sidebar-collapsed";

function Panel({
  breadcrumb,
  children,
  headerActions,
  contentClassName,
  navOpen,
  onToggleNav,
}: {
  breadcrumb: ReactNode;
  children: ReactNode;
  headerActions?: ReactNode;
  contentClassName?: string;
  navOpen: boolean;
  onToggleNav: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="app-panel">
      <header className="app-header">
        <div className="app-header-left">
          <button
            type="button"
            className="mobile-nav-toggle"
            aria-label={navOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={navOpen}
            onClick={onToggleNav}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="app-breadcrumb">{breadcrumb}</div>
        </div>
        <div className="app-header-actions">
          {headerActions}
          <button type="button" className="icon-btn" aria-label="Notifications">
            <img src={assetSrc(notification)} alt="" />
          </button>
        </div>
      </header>
      <div
        key={pathname}
        className={`app-content page-enter${contentClassName ? ` ${contentClassName}` : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

export function AppLayout({ breadcrumb, children, headerActions, contentClassName }: Props) {
  const inShell = useInAppShell();
  const shell = useAppShell();
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!navOpen || inShell) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [navOpen, inShell]);

  if (inShell && shell) {
    return (
      <Panel
        breadcrumb={breadcrumb}
        headerActions={headerActions}
        contentClassName={contentClassName}
        navOpen={shell.navOpen}
        onToggleNav={shell.toggleNav}
      >
        {children}
      </Panel>
    );
  }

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

  return (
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
      <div className="app-main">
        <Panel
          breadcrumb={breadcrumb}
          headerActions={headerActions}
          contentClassName={contentClassName}
          navOpen={navOpen}
          onToggleNav={() => setNavOpen((open) => !open)}
        >
          {children}
        </Panel>
      </div>
    </div>
  );
}
