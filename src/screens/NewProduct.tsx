"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import generate from "../assets/generate.svg";
import selectChevron from "../assets/select-chevron.svg";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { Toggle } from "../components/Toggle";
import { ApiError } from "../lib/api/client";
import { createProduct, fetchSettings, suggestSku } from "../lib/api/data";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./Dashboard.css";
import "./Inventory.css";

const PRODUCT_TYPES = ["Bought-in", "Manufactured", "Raw / packaging"] as const;

type Option = { id: string; name: string; abbreviation?: string };

export function NewProduct() {
  const router = useRouter();
  const { token, ready } = useAuth();
  const [name, setName] = useState("");
  const [variant, setVariant] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [productType, setProductType] = useState<(typeof PRODUCT_TYPES)[number]>("Bought-in");
  const [minStock, setMinStock] = useState("25");
  const [trackBatches, setTrackBatches] = useState(true);
  const [categories, setCategories] = useState<Option[]>([]);
  const [units, setUnits] = useState<Option[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [skuBusy, setSkuBusy] = useState(false);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    (async () => {
      try {
        const settings = await fetchSettings();
        if (cancelled) return;
        const cats = ((settings.categories as Array<Record<string, unknown>>) || [])
          .filter((row) => row.active !== false)
          .map((row) => ({ id: String(row.id), name: String(row.name) }));
        const unitRows = ((settings.units as Array<Record<string, unknown>>) || [])
          .filter((row) => row.active !== false)
          .map((row) => ({
            id: String(row.id),
            name: String(row.name),
            abbreviation: String(row.abbreviation || ""),
          }));
        setCategories(cats);
        setUnits(unitRows);
        if (unitRows[0]) setUnitId(unitRows[0].id);
        if (settings.defaultMinStock != null) setMinStock(String(settings.defaultMinStock));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Could not load categories and units.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const created = await createProduct({
        name: name.trim(),
        variant: variant.trim(),
        sku: sku.trim(),
        categoryId,
        unitId,
        productType,
        minStock: Number(minStock),
        batchTracking: trackBatches,
      });
      router.push(`/inventory/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the product.");
    } finally {
      setBusy(false);
    }
  }

  async function onGenerateSku() {
    if (!categoryId) {
      setError("Choose a category before generating a SKU.");
      return;
    }
    setError("");
    setSkuBusy(true);
    try {
      const result = await suggestSku(categoryId);
      setSku(result.sku);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not generate a SKU.");
    } finally {
      setSkuBusy(false);
    }
  }

  const selectedUnit = units.find((item) => item.id === unitId);

  return (
    <AppLayout
      breadcrumb={
        <>
          <Link href="/inventory">Inventory</Link>
          <span>/</span>
          <strong>New product</strong>
        </>
      }
    >
      <div className="form-page-title">
        <h1>New product</h1>
        <p>Fields marked optional can be left empty. Everything else is required.</p>
      </div>

      {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}

      <form className="product-form" onSubmit={onSubmit}>
        <section className="form-section first">
          <div className="form-section-copy">
            <h2>Identity</h2>
            <p>How staff find this product in search and on labels.</p>
          </div>
          <div className="form-fields">
            <TextField
              label="Product name"
              placeholder="e.g. Vitamin C Brightening Serum"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <label className="field">
              <div className="field-label-row">
                <span className="field-label">Size or variant</span>
                <span className="field-optional">Optional</span>
              </div>
              <div className="field-control">
                <input
                  placeholder="e.g. 30 ml"
                  value={variant}
                  onChange={(e) => setVariant(e.target.value)}
                />
              </div>
              <span className="field-help tight">For example 30 ml, 250 g or Small.</span>
            </label>
            <div className="sku-field">
              <div className="field-label-row">
                <span className="field-label">SKU</span>
              </div>
              <div className="sku-row">
                <div className="field-control">
                  <input
                    placeholder="e.g. SC-SER-0025"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    required
                  />
                </div>
                <button type="button" className="sku-generate" onClick={onGenerateSku} disabled={skuBusy}>
                  <img src={assetSrc(generate)} alt="" width={16} height={16} />
                  {skuBusy ? "…" : "Generate"}
                </button>
              </div>
              <span className="field-help tight sku-help">
                Must be unique. Generated SKUs follow PREFIX-CATEGORY-NUMBER.
              </span>
            </div>
          </div>
        </section>

        <section className="form-section">
          <div className="form-section-copy">
            <h2>Classification</h2>
            <p>Categories and units are managed by an Administrator in Settings.</p>
          </div>
          <div className="form-fields">
            <div className="form-row-2">
              <label className="field">
                <span className="field-label">Category</span>
                <div className="field-control select-wrap">
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                  >
                    <option value="">Choose a category</option>
                    {categories.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <img className="select-chevron" src={assetSrc(selectChevron)} alt="" />
                </div>
              </label>
              <label className="field">
                <span className="field-label">Unit of measurement</span>
                <div className="field-control select-wrap">
                  <select value={unitId} onChange={(e) => setUnitId(e.target.value)} required>
                    {units.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.abbreviation ? ` (${item.abbreviation})` : ""}
                      </option>
                    ))}
                  </select>
                  <img className="select-chevron" src={assetSrc(selectChevron)} alt="" />
                </div>
              </label>
            </div>
            <label className="field">
              <span className="field-label">Product type</span>
              <div className="field-control select-wrap">
                <select
                  value={productType}
                  onChange={(e) => setProductType(e.target.value as (typeof PRODUCT_TYPES)[number])}
                  required
                >
                  {PRODUCT_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <img className="select-chevron" src={assetSrc(selectChevron)} alt="" />
              </div>
            </label>
          </div>
        </section>

        <section className="form-section last">
          <div className="form-section-copy">
            <h2>Stock rules</h2>
            <p>When to warn, and whether stock is tracked by batch and expiry.</p>
          </div>
          <div className="form-fields">
            <label className="field field-half">
              <span className="field-label">Minimum stock level</span>
              <div className="field-control">
                <input
                  type="number"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  min={0}
                />
                <span className="field-suffix">{selectedUnit?.abbreviation || "pcs"}</span>
              </div>
              <span className="field-help">
                A low-stock alert is raised at or below this level.
              </span>
            </label>
            <div className="batch-card">
              <div>
                <h3>Track batches and expiry</h3>
                <p>
                  Each stock movement names a batch with a lot number and expiry date. Turn off for
                  items with no lot numbers, such as boxes or containers.
                </p>
              </div>
              <Toggle
                checked={trackBatches}
                onChange={setTrackBatches}
                ariaLabel="Track batches and expiry"
              />
            </div>
          </div>
        </section>

        <div className="form-footer">
          <Button type="button" variant="secondary" onClick={() => router.push("/inventory")}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create product"}
          </Button>
        </div>
      </form>
    </AppLayout>
  );
}
