"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import exportCsv from "../assets/export-csv.svg";
import addProduct from "../assets/add-product.svg";
import searchIcon from "../assets/search.svg";
import dropdownChevron from "../assets/dropdown-chevron.svg";
import moreHorizontal from "../assets/more-horizontal.svg";
import menuViewDetails from "../assets/menu-view-details.svg";
import menuUpdateStock from "../assets/menu-update-stock.svg";
import menuEditProduct from "../assets/menu-edit-product.svg";
import archive from "../assets/archive.svg";
import pagePrev from "../assets/page-prev.svg";
import pageNext from "../assets/page-next.svg";
import { Button } from "../components/Button";
import { StatusBadge } from "../components/StatusBadge";
import { Toggle } from "../components/Toggle";
import { API_URL } from "../lib/api/client";
import { fetchProducts } from "../lib/api/data";
import { getToken } from "../lib/auth/session";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./Dashboard.css";
import "./Inventory.css";

const filters = [
  "All",
  "Low stock",
  "Out of stock",
  "Negative",
  "Outbound",
  "Expired",
  "Unassigned",
  "Damaged",
  "Returned",
] as const;

type InventoryFilter = (typeof filters)[number];

function normalizeFilter(value: string | null): InventoryFilter | null {
  if (!value) return null;
  if (value === "Expiring") return "Outbound";
  return filters.some((item) => item === value) ? (value as InventoryFilter) : null;
}

type ProductRow = {
  id: string;
  name: string;
  variant: string;
  sku: string;
  type: string;
  category: string;
  available: number | string;
  unit: string;
  min: number;
  bar: string;
  statuses: string[];
  nextExpiry: string;
  updated: string;
  negative?: boolean;
};

function formatUpdated(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return `Today, ${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function stockFill(row: ProductRow) {
  if (row.bar === "outOfStock") return 0;
  const available = Number(row.available);
  const min = Number(row.min);
  if (!min) return 100;
  return Math.max(8, Math.min(100, Math.round((Math.abs(available) / (min * 1.5)) * 100)));
}

export function Inventory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, ready } = useAuth();
  const requested = searchParams.get("filter");
  const requestedFilter = normalizeFilter(requested);
  const [filter, setFilter] = useState<InventoryFilter>(requestedFilter || "All");
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const activeFilter = requestedFilter || filter;

  const selectFilter = (next: InventoryFilter) => {
    setFilter(next);
    router.replace(next === "All" ? "/inventory" : `/inventory?filter=${encodeURIComponent(next)}`);
  };

  const apiStatus = useMemo(() => {
    if (activeFilter === "All" || activeFilter === "Damaged" || activeFilter === "Returned") return undefined;
    return activeFilter;
  }, [activeFilter]);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const result = await fetchProducts({
          status: apiStatus,
          q: query.trim() || undefined,
          archived: showArchived ? "1" : undefined,
          page: 1,
          pageSize: 100,
        });
        if (cancelled) return;
        let items = (result.data || []) as unknown as ProductRow[];
        if (activeFilter === "Damaged" || activeFilter === "Returned") {
          items = [];
        }
        setRows(items);
        setTotal(result.meta?.total ?? items.length);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load inventory.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [ready, token, apiStatus, query, showArchived, activeFilter]);

  async function onExport() {
    const auth = getToken();
    if (!auth) return;
    const params = new URLSearchParams();
    if (apiStatus) params.set("status", apiStatus);
    if (query.trim()) params.set("q", query.trim());
    if (showArchived) params.set("archived", "1");
    const response = await fetch(`${API_URL}/api/v1/products/export.csv?${params}`, {
      headers: { Authorization: `Bearer ${auth}` },
    });
    if (!response.ok) {
      setError("Could not export CSV.");
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "inventory.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppLayout breadcrumb={<strong>Inventory</strong>}>
      <div className="page-header">
        <div>
          <h1>Inventory</h1>
          <p className="subtitle">Every product, its batches and quantity on hand.</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={<img src={assetSrc(exportCsv)} alt="" />} onClick={onExport}>
            Export CSV
          </Button>
          <Button icon={<img src={assetSrc(addProduct)} alt="" />} onClick={() => router.push("/inventory/new")}>
            Add product
          </Button>
        </div>
      </div>

      {error ? <p className="auth-error" style={{ textAlign: "left", marginBottom: 12 }}>{error}</p> : null}

      <div className="inv-toolbar">
        <div className="segmented" role="tablist" aria-label="Inventory filters">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={activeFilter === item}
              className={`segmented-tab${activeFilter === item ? " active" : ""}`}
              onClick={() => selectFilter(item)}
            >
              {item}
              {item === "All" ? <span className="count">{total}</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="inv-controls">
        <label className="inv-search">
          <img src={assetSrc(searchIcon)} alt="" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, SKU or batch number"
          />
        </label>
        <button type="button" className="inv-select">
          All categories
          <img src={assetSrc(dropdownChevron)} alt="" />
        </button>
        <button type="button" className="inv-select">
          Status
          <img src={assetSrc(dropdownChevron)} alt="" />
        </button>
        <div className="archived-toggle">
          <Toggle checked={showArchived} onChange={setShowArchived} ariaLabel="Show archived" />
          <span>Show archived</span>
        </div>
      </div>

      <div className="inv-table-wrap">
        <table className="inv-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th className="col-available">Available</th>
              <th>Status</th>
              <th>Next expiry</th>
              <th>Updated</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7}>Loading products…</td>
              </tr>
            ) : null}
            {!loading && rows.length === 0 ? (
              <tr>
                <td colSpan={7}>No products in this view.</td>
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.id} onClick={() => router.push(`/inventory/${row.id}`)}>
                <td className="product-cell">
                  <div className="name">
                    {row.name} {row.variant}
                  </div>
                  <div className="sku">
                    {row.sku} · {row.type}
                  </div>
                </td>
                <td>{row.category}</td>
                <td className="stock-cell col-available">
                  <div className="qty">
                    {row.available} {row.unit}
                  </div>
                  <div className={`stock-bar ${row.bar}`}>
                    <span style={{ width: `${stockFill(row)}%` }} />
                  </div>
                  <div className="stock-min">min {row.min}</div>
                </td>
                <td>
                  <div className="status-cell">
                    {(row.statuses || []).map((status) => (
                      <StatusBadge key={status} status={status as never} />
                    ))}
                  </div>
                </td>
                <td>{row.nextExpiry || "—"}</td>
                <td>{formatUpdated(row.updated)}</td>
                <td className="row-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Actions for ${row.name}`}
                    onClick={() => setMenuId((id) => (id === row.id ? null : row.id))}
                  >
                    <img src={assetSrc(moreHorizontal)} alt="" />
                  </button>
                  {menuId === row.id ? (
                    <div className="menu-popover inv-row-menu" role="menu">
                      <button type="button" role="menuitem" onClick={() => router.push(`/inventory/${row.id}`)}>
                        <img src={assetSrc(menuViewDetails)} alt="" width={20} height={20} />
                        View details
                      </button>
                      <button type="button" role="menuitem" onClick={() => router.push(`/inventory/${row.id}?update=1`)}>
                        <img src={assetSrc(menuUpdateStock)} alt="" width={18} height={18} />
                        Update stock
                      </button>
                      <button type="button" role="menuitem" onClick={() => router.push(`/inventory/${row.id}?edit=1`)}>
                        <img src={assetSrc(menuEditProduct)} alt="" width={18} height={18} />
                        Edit product
                      </button>
                      <div className="menu-divider" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => router.push(`/inventory/${row.id}?archive=1`)}
                      >
                        <img src={assetSrc(archive)} alt="" width={18} height={18} />
                        Archive
                      </button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="inv-footer">
        <span>
          {rows.length === 0
            ? `No products in this view · archived ${showArchived ? "shown" : "hidden"}`
            : `Showing 1–${rows.length} of ${total} products · archived ${showArchived ? "shown" : "hidden"}`}
        </span>
        <div className="pagination">
          <button type="button" className="page-btn disabled" aria-label="Previous page">
            <img src={assetSrc(pagePrev)} alt="" />
          </button>
          <button type="button" className="page-btn active">
            1
          </button>
          <button type="button" className="page-btn disabled" aria-label="Next page">
            <img src={assetSrc(pageNext)} alt="" />
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
