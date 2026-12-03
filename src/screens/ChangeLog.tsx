"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useMemo, useState } from "react";
import search from "../assets/changelog-search.svg";
import { changeLogTabs } from "../data/mockData";
import { fetchChangeLog } from "../lib/api/data";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./ChangeLog.css";

const columns = ["When", "User", "Change", "Old → new", "Reason"] as const;

function Empty() {
  return <span className="cl-empty" aria-label="None" />;
}

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function ChangeLog() {
  const { token, ready } = useAuth();
  const [tab, setTab] = useState<(typeof changeLogTabs)[number]["key"]>("All");
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const rows = await fetchChangeLog({ q: query.trim() || undefined });
        if (!cancelled) setEntries(rows);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the change log.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [ready, token, query]);

  const rows = useMemo(() => {
    const active = changeLogTabs.find((item) => item.key === tab);
    return entries.filter((entry) => {
      if (active && active.categories !== null) {
        const cats = active.categories as readonly string[];
        const action = String(entry.action || "").toLowerCase();
        if (cats.length === 0) return false;
        return cats.some((cat) => action.includes(cat.toLowerCase()) || String(entry.entityType || "").includes(cat.toLowerCase()));
      }
      return true;
    });
  }, [entries, tab]);

  return (
    <AppLayout breadcrumb={<strong>Change log</strong>}>
      <div className="cl-page">
        <div className="cl-heading">
          <h1>Change log</h1>
          <p>
            Who changed what, when, with old and new values. Entries are permanent and can&apos;t be edited or
            deleted.
          </p>
        </div>

        {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}

        <div className="cl-tabs-wrap">
          <div className="cl-segmented" role="tablist" aria-label="Change log categories">
            {changeLogTabs.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                className={`cl-tab${tab === item.key ? " active" : ""}`}
                onClick={() => setTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cl-search-row">
          <label className="cl-search">
            <img src={assetSrc(search)} alt="" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product, action or reason"
              aria-label="Search change log"
            />
          </label>
        </div>

        <div className="cl-card">
          <div className="cl-table" role="table" aria-label="Change log entries">
            <div className="cl-row" role="row">
              {columns.map((column) => (
                <div key={column} className="cl-th" role="columnheader">
                  {column}
                </div>
              ))}
            </div>
            {loading ? (
              <div className="cl-none">Loading…</div>
            ) : null}
            {!loading && rows.length === 0 ? <div className="cl-none">No entries in this view.</div> : null}
            {rows.map((entry) => (
              <div key={String(entry.id)} className="cl-row" role="row">
                <div className="cl-td" role="cell">
                  {formatWhen(String(entry.createdAt || ""))}
                </div>
                <div className="cl-td" role="cell">
                  <div className="cl-user">
                    <span className="cl-avatar amber">
                      {String(entry.actorName || "?")
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0] || "")
                        .join("")
                        .toUpperCase()}
                    </span>
                    {String(entry.actorName || "")}
                  </div>
                </div>
                <div className="cl-td" role="cell">
                  <div className="cl-change">
                    <span>{String(entry.action || "")}</span>
                  </div>
                  <div className="cl-subject">
                    <span>{String(entry.subject || "")}</span>
                  </div>
                </div>
                <div className="cl-td" role="cell">
                  <div className="cl-field">{String(entry.entityType || "")}</div>
                  <p className="cl-values">
                    <span className="old">
                      {entry.oldValue == null ? <Empty /> : JSON.stringify(entry.oldValue)}
                    </span>
                    <span className="sep"> </span>
                    <span className="arrow">→</span>
                    <span className="sep"> </span>
                    <span className="new">
                      {entry.newValue == null ? <Empty /> : JSON.stringify(entry.newValue)}
                    </span>
                  </p>
                </div>
                <div className="cl-td" role="cell">
                  <p className={`cl-reason${entry.reason ? "" : " empty"}`}>
                    {entry.reason ? String(entry.reason) : <Empty />}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
