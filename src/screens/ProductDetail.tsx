"use client";

import { assetSrc, type AssetSource } from "../lib/asset";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import edit from "../assets/edit.svg";
import updateStockBtn from "../assets/update-stock-btn.svg";
import moreMenu from "../assets/more-menu.svg";
import archive from "../assets/archive.svg";
import addBatch from "../assets/add-batch.svg";
import batchCube from "../assets/batch-cube.svg";
import statusGood from "../assets/status-good.svg";
import statusExpiring from "../assets/status-expiring.svg";
import changeHistoryIcon from "../assets/change-history-icon.svg";
import alertDown from "../assets/alert-down.svg";
import calendar from "../assets/calendar.svg";
import modalClose from "../assets/modal-close.svg";
import archiveWarning from "../assets/archive-warning.svg";
import updateAudit from "../assets/update-audit.svg";
import updateReceived from "../assets/update-type-received.svg";
import updateProduced from "../assets/update-type-produced.svg";
import updateRemoved from "../assets/update-type-removed.svg";
import updateDamaged from "../assets/update-type-damaged.svg";
import updateExpired from "../assets/update-type-expired.svg";
import updateCorrected from "../assets/update-type-corrected.svg";
import { Button } from "../components/Button";
import { StatusBadge, type BadgeStatus } from "../components/StatusBadge";
import { TextField } from "../components/TextField";
import { updateReasonChips, updateStockTypes } from "../data/mockData";
import { ApiError } from "../lib/api/client";
import {
  addBatch as apiAddBatch,
  archiveProduct,
  fetchAlerts,
  fetchChangeLog,
  fetchPartners,
  fetchProduct,
  recordStock,
  updateProduct,
} from "../lib/api/data";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./Dashboard.css";
import "./Inventory.css";

const updateTypeIcons: Record<string, AssetSource> = {
  received: updateReceived,
  produced: updateProduced,
  removed: updateRemoved,
  damaged: updateDamaged,
  expired: updateExpired,
  corrected: updateCorrected,
};

type Product = Record<string, unknown>;
type Batch = {
  id: string;
  batchNumber: string;
  source: string;
  expiryDate: string | null;
  noExpiry: boolean;
  manufacturedOn: string | null;
  quantity: number;
  effectiveDate: string | null;
  enteredAt: string | null;
};

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return "-";
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

function daysUntil(iso: string | null) {
  if (!iso) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${iso}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function batchState(batch: Batch) {
  if (batch.noExpiry || !batch.expiryDate) return { label: "Good", urgent: false, hint: "No expiry" };
  const days = daysUntil(batch.expiryDate);
  if (days == null) return { label: "Good", urgent: false, hint: "" };
  if (days < 0) return { label: "Expired", urgent: true, hint: `Expired ${Math.abs(days)}d ago` };
  if (days <= 60) return { label: "Expiring", urgent: true, hint: `${days}d left` };
  return { label: "Good", urgent: false, hint: `${days}d left` };
}

function initialsFrom(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function ProductDetail() {
  const { productId } = useParams<{ productId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { token, ready } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [alerts, setAlerts] = useState<Array<Record<string, unknown>>>([]);
  const [history, setHistory] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState<"history" | "alerts">("history");
  const [addBatchOpen, setAddBatchOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveReason, setArchiveReason] = useState("");
  const [updateOpen, setUpdateOpen] = useState(() => searchParams.get("update") === "1");
  const [updateType, setUpdateType] = useState<(typeof updateStockTypes)[number]["id"]>("received");
  const [reason, setReason] = useState("");
  const [quantity, setQuantity] = useState("");
  const [batchId, setBatchId] = useState("");
  const [updateDate, setUpdateDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [updateSupplier, setUpdateSupplier] = useState("");
  const [updateStore, setUpdateStore] = useState("");
  const [partners, setPartners] = useState<Array<{ id: string; name: string }>>([]);
  const [correctDirection, setCorrectDirection] = useState<"decrease" | "increase">("decrease");
  const [inlineNewBatch, setInlineNewBatch] = useState(false);
  const [runBatchNumber, setRunBatchNumber] = useState("");
  const [runManufacturedOn, setRunManufacturedOn] = useState("");
  const [runExpiryDate, setRunExpiryDate] = useState("");
  const [runNoExpiry, setRunNoExpiry] = useState(false);
  const [noExpiry, setNoExpiry] = useState(false);
  const [batchNumber, setBatchNumber] = useState("");
  const [batchSource, setBatchSource] = useState("");
  const [manufacturedOn, setManufacturedOn] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(() => searchParams.get("edit") === "1");
  const [editName, setEditName] = useState("");
  const [editVariant, setEditVariant] = useState("");
  const [editMin, setEditMin] = useState("");
  const [editBatchTracking, setEditBatchTracking] = useState(true);

  const archiveParam = searchParams.get("archive") === "1";

  const load = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    setError("");
    try {
      const [row, alertRows, logRows] = await Promise.all([
        fetchProduct(productId),
        fetchAlerts({ tab: "open" }),
        fetchChangeLog(),
      ]);
      setProduct(row);
      setAlerts(alertRows.filter((alert) => String(alert.productId) === productId));
      setHistory(
        logRows.filter(
          (entry) =>
            String(entry.entityId) === productId ||
            (String(entry.entityType) === "batch" && String(entry.subject || "").includes(String(row.name || ""))),
        ),
      );
      const batches = (row.batches as Batch[]) || [];
      setBatchId(String(row.suggestedBatchId || batches[0]?.id || ""));
      setEditName(String(row.name || ""));
      setEditVariant(String(row.variant || ""));
      setEditMin(String(row.min ?? ""));
      setEditBatchTracking(Boolean(row.batchTracking));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this product.");
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (!ready || !token) return;
    load();
  }, [ready, token, load]);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    fetchPartners()
      .then((rows) => {
        if (!cancelled) setPartners(rows || []);
      })
      .catch(() => {
        if (!cancelled) setPartners([]);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  useEffect(() => {
    if (!product) return;
    const showBatches = Boolean(product.batchTracking);
    setTab(showBatches ? "alerts" : "history");
    if (archiveParam) {
      setMenuOpen(true);
      setArchiveOpen(true);
      return;
    }
    setMenuOpen(false);
  }, [archiveParam, product]);

  const batches = useMemo(() => ((product?.batches as Batch[]) || []), [product]);
  const showBatches = Boolean(product?.batchTracking);
  const unit = String(product?.unit || "pcs");
  const statusList = (product?.statuses as string[] | undefined) || [];
  const statusCandidates: BadgeStatus[] = [
    "In stock",
    "Low stock",
    "Out of stock",
    "Expired",
    "Expiring",
    "Unassigned",
    "Negative balance",
  ];
  const status = statusCandidates.find((item) => statusList.includes(item)) || "In stock";
  const titleName = String(product?.name || "");
  const titleVariant = String(product?.variant || "");
  const subtitle = `${product?.sku || ""} · ${product?.category || ""} · ${product?.type || ""}`;
  const alertCount = alerts.length;

  const stats = [
    {
      label: "Quantity on hand",
      value: String(product?.onHand ?? 0),
      unit,
      hint: showBatches ? "Sum of all batches" : "Single quantity",
    },
    {
      label: "Available",
      value: String(product?.available ?? 0),
      unit,
      hint: "Excludes expired stock",
    },
    {
      label: "Expired",
      value: String(product?.expired ?? 0),
      unit,
      hint: "Not counted as available",
    },
    {
      label: "Minimum level",
      value: String(product?.min ?? 0),
      unit,
      hint: "At or below minimum",
    },
  ];

  const details: [string, string][] = product
    ? [
        ["SKU", String(product.sku || "")],
        ["Category", String(product.category || "")],
        ["Product type", String(product.type || "")],
        ["Size or variant", titleVariant || "-"],
        ["Unit", String(product.unitName || product.unit || "")],
        ["Minimum level", `${product.min ?? 0} ${unit}`],
        ["Batch tracking", showBatches ? "On" : "Off"],
        ["Status", String(product.status || "Active")],
        ["Created", formatWhen(String(product.created || ""))],
        ["Last updated", formatWhen(String(product.updated || ""))],
      ]
    : [];

  const closeArchive = () => {
    setArchiveOpen(false);
    setArchiveReason("");
  };

  async function onArchive() {
    if (!productId) return;
    setBusy(true);
    setError("");
    try {
      await archiveProduct(productId, archiveReason.trim());
      closeArchive();
      router.push("/inventory");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not archive this product.");
    } finally {
      setBusy(false);
    }
  }

  async function onAddBatch() {
    if (!productId) return;
    setBusy(true);
    setError("");
    try {
      await apiAddBatch(productId, {
        batchNumber: batchNumber.trim(),
        source: batchSource.trim() || "Received",
        manufacturedOn: manufacturedOn || null,
        expiryDate: noExpiry ? null : expiryDate || null,
        noExpiry,
        effectiveDate: effectiveDate || undefined,
      });
      setAddBatchOpen(false);
      setBatchNumber("");
      setBatchSource("");
      setManufacturedOn("");
      setExpiryDate("");
      setEffectiveDate("");
      setNoExpiry(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add the batch.");
    } finally {
      setBusy(false);
    }
  }

  async function onUpdateStock() {
    if (!productId || !product) return;
    setBusy(true);
    setError("");
    try {
      const baseReason = reason.trim();
      const contextPrefix =
        updateType === "received" && updateSupplier.trim()
          ? `Supplier: ${updateSupplier.trim()}`
          : updateType === "removed" && updateStore.trim()
            ? `Store: ${updateStore.trim()}`
            : "";
      const finalReason = contextPrefix ? `${contextPrefix} · ${baseReason}` : baseReason;

      const rawQty = Number(quantity);
      const effectiveQty =
        updateType === "corrected"
          ? correctDirection === "decrease"
            ? -Math.abs(rawQty)
            : Math.abs(rawQty)
          : rawQty;

      const body: Record<string, unknown> = {
        type: updateType,
        quantity: effectiveQty,
        reason: finalReason,
        effectiveDate: updateDate || undefined,
        version: product.version,
      };
      if (showBatches) {
        if (updateType === "produced" || (updateType === "received" && inlineNewBatch)) {
          body.batch = {
            batchNumber: runBatchNumber.trim(),
            manufacturedOn: runManufacturedOn || null,
            expiryDate: runNoExpiry ? null : runExpiryDate || null,
            noExpiry: runNoExpiry,
          };
        } else if (batchId) {
          body.batchId = batchId;
        }
      }
      await recordStock(productId, body, crypto.randomUUID());
      setUpdateOpen(false);
      setQuantity("");
      setReason("");
      setBatchId("");
      setUpdateSupplier("");
      setUpdateStore("");
      setInlineNewBatch(false);
      setRunBatchNumber("");
      setRunManufacturedOn("");
      setRunExpiryDate("");
      setRunNoExpiry(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update stock.");
    } finally {
      setBusy(false);
    }
  }

  async function onSaveEdit() {
    if (!productId) return;
    setBusy(true);
    setError("");
    try {
      await updateProduct(productId, {
        name: editName.trim(),
        variant: editVariant.trim(),
        minStock: Number(editMin),
        batchTracking: editBatchTracking,
      });
      setEditOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save product changes.");
    } finally {
      setBusy(false);
    }
  }

  if (loading && !product) {
    return (
      <AppLayout
        breadcrumb={
          <>
            <Link href="/inventory">Inventory</Link>
            <span>/</span>
            <strong>Product</strong>
          </>
        }
      >
        <p className="subtitle">Loading product…</p>
      </AppLayout>
    );
  }

  if (!product) {
    return (
      <AppLayout
        breadcrumb={
          <>
            <Link href="/inventory">Inventory</Link>
            <span>/</span>
            <strong>Not found</strong>
          </>
        }
      >
        <p className="auth-error" style={{ textAlign: "left" }}>{error || "That product could not be found."}</p>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      breadcrumb={
        <>
          <Link href="/inventory">Inventory</Link>
          <span>/</span>
          <strong>{titleName}</strong>
        </>
      }
    >
      {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}

      <div className="detail-header">
        <div>
          <div className="status-wrap">
            <StatusBadge status={status} />
          </div>
          <h1>
            <span className="detail-title-name">{titleName}</span>{" "}
            <span className="detail-title-variant">{titleVariant}</span>
          </h1>
          <p className="subtitle">{subtitle}</p>
        </div>
        <div className="detail-actions">
          <button
            type="button"
            className="icon-btn bordered detail-more-btn"
            aria-label="More actions"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <img src={assetSrc(moreMenu)} alt="" width={16} height={16} />
          </button>
          {menuOpen ? (
            <div className="menu-popover detail-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                disabled={!showBatches}
                onClick={() => {
                  if (!showBatches) return;
                  setMenuOpen(false);
                  setAddBatchOpen(true);
                }}
              >
                <img src={assetSrc(addBatch)} alt="" width={18} height={18} />
                Add batch
              </button>
              <div className="menu-divider" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setArchiveOpen(true);
                }}
              >
                <img src={assetSrc(archive)} alt="" width={18} height={18} />
                Archive
              </button>
            </div>
          ) : null}
          <div className="detail-action-group">
            <Button
              variant="secondary"
              icon={<img src={assetSrc(edit)} alt="" width={16} height={16} />}
              onClick={() => setEditOpen(true)}
            >
              Edit
            </Button>
            <Button
              icon={<img src={assetSrc(updateStockBtn)} alt="" width={16} height={16} />}
              onClick={() => setUpdateOpen(true)}
            >
              Update stock
            </Button>
          </div>
        </div>
      </div>

      <div className="stat-grid product-stats">
        {stats.map((stat) => (
          <div className="stat-card" key={stat.label}>
            <div className="label">{stat.label}</div>
            <div className="value">
              <span className="num">{stat.value}</span>{" "}
              <span className="unit">{stat.unit}</span>
            </div>
            <div className="hint">{stat.hint}</div>
          </div>
        ))}
      </div>

      <div className="detail-grid">
        <div className="dash-col">
          <section className={`detail-panel batches-panel${showBatches ? "" : " batches-off"}`}>
            <div className="batches-header">
              <div className="panel-title" style={{ marginBottom: 0 }}>
                <h2>Batches</h2>
                <span className="count-pill">{showBatches ? batches.length : 0}</span>
              </div>
              {showBatches ? (
                <button type="button" className="add-batch-btn" onClick={() => setAddBatchOpen(true)}>
                  <img src={assetSrc(addBatch)} alt="" />
                  Add batch
                </button>
              ) : null}
            </div>
            {showBatches ? (
              <>
                <p className="batches-sub batches-sub-inline">
                  Stock is held per batch. Earliest expiry first.
                </p>
                <div className="batch-table-wrap">
                  <table className="batch-table">
                    <thead>
                      <tr>
                        <th>Batch</th>
                        <th>Source</th>
                        <th>Expiry</th>
                        <th>Entered</th>
                        <th className="col-qty">Quantity</th>
                        <th>State</th>
                      </tr>
                    </thead>
                    <tbody>
                      {batches.map((batch) => {
                        const state = batchState(batch);
                        return (
                          <tr key={batch.id}>
                            <td>
                              <div className="batch-id">
                                <img src={assetSrc(batchCube)} alt="" />
                                <span>{batch.batchNumber}</span>
                              </div>
                              <div className="batch-made">
                                {batch.manufacturedOn
                                  ? `Made ${formatDate(batch.manufacturedOn)}`
                                  : "-"}
                              </div>
                            </td>
                            <td>{batch.source}</td>
                            <td>
                              <div>{batch.noExpiry ? "No expiry" : formatDate(batch.expiryDate)}</div>
                              <div className={state.urgent ? "expiry-urgent" : "expiry-ok"}>
                                {state.hint}
                              </div>
                            </td>
                            <td className="muted-cell">{formatWhen(batch.enteredAt)}</td>
                            <td className="col-qty">
                              {batch.quantity} <span className="unit">{unit}</span>
                            </td>
                            <td>
                              {state.label === "Good" ? (
                                <span className="status-badge status-in">
                                  <img src={assetSrc(statusGood)} alt="" width={14} height={14} />
                                  Good
                                </span>
                              ) : (
                                <span className="status-badge status-expiring">
                                  <img src={assetSrc(statusExpiring)} alt="" width={14} height={14} />
                                  {state.label}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="batch-empty">
                <p>
                  Batch tracking is off for this product, so stock is held as a single quantity with
                  no expiry date. Turn it on in{" "}
                  <button type="button" className="batch-empty-link" onClick={() => setEditOpen(true)}>
                    Edit product
                  </button>{" "}
                  if this item has lot numbers.
                </p>
              </div>
            )}
          </section>

          <section className="detail-panel history-panel">
            <div className="underline-tabs">
              <button
                type="button"
                className={`underline-tab${tab === "history" ? " active" : ""}`}
                onClick={() => setTab("history")}
              >
                <img src={assetSrc(changeHistoryIcon)} alt="" />
                Change history
                <span className="tab-count">{history.length}</span>
              </button>
              <button
                type="button"
                className={`underline-tab${tab === "alerts" ? " active" : ""}`}
                onClick={() => setTab("alerts")}
              >
                Alerts
                <span className="tab-count">{alertCount}</span>
              </button>
            </div>

            {tab === "history" ? (
              <div className="history-list">
                {history.length === 0 ? (
                  <p className="subtitle">No changes recorded for this product yet.</p>
                ) : (
                  history.map((item) => {
                    const actor = String(item.actorName || item.actor || "Someone");
                    const oldVal = item.oldValue as Record<string, unknown> | null;
                    const newVal = item.newValue as Record<string, unknown> | null;
                    return (
                      <div className="history-row" key={String(item.id || item.createdAt)}>
                        <div className="change-avatar green">{initialsFrom(actor)}</div>
                        <div className="change-body">
                          <div className="history-top">
                            <p className="change-line">
                              <span className="change-name">{actor}</span>
                              <span className="change-rest"> · {String(item.action || "")}</span>
                            </p>
                            <span className="list-time">{formatWhen(String(item.createdAt || ""))}</span>
                          </div>
                          {oldVal || newVal ? (
                            <p className="change-detail">
                              <span className="old">{oldVal ? JSON.stringify(oldVal) : "-"}</span>
                              <span> </span>
                              <span className="arrow">→</span>
                              <span> </span>
                              <span className="new">{newVal ? JSON.stringify(newVal) : "-"}</span>
                            </p>
                          ) : null}
                          {item.reason ? <p className="change-note">{String(item.reason)}</p> : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="product-alerts">
                {alerts.length === 0 ? (
                  <p className="subtitle">No open alerts for this product.</p>
                ) : (
                  alerts.map((alert) => (
                    <div className="product-alert-row" key={String(alert.id)}>
                      <div className="product-alert-icon">
                        <img src={assetSrc(alertDown)} alt="" />
                      </div>
                      <div className="product-alert-body">
                        <div className="title">{String(alert.type || "")}</div>
                        <div className="meta">{String(alert.description || "")}</div>
                        <div className="raised">{formatWhen(String(alert.createdAt || ""))}</div>
                      </div>
                      {alert.status === "new" ? (
                        <span className="new-chip">
                          <span className="dot" />
                          New
                        </span>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>

        <section className="detail-panel details-panel">
          <div className="details-panel-head">
            <h2>Product details</h2>
          </div>
          <div className="details-list">
            {details.map(([key, value]) => (
              <div className="row" key={key}>
                <span className="key">{key}</span>
                <span className="val">{value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {archiveOpen ? (
        <div className="modal-backdrop archive-backdrop" onClick={closeArchive}>
          <div
            className="modal-dialog archive-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-dialog-title"
          >
            <div className="archive-dialog-head">
              <div>
                <h2 id="archive-dialog-title">Archive this product?</h2>
                <p>{titleName}</p>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={closeArchive}>
                <img src={assetSrc(modalClose)} alt="" width={20} height={20} />
              </button>
            </div>
            <div className="archive-dialog-body">
              <p className="archive-dialog-copy">
                Products are never deleted. Archiving hides it from the default list and stops new alerts.
                Its batches, stock updates and change history are kept, and you can restore it at any time.
              </p>
              <div className="archive-banner" role="status">
                <img src={assetSrc(archiveWarning)} alt="" width={24} height={24} />
                <div>
                  <p className="archive-banner-title">Check before archiving</p>
                  <p className="archive-banner-text">
                    {`This product still shows ${stats[0].value} ${unit} on hand. ${alertCount} open alert${
                      alertCount === 1 ? "" : "s"
                    } will be resolved automatically.`}
                  </p>
                </div>
              </div>
              <label className="archive-reason-field">
                <span className="archive-reason-label">
                  Reason <span className="archive-optional">Optional</span>
                </span>
                <textarea
                  className="archive-reason-input"
                  placeholder="e.g. Discontinued line"
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                  rows={3}
                />
              </label>
            </div>
            <div className="archive-dialog-foot">
              <Button variant="secondary" onClick={closeArchive}>
                Cancel
              </Button>
              <Button onClick={onArchive} disabled={busy}>
                {busy ? "Archiving…" : "Archive product"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {addBatchOpen ? (
        <div className="modal-backdrop" onClick={() => setAddBatchOpen(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>Add batch</h2>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setAddBatchOpen(false)}>
                <img src={assetSrc(modalClose)} alt="" />
              </button>
            </div>
            <div className="modal-body">
              <TextField
                label="Batch or lot number"
                placeholder="e.g. BSC-2611"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
              <TextField
                label="Source"
                placeholder="e.g. Received"
                value={batchSource}
                onChange={(e) => setBatchSource(e.target.value)}
              />
              <TextField
                label="Manufacturing date"
                type="date"
                value={manufacturedOn}
                onChange={(e) => setManufacturedOn(e.target.value)}
                trailing={<img src={assetSrc(calendar)} alt="" width={16} height={16} />}
              />
              <TextField
                label="Expiry date"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                disabled={noExpiry}
                trailing={<img src={assetSrc(calendar)} alt="" width={16} height={16} />}
              />
              <TextField
                label="Effective date"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                help="When this batch arrived or was made."
                trailing={<img src={assetSrc(calendar)} alt="" width={16} height={16} />}
              />
              <label className="check-row">
                <input type="checkbox" checked={noExpiry} onChange={(e) => setNoExpiry(e.target.checked)} />
                <span>
                  <strong>No expiry date</strong>
                  <span className="check-help">Only for stock that does not expire. Nothing will be invented.</span>
                </span>
              </label>
            </div>
            <div className="modal-footer">
              <Button variant="secondary" onClick={() => setAddBatchOpen(false)}>
                Cancel
              </Button>
              <Button onClick={onAddBatch} disabled={busy || !batchNumber.trim()}>
                {busy ? "Adding…" : "Add batch"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {editOpen ? (
        <div className="modal-backdrop" onClick={() => setEditOpen(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>Edit product</h2>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setEditOpen(false)}>
                <img src={assetSrc(modalClose)} alt="" />
              </button>
            </div>
            <div className="modal-body">
              <TextField label="Product name" value={editName} onChange={(e) => setEditName(e.target.value)} />
              <TextField
                label="Size or variant"
                value={editVariant}
                onChange={(e) => setEditVariant(e.target.value)}
              />
              <TextField
                label="Minimum stock level"
                type="number"
                value={editMin}
                onChange={(e) => setEditMin(e.target.value)}
              />
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={editBatchTracking}
                  onChange={(e) => setEditBatchTracking(e.target.checked)}
                />
                <span>
                  <strong>Track batches and expiry</strong>
                </span>
              </label>
            </div>
            <div className="modal-footer">
              <Button variant="secondary" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button onClick={onSaveEdit} disabled={busy || !editName.trim()}>
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {updateOpen ? (
        <div className="drawer-backdrop" onClick={() => setUpdateOpen(false)}>
          <aside className="update-drawer" onClick={(e) => e.stopPropagation()} aria-label="Update stock">
            <div className="drawer-header">
              <div>
                <h2>Update stock</h2>
                <p>
                  {titleName} · {String(product.sku || "")}
                </p>
              </div>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setUpdateOpen(false)}>
                <img src={assetSrc(modalClose)} alt="" />
              </button>
            </div>
            <div className="drawer-metrics">
              <div>
                <div className="m-label">On hand</div>
                <div className="m-value">
                  {stats[0].value} {unit}
                </div>
              </div>
              <div>
                <div className="m-label">Available</div>
                <div className="m-value">
                  {stats[1].value} {unit}
                </div>
              </div>
              <div>
                <div className="m-label">Minimum</div>
                <div className="m-value">
                  {stats[3].value} {unit}
                </div>
              </div>
            </div>
            <div className="drawer-section">
              <h3>Type of update</h3>
              <div className="update-type-grid">
                {updateStockTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    className={`update-type${updateType === type.id ? " active" : ""}`}
                    onClick={() => {
                      setUpdateType(type.id);
                      setInlineNewBatch(false);
                    }}
                  >
                    <span
                      className="type-icon"
                      style={{
                        WebkitMaskImage: `url(${assetSrc(updateTypeIcons[type.id])})`,
                        maskImage: `url(${assetSrc(updateTypeIcons[type.id])})`,
                      }}
                      aria-hidden
                    />
                    <span className="type-label">{type.label}</span>
                    <span className="type-hint">{type.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="drawer-section">
              {updateType === "corrected" ? (
                <div className="drawer-direction-row" role="group" aria-label="Correction direction">
                  <button
                    type="button"
                    className={`drawer-direction-btn${correctDirection === "decrease" ? " active" : ""}`}
                    onClick={() => setCorrectDirection("decrease")}
                  >
                    − Decrease
                  </button>
                  <button
                    type="button"
                    className={`drawer-direction-btn${correctDirection === "increase" ? " active" : ""}`}
                    onClick={() => setCorrectDirection("increase")}
                  >
                    + Increase
                  </button>
                </div>
              ) : null}

              {showBatches && updateType === "produced" ? (
                <div className="drawer-batch-card">
                  <h4>Batch created by this run</h4>
                  <TextField
                    label="Batch or lot number"
                    value={runBatchNumber}
                    onChange={(e) => setRunBatchNumber(e.target.value)}
                    placeholder="e.g. VCS-2611-A"
                  />
                  <div className="drawer-two-col">
                    <TextField
                      label="Manufacturing date (Optional)"
                      type="date"
                      value={runManufacturedOn}
                      onChange={(e) => setRunManufacturedOn(e.target.value)}
                    />
                    <TextField
                      label="Expiry date"
                      type="date"
                      value={runExpiryDate}
                      onChange={(e) => setRunExpiryDate(e.target.value)}
                      disabledLook={runNoExpiry}
                    />
                  </div>
                  <label className="drawer-check">
                    <input
                      type="checkbox"
                      checked={runNoExpiry}
                      onChange={(e) => setRunNoExpiry(e.target.checked)}
                    />
                    <span>
                      <strong>No expiry date</strong>
                      <small>Only for stock that genuinely does not expire. No date will be invented.</small>
                    </span>
                  </label>
                </div>
              ) : null}

              {showBatches && updateType !== "produced" ? (
                <div className="drawer-batch-group">
                  <span className="field-label">Batch</span>
                  <div className="drawer-batch-list">
                    {batches.length === 0 && updateType !== "received" ? (
                      <div className="drawer-batch-empty">
                        No batches yet. Receive or produce stock first, or add a batch.
                      </div>
                    ) : null}
                    {batches.map((batch) => {
                        const selected = !inlineNewBatch && batchId === batch.id;
                        return (
                          <button
                            key={batch.id}
                            type="button"
                            className={`drawer-batch-option${selected ? " active" : ""}`}
                            onClick={() => {
                              setInlineNewBatch(false);
                              setBatchId(batch.id);
                            }}
                          >
                            <span className={`drawer-radio${selected ? " checked" : ""}`} />
                            <span className="drawer-batch-meta">
                              <strong>{batch.batchNumber}</strong>
                              <small>
                                {batch.expiryDate ? `Expires ${batch.expiryDate}` : "No expiry"} · {batch.quantity} {unit}
                              </small>
                            </span>
                          </button>
                        );
                      })}
                    {updateType === "received" ? (
                      <>
                        <button
                          type="button"
                          className={`drawer-batch-option${!inlineNewBatch && batchId === "" ? " active" : ""}`}
                          onClick={() => {
                            setInlineNewBatch(false);
                            setBatchId("");
                          }}
                        >
                          <span className={`drawer-radio${!inlineNewBatch && batchId === "" ? " checked" : ""}`} />
                          <span className="drawer-batch-meta">
                            <strong>Batch not known yet</strong>
                            <small>Recorded as unassigned, assign it to a batch later</small>
                          </span>
                          <span className="drawer-unassigned-pill">Unassigned</span>
                        </button>
                        <button
                          type="button"
                          className={`drawer-batch-option drawer-batch-new-row${inlineNewBatch ? " active" : ""}`}
                          onClick={() => setInlineNewBatch((v) => !v)}
                        >
                          <span className={`drawer-radio${inlineNewBatch ? " checked" : ""}`} />
                          <span className="drawer-new-batch-label">+ New batch</span>
                        </button>
                      </>
                    ) : null}
                  </div>
                  {updateType === "received" && inlineNewBatch ? (
                    <div className="drawer-batch-card">
                      <h4>New batch</h4>
                      <TextField
                        label="Batch or lot number"
                        value={runBatchNumber}
                        onChange={(e) => setRunBatchNumber(e.target.value)}
                        placeholder="e.g. VCS-2611-A"
                      />
                      <div className="drawer-two-col">
                        <TextField
                          label="Manufacturing date (Optional)"
                          type="date"
                          value={runManufacturedOn}
                          onChange={(e) => setRunManufacturedOn(e.target.value)}
                        />
                        <TextField
                          label="Expiry date"
                          type="date"
                          value={runExpiryDate}
                          onChange={(e) => setRunExpiryDate(e.target.value)}
                          disabledLook={runNoExpiry}
                        />
                      </div>
                      <label className="drawer-check">
                        <input
                          type="checkbox"
                          checked={runNoExpiry}
                          onChange={(e) => setRunNoExpiry(e.target.checked)}
                        />
                        <span>
                          <strong>No expiry date</strong>
                          <small>Only for stock that genuinely does not expire. No date will be invented.</small>
                        </span>
                      </label>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="drawer-two-col">
                <TextField
                  label="Quantity"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  suffix={unit}
                  placeholder="0"
                />
                <TextField
                  label="Date"
                  type="date"
                  value={updateDate}
                  onChange={(e) => setUpdateDate(e.target.value)}
                />
              </div>

              {updateType === "received" ? (
                <label className="field">
                  <span className="field-label">Suppliers</span>
                  <div className="field-control">
                    <select value={updateSupplier} onChange={(e) => setUpdateSupplier(e.target.value)}>
                      <option value="">Select supplier</option>
                      {partners.map((partner) => (
                        <option key={partner.id} value={partner.name}>
                          {partner.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              ) : null}

              {updateType === "removed" ? (
                <label className="field">
                  <span className="field-label">Store</span>
                  <div className="field-control">
                    <select value={updateStore} onChange={(e) => setUpdateStore(e.target.value)}>
                      <option value="">Select store</option>
                      {partners.map((partner) => (
                        <option key={partner.id} value={partner.name}>
                          {partner.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              ) : null}

              <label className="field">
                <span className="field-label">Reason</span>
                <textarea
                  className="drawer-textarea"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="What happened? e.g. dispatched to Lekki retail partner, order #4480"
                />
              </label>
              <div className="reason-chips">
                {updateReasonChips.map((chip) => (
                  <button key={chip} type="button" className="reason-chip" onClick={() => setReason(chip)}>
                    {chip}
                  </button>
                ))}
              </div>
            </div>
            <div className="drawer-audit">
              <img src={assetSrc(updateAudit)} alt="" />
              <p>Your name and the time are saved with this update and shown in the change log.</p>
            </div>
            <div className="drawer-footer drawer-footer-row">
              <Button variant="secondary" onClick={() => setUpdateOpen(false)} disabled={busy}>
                Cancel
              </Button>
              <Button
                onClick={onUpdateStock}
                disabled={
                  busy ||
                  !quantity ||
                  !reason.trim() ||
                  (showBatches &&
                    (updateType === "produced" || (updateType === "received" && inlineNewBatch)) &&
                    !runBatchNumber.trim())
                }
              >
                {busy ? "Recording…" : "Record update"}
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </AppLayout>
  );
}
