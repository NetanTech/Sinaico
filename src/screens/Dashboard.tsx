"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import plus from "../assets/plus.svg";
import updateStock from "../assets/update-stock.svg";
import metricBox from "../assets/metric-box.svg";
import metricBoxRemove from "../assets/metric-box-remove.svg";
import metricTimer from "../assets/metric-timer.svg";
import metricDamaged from "../assets/metric-damaged.svg";
import metricReturned from "../assets/metric-returned.svg";
import arrowUp from "../assets/arrow-up-green.svg";
import arrowDown from "../assets/arrow-down-red.svg";
import arrowRight from "../assets/arrow-right.svg";
import alertHourglass from "../assets/alert-hourglass.svg";
import alertDown from "../assets/alert-down.svg";
import alertClock from "../assets/alert-clock.svg";
import alertIcon4 from "../assets/alert-icon-4.svg";
import negativeIcon from "../assets/negative-icon.svg";
import unassignedIcon from "../assets/unassigned-icon.svg";
import { Button } from "../components/Button";
import { StatusBadge } from "../components/StatusBadge";
import { acknowledgeAlert, fetchOverview } from "../lib/api/data";
import { cacheKey, getCached } from "../lib/api/cache";
import { getToken } from "../lib/auth/session";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./Dashboard.css";

type OverviewData = Awaited<ReturnType<typeof fetchOverview>>;

function readOverviewCache(): OverviewData | null {
  try {
    const token = getToken();
    if (!token) return null;
    return getCached<OverviewData>(cacheKey("/api/v1/overview", token))?.value ?? null;
  } catch {
    return null;
  }
}

const metricIcons = [metricBox, metricBoxRemove, metricTimer, metricDamaged, metricReturned];
const metricFilters: Record<string, string> = {
  "Active products": "All",
  "Out of stock": "Out of stock",
  Damaged: "Damaged",
  Returned: "Returned",
};

function alertTone(type: string) {
  if (type === "Expired" || type === "Expiring soon") return "amber";
  if (type === "Negative balance") return "red";
  if (type === "Out of stock") return "grey";
  return "pink";
}

function alertIconFor(type: string) {
  if (type === "Expired" || type === "Expiring soon") return alertHourglass;
  if (type === "Negative balance") return alertDown;
  if (type === "Out of stock") return alertIcon4;
  return alertClock;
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

function formatDelta(delta: string | number | null | undefined) {
  if (delta == null || delta === "") return "-";
  if (typeof delta === "number") {
    const sign = delta > 0 ? "+" : "";
    return `${sign}${Math.round(delta * 100) / 100}%`;
  }
  return String(delta);
}

const METRIC_PLACEHOLDERS = [
  "Active products",
  "Out of stock",
  "Expiring soon",
  "Damaged",
  "Returned",
] as const;

export function Dashboard() {
  const router = useRouter();
  const { user, token, ready } = useAuth();
  const cached = readOverviewCache();
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState("");
  const [data, setData] = useState<OverviewData | null>(cached);

  async function load(quiet = false) {
    if (!quiet) setLoading(true);
    setError("");
    try {
      setData(await fetchOverview());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load overview.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!ready) return;
    if (!token) {
      setLoading(false);
      return;
    }
    load(Boolean(cached));
  }, [ready, token]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
    const first = user?.name?.split(/\s+/)[0] || "there";
    return `Good ${part}, ${first}`;
  }, [user]);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [],
  );

  const pending = !ready || loading;
  const openAlerts = data?.openAlerts || [];
  const newCount = openAlerts.filter((alert) => alert.status === "new").length;
  const ackCount = openAlerts.filter((alert) => alert.status === "acknowledged").length;
  const metrics = data?.metrics?.length
    ? data.metrics
    : METRIC_PLACEHOLDERS.map((label) => ({ label, value: pending ? "…" : 0, delta: null, up: null }));

  async function onAcknowledge(id: string) {
    try {
      await acknowledgeAlert(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not acknowledge that alert.");
    }
  }

  return (
    <AppLayout breadcrumb={<strong>Overview</strong>}>
      <div className="page-header">
        <div>
          <h1>{greeting}</h1>
          <p className="subtitle">{todayLabel} · Stock position across all products</p>
        </div>
        <div className="page-actions">
          <Button
            variant="secondary"
            icon={<img src={assetSrc(plus)} alt="" />}
            onClick={() => router.push("/inventory/new")}
          >
            Add product
          </Button>
          <Button icon={<img src={assetSrc(updateStock)} alt="" />} onClick={() => router.push("/inventory")}>
            Update stock
          </Button>
        </div>
      </div>

      {error ? <p className="auth-error" style={{ textAlign: "left", marginBottom: 12 }}>{error}</p> : null}

      <div className={`metrics-row${pending ? " is-pending" : ""}`} aria-busy={pending}>
        {metrics.map((metric, index) => (
          <button
            key={metric.label}
            type="button"
            className="metric-card"
            disabled={pending}
            onClick={() => {
              if (metric.label === "Expiring soon") {
                router.push("/alerts");
                return;
              }
              router.push(`/inventory?filter=${encodeURIComponent(metricFilters[metric.label] ?? "All")}`);
            }}
          >
            <div className="metric-label">
              <img src={assetSrc(metricIcons[index] || metricBox)} alt="" />
              {metric.label}
            </div>
            <div className="metric-value">{metric.value}</div>
            <div className={`metric-delta ${metric.up ? "up" : "down"}`}>
              {metric.delta != null ? (
                <>
                  <img
                    src={assetSrc(metric.up ? arrowUp : arrowDown)}
                    alt=""
                    width={12}
                    height={12}
                  />
                  <span>{formatDelta(metric.delta)}</span>
                  <span className="hint">Since last month</span>
                </>
              ) : (
                <span className="hint">{pending ? "Loading" : "Current total"}</span>
              )}
            </div>
          </button>
        ))}
      </div>

      <div className={`dash-grid${pending ? " is-pending" : ""}`} aria-busy={pending}>
        <div className="dash-band">
          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-title">
                  <h2>Open alerts</h2>
                  <span className="count-pill">{pending ? "…" : openAlerts.length}</span>
                </div>
                <p className="panel-subtitle">
                  {pending ? "Loading alerts" : `${newCount} new, ${ackCount} acknowledged`}
                </p>
              </div>
              <button type="button" className="link-violet" onClick={() => router.push("/alerts")}>
                View all <img src={assetSrc(arrowRight)} alt="" />
              </button>
            </div>
            <div className="panel-list">
              {pending ? (
                <div className="list-row">
                  <div className="list-main">
                    <div className="meta">Loading…</div>
                  </div>
                </div>
              ) : openAlerts.length === 0 ? (
                <div className="list-row">
                  <div className="list-main">
                    <div className="meta">No open alerts.</div>
                  </div>
                </div>
              ) : (
                openAlerts.map((alert) => (
                  <div className="list-row" key={String(alert.id)}>
                    <div className={`alert-icon ${alertTone(String(alert.type))}`}>
                      <img src={assetSrc(alertIconFor(String(alert.type)))} alt="" />
                    </div>
                    <div className="list-main">
                      <div className="title-row">
                        <span className="title">{String(alert.product)}</span>
                        {alert.status === "new" ? <span className="new-dot" /> : null}
                      </div>
                      <div className="meta">{String(alert.type)}</div>
                    </div>
                    <div className="list-side">
                      <span className="list-time">{formatWhen(String(alert.createdAt))}</span>
                      {alert.status === "new" ? (
                        <button
                          type="button"
                          className="ack-btn"
                          onClick={() => onAcknowledge(String(alert.id))}
                        >
                          Acknowledge
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <div className="dash-stack">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-title">
                    <h2>Negative balances</h2>
                    <span className="count-pill">
                      {pending ? "…" : data?.negativeBalances.length || 0}
                    </span>
                  </div>
                  <p className="panel-subtitle">
                    Listed until a correction brings them to zero or above
                  </p>
                </div>
              </div>
              <div className="panel-list">
                {pending ? (
                  <div className="list-row">
                    <div className="list-main">
                      <div className="meta">Loading…</div>
                    </div>
                  </div>
                ) : (
                  (data?.negativeBalances || []).map((item) => (
                    <div className="list-row" key={String(item.product)}>
                      <img className="row-icon" src={assetSrc(negativeIcon)} alt="" />
                      <div className="list-main">
                        <div className="title">{String(item.product)}</div>
                        <div className="meta">Updated {formatWhen(String(item.since || ""))}</div>
                      </div>
                      <span className="qty-danger">
                        <span className="qty-num">{Number(item.qty)} </span>
                        <span className="qty-unit">{String(item.unit)}</span>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-title">
                    <h2>Stock without a batch</h2>
                    <span className="count-pill">
                      {pending ? "…" : data?.stockWithoutBatch.length || 0}
                    </span>
                  </div>
                  <p className="panel-subtitle">
                    Assign these units to a batch when details arrive
                  </p>
                </div>
              </div>
              <div className="panel-list">
                {pending ? (
                  <div className="list-row">
                    <div className="list-main">
                      <div className="meta">Loading…</div>
                    </div>
                  </div>
                ) : (
                  (data?.stockWithoutBatch || []).map((item) => (
                    <div className="list-row" key={String(item.product)}>
                      <img className="row-icon" src={assetSrc(unassignedIcon)} alt="" />
                      <div className="list-main">
                        <div className="title">{String(item.product)}</div>
                      </div>
                      <span className="batch-qty">
                        {Number(item.qty)} {String(item.unit)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>

        <div className="dash-band">
          <section className="panel changes-panel">
            <div className="panel-header">
              <div className="panel-title">
                <h2>Recent changes</h2>
              </div>
              <button type="button" className="link-violet" onClick={() => router.push("/change-log")}>
                Change log <img src={assetSrc(arrowRight)} alt="" />
              </button>
            </div>
            <div className="panel-list">
              {pending ? (
                <div className="list-row">
                  <div className="list-main">
                    <div className="meta">Loading…</div>
                  </div>
                </div>
              ) : (
                (data?.recentChanges || []).map((item) => (
                  <div className="list-row" key={String(item.id)}>
                    <div className="change-rail">
                      <div className="change-avatar amber">{String(item.initials)}</div>
                    </div>
                    <div className="change-body">
                      <div className="change-line">
                        <strong>{String(item.actor)}</strong> · {String(item.action)}
                      </div>
                      <div className="change-detail">{String(item.subject)}</div>
                      <div className="change-note">{String(item.reason || "")}</div>
                    </div>
                    <span className="list-time">{formatWhen(String(item.createdAt))}</span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <div className="panel-title">
                  <h2>Expiry watch</h2>
                  <span className="count-pill">{pending ? "…" : data?.expiryWatch.length || 0}</span>
                </div>
                <p className="panel-subtitle">Expired, and within the alert window</p>
              </div>
            </div>
            <div className="panel-list">
              {pending ? (
                <div className="list-row">
                  <div className="list-main">
                    <div className="meta">Loading…</div>
                  </div>
                </div>
              ) : (
                (data?.expiryWatch || []).map((item) => {
                  const date = String(item.expiryDate || "");
                  const [, monthNum, day] = date.split("-");
                  const month = monthNum
                    ? new Date(2000, Number(monthNum) - 1, 1).toLocaleString(undefined, { month: "short" })
                    : "";
                  return (
                    <div className="list-row" key={`${item.product}-${item.batchNumber}-${date}`}>
                      <div className={`date-chip${item.expired ? " danger" : ""}`}>
                        <span className="month">{month}</span>
                        <span className="day">{day}</span>
                      </div>
                      <div className="list-main">
                        <div className="title">{String(item.product)}</div>
                        <div className="meta">
                          {String(item.batchNumber)} · {Number(item.quantity)} {String(item.unit)}
                        </div>
                      </div>
                      <StatusBadge status={item.expired ? "Expired" : "Expiring"} />
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
