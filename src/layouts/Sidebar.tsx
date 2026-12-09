"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { fetchAlerts, prefetchRouteData } from "../lib/api/data";
import { useAuth } from "../lib/auth/AuthProvider";
import logo from "../assets/sinai-logo.png";
import minimize from "../assets/minimize.svg";
import search from "../assets/search.svg";
import overview from "../assets/nav-overview.svg";
import overviewActive from "../assets/nav-overview-active.svg";
import inventory from "../assets/nav-inventory.svg";
import inventoryActive from "../assets/nav-inventory-active.svg";
import alerts from "../assets/nav-alerts.svg";
import alertsActive from "../assets/nav-alerts-active.svg";
import changelog from "../assets/nav-changelog.svg";
import changelogActive from "../assets/nav-changelog-active.svg";
import users from "../assets/nav-users.svg";
import usersActive from "../assets/nav-users-active.svg";
import settings from "../assets/nav-settings.svg";
import settingsActive from "../assets/nav-settings-active.svg";
import chevron from "../assets/chevron-selector.svg";
import logoutIcon from "../assets/logout.svg";
import "./AppLayout.css";

const primary = [
  { to: "/overview", label: "Overview", icon: overview, activeIcon: overviewActive },
  { to: "/inventory", label: "Inventory", icon: inventory, activeIcon: inventoryActive },
  { to: "/alerts", label: "Alerts", icon: alerts, activeIcon: alertsActive, showBadge: true },
  { to: "/change-log", label: "Change log", icon: changelog, activeIcon: changelogActive },
] as const;

const admin = [
  { to: "/users", label: "Users & roles", icon: users, activeIcon: usersActive },
  { to: "/settings", label: "Settings", icon: settings, activeIcon: settingsActive },
] as const;

type Props = {
  mobileOpen?: boolean;
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
};

export function Sidebar({
  mobileOpen = false,
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: Props) {
  const pathname = usePathname();
  const { user, token, ready, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [openAlertCount, setOpenAlertCount] = useState(0);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!confirmLogout) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [confirmLogout]);

  useEffect(() => {
    if (!ready || !token) {
      setOpenAlertCount(0);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchAlerts({ tab: "open" });
        if (!cancelled) setOpenAlertCount(rows.length);
      } catch {
        if (!cancelled) setOpenAlertCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, token, pathname]);

  const warm = (href: string) => () => prefetchRouteData(href);

  useEffect(() => {
    if (!menuOpen && !confirmLogout) return;
    const onPointer = (event: MouseEvent) => {
      if (menuOpen && userRef.current && !userRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setConfirmLogout(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, confirmLogout]);

  return (
    <aside className={`sidebar${mobileOpen ? " open" : ""}${collapsed ? " collapsed" : ""}`}>
      <div className="sidebar-top">
        <Link
          href="/overview"
          className="sidebar-brand"
          aria-label="Go to Overview"
          onClick={onNavigate}
          onMouseEnter={warm("/overview")}
          onFocus={warm("/overview")}
          prefetch
        >
          <img src={assetSrc(logo)} alt="SINAI" />
        </Link>
        <button
          type="button"
          className="sidebar-collapse"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={collapsed}
          onClick={onToggleCollapse}
        >
          <img src={assetSrc(minimize)} alt="" />
        </button>
      </div>

      <label className="sidebar-search" title="Search">
        <img src={assetSrc(search)} alt="" />
        {!collapsed ? (
          <>
            <input type="search" placeholder="Search" />
            <span className="sidebar-kbd">⌘ K</span>
          </>
        ) : (
          <span className="sr-only">Search</span>
        )}
      </label>

      <nav className="sidebar-nav" aria-label="Primary">
        {primary.map((item) => {
          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <Link
              key={item.to}
              href={item.to}
              title={item.label}
              className={`nav-item${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              onMouseEnter={warm(item.to)}
              onFocus={warm(item.to)}
              prefetch
            >
              <img src={assetSrc(active ? item.activeIcon : item.icon)} alt="" />
              <span className="nav-label">{item.label}</span>
              {"showBadge" in item && item.showBadge && openAlertCount > 0 ? (
                <span className="nav-badge">{openAlertCount}</span>
              ) : null}
            </Link>
          );
        })}

        <div className="sidebar-section-label">Administration</div>
        {admin.map((item) => {
          const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <Link
              key={item.to}
              href={item.to}
              title={item.label}
              className={`nav-item${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              onMouseEnter={warm(item.to)}
              onFocus={warm(item.to)}
              prefetch
            >
              <img src={assetSrc(active ? item.activeIcon : item.icon)} alt="" />
              <span className="nav-label">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-user-wrap" ref={userRef}>
        {menuOpen ? (
          <div className="sidebar-logout-menu" role="menu">
            <button
              type="button"
              className="sidebar-logout-item"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setConfirmLogout(true);
              }}
            >
              <img src={assetSrc(logoutIcon)} alt="" />
              <span>Log out</span>
            </button>
          </div>
        ) : null}
        <button
          type="button"
          className="sidebar-user"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          title={user?.name || "Account"}
          onClick={() => setMenuOpen((value) => !value)}
        >
          <span className="avatar" aria-hidden="true">
            {user?.initials ||
              (user?.name || user?.email || "U")
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() || "")
                .join("") ||
              "U"}
          </span>
          <div className="sidebar-user-meta">
            <strong>{user?.name || "Signed in"}</strong>
            <span>{user?.email || user?.role || "User"}</span>
          </div>
          <img className="chevron" src={assetSrc(chevron)} alt="" />
        </button>
      </div>
      {confirmLogout && typeof document !== "undefined"
        ? createPortal(
            <div
              className="logout-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-modal-title"
              onClick={() => setConfirmLogout(false)}
            >
              <div className="logout-modal" onClick={(event) => event.stopPropagation()}>
                <h2 id="logout-modal-title">Log out?</h2>
                <p>Are you sure you want to log out of your Sinai Collaterals account?</p>
                <div className="logout-modal-actions">
                  <button
                    type="button"
                    className="logout-modal-cancel"
                    onClick={() => setConfirmLogout(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="logout-modal-confirm"
                    onClick={() => {
                      setConfirmLogout(false);
                      onNavigate?.();
                      logout();
                    }}
                  >
                    Yes
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </aside>
  );
}
