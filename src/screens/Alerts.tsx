"use client";

import { assetSrc, type AssetSource } from "../lib/asset";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import btnRecipients from "../assets/alerts-btn-recipients.svg";
import btnAckAll from "../assets/alerts-btn-ack-all.svg";
import filterNegative from "../assets/alerts-filter-negative.svg";
import filterOut from "../assets/alerts-filter-out.svg";
import filterLow from "../assets/alerts-filter-low.svg";
import filterExpired from "../assets/alerts-filter-expired.svg";
import filterExpiring from "../assets/alerts-filter-expiring.svg";
import rowHourglass from "../assets/alerts-row-hourglass.svg";
import rowDown from "../assets/alerts-row-down.svg";
import rowClock from "../assets/alerts-row-clock.svg";
import rowSlash from "../assets/alerts-row-slash.svg";
import rowMinus from "../assets/alerts-row-minus.svg";
import ackCheck from "../assets/alerts-ack-check.svg";
import acknowledgedIcon from "../assets/alerts-acknowledged.svg";
import chevron from "../assets/alerts-chevron.svg";
import drawerClose from "../assets/alerts-drawer-close.svg";
import stepDone from "../assets/alerts-step-done.svg";
import stepPending from "../assets/alerts-step-pending.svg";
import { Button } from "../components/Button";
import { StatusBadge, type BadgeStatus } from "../components/StatusBadge";
import { alertTabs, type AlertRow, type AlertType } from "../data/mockData";
import {
  acknowledgeAlert,
  acknowledgeAllAlerts,
  fetchAlerts,
  fetchSettings,
  fetchUsers,
  resolveAlert,
} from "../lib/api/data";
import { cacheKey, getCached } from "../lib/api/cache";
import { getToken } from "../lib/auth/session";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./Dashboard.css";
import "./Alerts.css";

function readAlertsCache(tab: "open" | "resolved") {
  try {
    const token = getToken();
    if (!token) return null;
    return getCached<Array<Record<string, unknown>>>(cacheKey(`/api/v1/alerts?tab=${tab}`, token))?.value ?? null;
  } catch {
    return null;
  }
}

type TabId = (typeof alertTabs)[number]["id"];

const ALERT_TYPES: AlertType[] = [
  "Negative balance",
  "Out of stock",
  "Low stock",
  "Expired",
  "Expiring soon",
];

const filterIcons: Record<AlertType, AssetSource> = {
  "Negative balance": filterNegative,
  "Out of stock": filterOut,
  "Low stock": filterLow,
  Expired: filterExpired,
  "Expiring soon": filterExpiring,
};

const rowIcons: Record<AlertType, { icon: AssetSource; tone: string }> = {
  Expired: { icon: rowHourglass, tone: "danger" },
  "Low stock": { icon: rowDown, tone: "warning" },
  "Expiring soon": { icon: rowClock, tone: "danger" },
  "Out of stock": { icon: rowSlash, tone: "neutral" },
  "Negative balance": { icon: rowMinus, tone: "danger" },
};

type RecipientPerson = { name: string; initials: string; role: string };
type RowState = { acknowledged: boolean; acknowledgedBy?: string; resolved: boolean };

function badgeFor(type: AlertType): { status: BadgeStatus; label?: string } {
  if (type === "Expiring soon") return { status: "Expiring", label: "Expiring soon" };
  return { status: type };
}

function mapAlert(row: Record<string, unknown>): AlertRow {
  return {
    id: String(row.id),
    type: row.type as AlertType,
    product: String(row.product || ""),
    sku: String(row.sku || ""),
    batch: row.batch ? String(row.batch) : undefined,
    description: String(row.description || ""),
    raised: row.createdAt
      ? new Date(String(row.createdAt)).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "",
    qty: String(row.quantity ?? ""),
    unit: String(row.unit || ""),
    negative: row.type === "Negative balance",
    acknowledged: row.status === "acknowledged" || row.status === "resolved",
    acknowledgedBy: row.acknowledgedBy ? String(row.acknowledgedBy) : undefined,
    extraLabel: String(row.extraLabel || ""),
    extraValue: String(row.extraValue || ""),
  };
}

function isResolved(row: Record<string, unknown>) {
  return row.status === "resolved";
}

function initialsFrom(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function Alerts() {
  const router = useRouter();
  const { token, ready } = useAuth();
  const [tab, setTab] = useState<TabId>("open");
  const [filter, setFilter] = useState<AlertType | null>(null);
  const [openRows, setOpenRows] = useState<AlertRow[]>(() => (readAlertsCache("open") || []).map(mapAlert));
  const [resolvedRows, setResolvedRows] = useState<AlertRow[]>(() =>
    (readAlertsCache("resolved") || []).map(mapAlert),
  );
  const [state, setState] = useState<Record<string, RowState>>(() => {
    const openRaw = readAlertsCache("open") || [];
    const resolvedRaw = readAlertsCache("resolved") || [];
    return Object.fromEntries(
      [...openRaw, ...resolvedRaw].map((raw) => {
        const row = mapAlert(raw);
        return [
          row.id,
          {
            acknowledged: row.acknowledged,
            acknowledgedBy: row.acknowledgedBy,
            resolved: isResolved(raw),
          },
        ];
      }),
    );
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [recipientsByType, setRecipientsByType] = useState<Record<string, RecipientPerson[]>>({});

  const load = useCallback(async () => {
    setError("");
    try {
      const [openRaw, resolvedRaw, settings, users] = await Promise.all([
        fetchAlerts({ tab: "open" }),
        fetchAlerts({ tab: "resolved" }),
        fetchSettings().catch(() => null),
        fetchUsers().catch(() => [] as Array<Record<string, unknown>>),
      ]);

      const openMapped = openRaw.map(mapAlert);
      const resolvedMapped = resolvedRaw.map(mapAlert);
      setOpenRows(openMapped);
      setResolvedRows(resolvedMapped);

      const allRaw = [...openRaw, ...resolvedRaw];
      const allMapped = [...openMapped, ...resolvedMapped];
      setState(
        Object.fromEntries(
          allRaw.map((raw, index) => {
            const row = allMapped[index];
            return [
              row.id,
              {
                acknowledged: row.acknowledged,
                acknowledgedBy: row.acknowledgedBy,
                resolved: isResolved(raw),
              },
            ];
          }),
        ),
      );

      if (settings) {
        const activeUsers = users.filter((user) => String(user.status) !== "Deactivated");
        const byType: Record<string, RecipientPerson[]> = {};
        for (const type of ALERT_TYPES) byType[type] = [];

        const recipients = (settings.recipients as Array<Record<string, unknown>>) || [];
        for (const recipient of recipients) {
          const alertType = String(recipient.alertType || "");
          if (!byType[alertType]) byType[alertType] = [];
          if (recipient.userId) {
            const user = activeUsers.find((item) => String(item.id) === String(recipient.userId));
            if (!user) continue;
            const name = String(user.name || "");
            byType[alertType].push({
              name,
              initials: String(user.initials || initialsFrom(name)),
              role: String(user.role || ""),
            });
          } else if (recipient.role) {
            const role = String(recipient.role);
            for (const user of activeUsers.filter((item) => String(item.role) === role)) {
              const name = String(user.name || "");
              byType[alertType].push({
                name,
                initials: String(user.initials || initialsFrom(name)),
                role,
              });
            }
          }
        }

        for (const type of Object.keys(byType)) {
          const seen = new Set<string>();
          byType[type] = byType[type].filter((person) => {
            if (seen.has(person.name)) return false;
            seen.add(person.name);
            return true;
          });
        }
        setRecipientsByType(byType);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load alerts.");
    }
  }, []);

  useEffect(() => {
    if (!ready || !token) return;
    load();
  }, [ready, token, load]);

  const pool = tab === "resolved" ? resolvedRows : openRows;

  const tabCounts = useMemo(
    () => ({
      open: openRows.length,
      new: openRows.filter((row) => !state[row.id]?.acknowledged).length,
      acknowledged: openRows.filter((row) => state[row.id]?.acknowledged).length,
      resolved: resolvedRows.length,
    }),
    [openRows, resolvedRows, state],
  );

  const filterCounts = useMemo(() => {
    const tabPool =
      tab === "new"
        ? openRows.filter((row) => !state[row.id]?.acknowledged)
        : tab === "acknowledged"
          ? openRows.filter((row) => state[row.id]?.acknowledged)
          : tab === "resolved"
            ? resolvedRows
            : openRows;
    const counts: Record<string, number> = {};
    for (const type of ALERT_TYPES) {
      counts[type] = tabPool.filter((row) => row.type === type).length;
    }
    return counts;
  }, [openRows, resolvedRows, state, tab]);

  const rows = useMemo(() => {
    return pool.filter((row) => {
      const s = state[row.id];
      if (!s) return false;
      if (filter && row.type !== filter) return false;
      if (tab === "resolved") return s.resolved;
      if (tab === "new") return !s.acknowledged;
      if (tab === "acknowledged") return s.acknowledged;
      return true;
    });
  }, [pool, filter, state, tab]);

  const selected = [...openRows, ...resolvedRows].find((row) => row.id === selectedId) ?? null;

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const acknowledge = async (id: string) => {
    try {
      await acknowledgeAlert(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not acknowledge that alert.");
    }
  };

  const acknowledgeAll = async () => {
    try {
      await acknowledgeAllAlerts();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not acknowledge alerts.");
    }
  };

  const closeDrawer = () => setSelectedId(null);

  const resolve = async (id: string) => {
    try {
      await resolveAlert(id);
      closeDrawer();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resolve that alert.");
    }
  };

  const openDrawer = (id: string) => {
    setNote("");
    setSelectedId(id);
  };

  return (
    <AppLayout breadcrumb={<strong>Alerts</strong>}>
      <div className="page-header alerts-header">
        <div>
          <h1>Alerts</h1>
          <p className="subtitle">
            One alert per condition; it resolves on its own when the condition clears.
          </p>
        </div>
        <div className="page-actions">
          <Button
            variant="secondary"
            className="alerts-btn alerts-btn-recipients"
            icon={<img src={assetSrc(btnRecipients)} alt="" />}
            onClick={() => router.push("/settings?tab=alert-recipients")}
          >
            Recipients
          </Button>
          <Button
            className="alerts-btn"
            icon={<img src={assetSrc(btnAckAll)} alt="" />}
            onClick={acknowledgeAll}
          >
            Acknowledge all
          </Button>
        </div>
      </div>

      {error ? <p className="auth-error" style={{ textAlign: "left", marginBottom: 12 }}>{error}</p> : null}

      <div className="alerts-tabs" role="tablist">
        {alertTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`alerts-tab${tab === item.id ? " active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            <span className="alerts-tab-count">{tabCounts[item.id]}</span>
          </button>
        ))}
      </div>

      <div className="alerts-filters">
        <button
          type="button"
          className={`alerts-pill${filter === null ? " active" : ""}`}
          onClick={() => setFilter(null)}
        >
          All
        </button>
        {ALERT_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            className={`alerts-pill${filter === type ? " active" : ""}`}
            onClick={() => setFilter(type)}
          >
            <img src={assetSrc(filterIcons[type])} alt="" />
            {type}
            <span>{filterCounts[type] || 0}</span>
          </button>
        ))}
      </div>

      <div className="alerts-card">
        {rows.length === 0 ? (
          <div className="alerts-empty">No alerts to show.</div>
        ) : (
          rows.map((row) => (
            <AlertListItem
              key={row.id}
              row={row}
              state={state[row.id]}
              onOpen={() => openDrawer(row.id)}
              onAcknowledge={() => acknowledge(row.id)}
            />
          ))
        )}
      </div>

      {selected ? (
        <AlertDrawer
          row={selected}
          state={state[selected.id]}
          note={note}
          recipients={recipientsByType[selected.type] || []}
          onNote={setNote}
          onClose={closeDrawer}
          onAcknowledge={() => acknowledge(selected.id)}
          onResolve={() => resolve(selected.id)}
        />
      ) : null}
    </AppLayout>
  );
}

function AlertListItem({
  row,
  state,
  onOpen,
  onAcknowledge,
}: {
  row: AlertRow;
  state: RowState;
  onOpen: () => void;
  onAcknowledge: () => void;
}) {
  const icon = rowIcons[row.type];
  const badge = badgeFor(row.type);
  const raised =
    state.acknowledged && state.acknowledgedBy
      ? `Raised ${row.raised} · acknowledged by ${state.acknowledgedBy}`
      : `Raised ${row.raised}`;

  return (
    <div className="alerts-item" onClick={onOpen}>
      <span className={`alerts-type-icon ${icon.tone}`}>
        <img src={assetSrc(icon.icon)} alt="" />
      </span>
      <div className="alerts-main">
        <div className="alerts-title-row">
          <span className="alerts-product">{row.product}</span>
          {row.batch ? <span className="alerts-batch">{row.batch}</span> : null}
        </div>
        <div className="alerts-desc">
          <p>{row.description}</p>
        </div>
        <p className="alerts-raised">{raised}</p>
      </div>
      <div className="alerts-badge-col">
        <StatusBadge {...badge} />
      </div>
      <p className="alerts-qty">
        <span className={row.negative ? "negative" : undefined}>{row.qty}</span>{" "}
        <span className="unit">{row.unit}</span>
      </p>
      <div className="alerts-actions">
        {state.resolved ? (
          <span className="alerts-chip">
            <img src={assetSrc(acknowledgedIcon)} alt="" />
            Resolved
          </span>
        ) : state.acknowledged ? (
          <span className="alerts-chip">
            <img src={assetSrc(acknowledgedIcon)} alt="" />
            Acknowledged
          </span>
        ) : (
          <button
            type="button"
            className="alerts-ack"
            onClick={(event) => {
              event.stopPropagation();
              onAcknowledge();
            }}
          >
            <img src={assetSrc(ackCheck)} alt="" />
            Acknowledge
          </button>
        )}
        <button
          type="button"
          className="alerts-open"
          aria-label={`Open alert for ${row.product}`}
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
        >
          <img src={assetSrc(chevron)} alt="" />
        </button>
      </div>
    </div>
  );
}

function AlertDrawer({
  row,
  state,
  note,
  recipients,
  onNote,
  onClose,
  onAcknowledge,
  onResolve,
}: {
  row: AlertRow;
  state: RowState;
  note: string;
  recipients: RecipientPerson[];
  onNote: (value: string) => void;
  onClose: () => void;
  onAcknowledge: () => void;
  onResolve: () => void;
}) {
  const badge = badgeFor(row.type);
  const subtitle = row.batch ? `${row.sku} · Batch ${row.batch}` : row.sku;
  const steps = [
    { title: "Raised", detail: `${row.raised} · System`, done: true },
    {
      title: "Acknowledged",
      detail: state.acknowledged ? state.acknowledgedBy || "Acknowledged" : "Waiting",
      done: state.acknowledged,
    },
    {
      title: "Resolved",
      detail: state.resolved ? "Resolved" : "Condition still applies",
      done: state.resolved,
    },
  ];

  return (
    <>
      <div className="alerts-overlay" onClick={onClose} />
      <aside className="alerts-dialog" role="dialog" aria-modal="true" aria-label={row.type}>
        <div className="alerts-dialog-head">
          <h2>{row.type}</h2>
          <button type="button" aria-label="Close" onClick={onClose}>
            <img src={assetSrc(drawerClose)} alt="" />
          </button>
        </div>

        <div className="alerts-dialog-body">
          <div className="alerts-dialog-card">
            <div className="alerts-dialog-card-top">
              <div>
                <h3>{row.product}</h3>
                <p className="sub">{subtitle}</p>
              </div>
              <StatusBadge {...badge} />
            </div>
            <p className="alerts-dialog-desc">{row.description}</p>
            <div className="alerts-dialog-stats">
              <div className="alerts-dialog-stats-grid">
                <div>
                  <p className="label">Quantity</p>
                  <p className="value">
                    {row.qty} {row.unit}
                  </p>
                </div>
                <div>
                  <p className="label">{row.extraLabel}</p>
                  <p className="value">{row.extraValue}</p>
                </div>
              </div>
            </div>
          </div>

          <h4 className="alerts-dialog-heading">Progress</h4>
          <ol className="alerts-steps">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className={`alerts-step${index === steps.length - 1 ? " last" : ""}${step.done ? " done" : ""}`}
              >
                <img src={assetSrc(step.done ? stepDone : stepPending)} alt="" />
                <div className="alerts-step-text">
                  <p className="title">{step.title}</p>
                  <p className="detail">{step.detail}</p>
                </div>
                {index < steps.length - 1 ? <span className="alerts-step-line" /> : null}
              </li>
            ))}
          </ol>

          <h4 className="alerts-dialog-heading">Shown to</h4>
          {recipients.length === 0 ? (
            <p className="subtitle">No recipients configured for this alert type.</p>
          ) : (
            <ul className="alerts-recipients">
              {recipients.map((person) => (
                <li key={`${person.name}-${person.role}`}>
                  <span className="alerts-avatar">{person.initials}</span>
                  <span className="name">{person.name}</span>
                  <span className="role">{person.role}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="alerts-note-field">
            <label htmlFor="alert-resolution-note">
              Resolution note <span>Optional</span>
            </label>
            <textarea
              id="alert-resolution-note"
              value={note}
              onChange={(event) => onNote(event.target.value)}
              placeholder="e.g. Reorder placed with supplier, delivery Friday"
            />
            <p>
              The condition still applies. Resolving closes this alert; a new one is raised only if
              the condition clears and happens again.
            </p>
          </div>
        </div>

        <div className="alerts-dialog-foot">
          <Button
            variant="secondary"
            className="alerts-dialog-btn"
            disabled={state.acknowledged}
            onClick={onAcknowledge}
          >
            Acknowledge
          </Button>
          <Button onClick={onResolve}>Resolve</Button>
        </div>
      </aside>
    </>
  );
}
