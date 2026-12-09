"use client";

import { assetSrc, type AssetSource } from "../lib/asset";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "../components/Button";
import { AppLayout } from "../layouts/AppLayout";
import {
  alertRecipientTypes,
  alertRoleOptions,
  expiryWindowOptions,
  settingsTabs,
  type AlertRecipientType,
  type AlertTypeId,
  type SettingsListItem,
  type SettingsTabId,
} from "../data/mockData";
import { ApiError } from "../lib/api/client";
import {
  createCategory,
  createPartner,
  createUnit,
  fetchSettings,
  fetchUsers,
  patchCategory,
  patchPartner,
  patchSettings,
  patchUnit,
  putRecipients,
} from "../lib/api/data";
import { useAuth } from "../lib/auth/AuthProvider";
import chipCheck from "../assets/settings-chip-check.svg";
import chipPlus from "../assets/settings-chip-plus.svg";
import chipRemove from "../assets/settings-chip-remove.svg";
import iconExpired from "../assets/settings-icon-expired.svg";
import iconExpiring from "../assets/settings-icon-expiring.svg";
import iconLowStock from "../assets/settings-icon-low-stock.svg";
import iconNegative from "../assets/settings-icon-negative.svg";
import iconOutOfStock from "../assets/settings-icon-out-of-stock.svg";
import rowEdit from "../assets/settings-row-edit.svg";
import rowDelete from "../assets/settings-row-delete.svg";
import addPlus from "../assets/settings-add-plus.svg";
import "./Dashboard.css";
import "./Settings.css";

const alertIcons: Record<AlertTypeId, { src: AssetSource; tone: string }> = {
  "low-stock": { src: iconLowStock, tone: "low-stock" },
  "out-of-stock": { src: iconOutOfStock, tone: "out-of-stock" },
  "negative-balance": { src: iconNegative, tone: "negative" },
  "expiring-soon": { src: iconExpiring, tone: "expiring" },
  expired: { src: iconExpired, tone: "expired" },
};

const alertTypeToApi: Record<AlertTypeId, string> = {
  "low-stock": "Low stock",
  "out-of-stock": "Out of stock",
  "negative-balance": "Negative balance",
  "expiring-soon": "Expiring soon",
  expired: "Expired",
};

type PersonOption = { id: string; name: string; initials: string; tone: string };
type DraftPerson = { id: string; name: string; initials: string };
type DraftAlert = Omit<AlertRecipientType, "people"> & { people: DraftPerson[] };

function productLabel(count: number) {
  return count === 1 ? "1 product" : `${count} products`;
}

function SettingsRow({
  title,
  description,
  tightHeading = false,
  alignStart = false,
  bordered = true,
  children,
}: {
  title: string;
  description?: string;
  tightHeading?: boolean;
  alignStart?: boolean;
  bordered?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`settings-row${bordered ? " bordered" : ""}`}>
      <div className="settings-row-info">
        <h2 className={`settings-row-title${tightHeading ? " tight" : ""}`}>{title}</h2>
        {description ? <p className="settings-row-desc">{description}</p> : null}
      </div>
      <div className={`settings-row-control${alignStart ? " align-start" : ""}`}>{children}</div>
    </div>
  );
}

function StockExpiryPanel({
  loaded,
  onSaved,
}: {
  loaded: Record<string, unknown> | null;
  onSaved: () => void;
}) {
  const [minimumStock, setMinimumStock] = useState("50");
  const [expiryWindow, setExpiryWindow] = useState("60");
  const [customDays, setCustomDays] = useState("");
  const [excludeExpired, setExcludeExpired] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loaded) return;
    setMinimumStock(String(loaded.defaultMinStock ?? 50));
    const days = Number(loaded.expiryWindowDays ?? 60);
    if ([30, 60, 90].includes(days)) {
      setExpiryWindow(String(days));
      setCustomDays("");
    } else {
      setExpiryWindow("custom");
      setCustomDays(String(days));
    }
    setExcludeExpired(Boolean(loaded.excludeExpiredFromAvailable));
  }, [loaded]);

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await patchSettings(patch);
      setMessage("Saved.");
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="settings-body">
      {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}
      {message ? <p className="subtitle">{message}</p> : null}
      <SettingsRow
        title="Default minimum stock level"
        description="Pre-filled when a new product is created. Each product can have its own level."
        tightHeading
      >
        <div className="settings-min-stock">
          <input
            className="settings-input"
            type="text"
            inputMode="numeric"
            value={minimumStock}
            onChange={(event) => setMinimumStock(event.target.value)}
            aria-label="Default minimum stock level"
          />
          <button
            type="button"
            className="settings-btn settings-btn-tall"
            disabled={busy}
            onClick={() => save({ defaultMinStock: Number(minimumStock) })}
          >
            Save
          </button>
        </div>
      </SettingsRow>

      <SettingsRow
        title="Expiry alert window"
        description="How far ahead a batch is flagged as expiring soon and raises an alert."
        tightHeading
      >
        <div className="settings-window-options" role="radiogroup" aria-label="Expiry alert window">
          {expiryWindowOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={expiryWindow === option.value}
              className={`settings-window-card${expiryWindow === option.value ? " selected" : ""}`}
              onClick={() => setExpiryWindow(option.value)}
            >
              <span className="settings-window-value">{option.label}</span>
              <span className="settings-window-unit">{option.unit}</span>
            </button>
          ))}
        </div>
        {expiryWindow === "custom" ? (
          <div className="settings-min-stock" style={{ marginTop: 12 }}>
            <input
              className="settings-input"
              type="text"
              inputMode="numeric"
              value={customDays}
              onChange={(e) => setCustomDays(e.target.value)}
              aria-label="Custom expiry window days"
              placeholder="Days"
            />
          </div>
        ) : null}
        <div className="settings-window-actions">
          <button
            type="button"
            className="settings-btn"
            disabled={busy}
            onClick={() =>
              save({
                expiryWindowDays: Number(expiryWindow === "custom" ? customDays : expiryWindow),
              })
            }
          >
            Save window
          </button>
          <span className="settings-window-note">Changing it re-checks every batch straight away.</span>
        </div>
      </SettingsRow>

      <SettingsRow
        title="Expired stock"
        description="Whether stock in expired batches counts as available."
        alignStart
        bordered={false}
      >
        <div className="settings-toggle-card">
          <div className="settings-toggle-text">
            <p className="settings-toggle-title">Exclude expired batches from available stock</p>
            <p className="settings-toggle-desc">
              Expired stock is still shown separately on each product and on the overview.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={excludeExpired}
            aria-label="Exclude expired batches from available stock"
            className={`settings-toggle${excludeExpired ? " on" : ""}`}
            disabled={busy}
            onClick={() => {
              const next = !excludeExpired;
              setExcludeExpired(next);
              save({ excludeExpiredFromAvailable: next });
            }}
          >
            <span className="settings-toggle-knob" />
          </button>
        </div>
      </SettingsRow>
    </div>
  );
}

function RoleChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`settings-chip${selected ? " selected" : ""}`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {selected ? <img src={assetSrc(chipCheck)} alt="" /> : null}
      <span>{label}</span>
    </button>
  );
}

function PersonPicker({
  open,
  people,
  selectedIds,
  onSelect,
  onClose,
}: {
  open: boolean;
  people: PersonOption[];
  selectedIds: string[];
  onSelect: (person: DraftPerson) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="settings-person-menu" ref={ref} role="listbox" aria-label="Add person">
      {people.map((person) => {
        const disabled = selectedIds.includes(person.id);
        return (
          <button
            key={person.id}
            type="button"
            role="option"
            aria-selected={disabled}
            disabled={disabled}
            className="settings-person-option"
            onClick={() => {
              onSelect({ id: person.id, name: person.name, initials: person.initials });
              onClose();
            }}
          >
            <span className={`settings-person-avatar tone-${person.tone}`}>{person.initials}</span>
            <span>{person.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function AlertTypeCard({
  alert,
  peopleOptions,
  onToggleRole,
  onRemovePerson,
  onAddPerson,
}: {
  alert: DraftAlert;
  peopleOptions: PersonOption[];
  onToggleRole: (role: string) => void;
  onRemovePerson: (id: string) => void;
  onAddPerson: (person: DraftPerson) => void;
}) {
  const icon = alertIcons[alert.id];
  const firstRow = alertRoleOptions.slice(0, 3);
  const secondRowRoles = alertRoleOptions.slice(3);
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="settings-alert-card">
      <div className="settings-alert-head">
        <span className={`settings-alert-icon ${icon.tone}`}>
          <img src={assetSrc(icon.src)} alt="" />
        </span>
        <div className="settings-alert-text">
          <p className="settings-alert-title">{alert.title}</p>
          <p className="settings-alert-desc">{alert.description}</p>
        </div>
      </div>
      <div className="settings-chips">
        <div className="settings-chip-row">
          {firstRow.map((role) => (
            <RoleChip
              key={role}
              label={role}
              selected={alert.roles.includes(role)}
              onClick={() => onToggleRole(role)}
            />
          ))}
        </div>
        <div className="settings-chip-row">
          {secondRowRoles.map((role) => (
            <RoleChip
              key={role}
              label={role}
              selected={alert.roles.includes(role)}
              onClick={() => onToggleRole(role)}
            />
          ))}
          {alert.people.map((person) => (
            <span key={person.id} className="settings-person-chip">
              <span className="settings-person-avatar tone-green">{person.initials}</span>
              <span className="settings-person-name">{person.name}</span>
              <button
                type="button"
                className="settings-person-remove"
                aria-label={`Remove ${person.name}`}
                onClick={() => onRemovePerson(person.id)}
              >
                <img src={assetSrc(chipRemove)} alt="" />
              </button>
            </span>
          ))}
          <div className="settings-person-wrap">
            <button
              type="button"
              className="settings-chip add-person"
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((value) => !value)}
            >
              <img src={assetSrc(chipPlus)} alt="" />
              <span>Person</span>
            </button>
            <PersonPicker
              open={pickerOpen}
              people={peopleOptions}
              selectedIds={alert.people.map((person) => person.id)}
              onSelect={(person) => onAddPerson({ id: person.id, name: person.name, initials: person.initials })}
              onClose={() => setPickerOpen(false)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function recipientsFromApi(
  rows: Array<Record<string, unknown>>,
  peopleById: Map<string, PersonOption>,
): DraftAlert[] {
  return alertRecipientTypes.map((base) => {
    const apiType = alertTypeToApi[base.id];
    const matches = rows.filter((row) => row.alertType === apiType);
    const roles = matches.map((row) => row.role).filter((role): role is string => Boolean(role));
    const people = matches
      .map((row) => {
        const id = row.userId ? String(row.userId) : "";
        if (!id) return null;
        const known = peopleById.get(id);
        const name = known?.name || String(row.userName || "User");
        const initials =
          known?.initials ||
          name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() || "")
            .join("");
        return { id, name, initials } as DraftPerson;
      })
      .filter((person): person is DraftPerson => Boolean(person));
    return { ...base, roles: [...new Set(roles)], people };
  });
}

function AlertRecipientsPanel({
  loaded,
  onSaved,
}: {
  loaded: Record<string, unknown> | null;
  onSaved: () => void;
}) {
  const [peopleOptions, setPeopleOptions] = useState<PersonOption[]>([]);
  const [saved, setSaved] = useState<DraftAlert[]>(
    alertRecipientTypes.map((item) => ({ ...item, people: [] as DraftPerson[] })),
  );
  const [draft, setDraft] = useState<DraftAlert[]>(saved);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const users = await fetchUsers();
        if (cancelled) return;
        const tones = ["amber", "green", "blue", "grey"];
        setPeopleOptions(
          users
            .filter((user) => String(user.status) !== "Deactivated")
            .map((user, index) => ({
              id: String(user.id),
              name: String(user.name || ""),
              initials: String(user.initials || "?"),
              tone: tones[index % tones.length],
            })),
        );
      } catch {
        /* keep empty picker */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const peopleById = new Map(peopleOptions.map((person) => [person.id, person]));
    const next = recipientsFromApi(
      ((loaded.recipients as Array<Record<string, unknown>>) || []),
      peopleById,
    );
    setSaved(next);
    setDraft(next);
  }, [loaded, peopleOptions]);

  const update = (id: AlertTypeId, change: (alert: (typeof draft)[number]) => (typeof draft)[number]) =>
    setDraft((current) => current.map((alert) => (alert.id === id ? change(alert) : alert)));

  async function save() {
    setBusy(true);
    setError("");
    try {
      const recipients: Array<{ alertType: string; role?: string; userId?: string }> = [];
      for (const alert of draft) {
        const alertType = alertTypeToApi[alert.id];
        for (const role of alert.roles) recipients.push({ alertType, role });
        for (const person of alert.people) recipients.push({ alertType, userId: person.id });
      }
      await putRecipients(recipients);
      setSaved(draft);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save recipients.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="settings-body">
      {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}
      <div className="settings-row settings-row-alerts">
        <div className="settings-row-info">
          <h2 className="settings-row-title">Who sees each alert</h2>
          <p className="settings-row-desc">
            Alerts appear in the app for the roles and people chosen here. Everyone can still open the
            Alerts list.
          </p>
        </div>
        <div className="settings-row-control align-start">
          <div className="settings-alert-list">
            {draft.map((alert) => (
              <AlertTypeCard
                key={alert.id}
                alert={alert}
                peopleOptions={peopleOptions}
                onToggleRole={(role) =>
                  update(alert.id, (current) => ({
                    ...current,
                    roles: current.roles.includes(role)
                      ? current.roles.filter((item) => item !== role)
                      : [...current.roles, role],
                  }))
                }
                onRemovePerson={(id) =>
                  update(alert.id, (current) => ({
                    ...current,
                    people: current.people.filter((person) => person.id !== id),
                  }))
                }
                onAddPerson={(person) =>
                  update(alert.id, (current) =>
                    current.people.some((item) => item.id === person.id)
                      ? current
                      : { ...current, people: [...current.people, person] },
                  )
                }
              />
            ))}
            <div className="settings-footer-actions">
              <div className="settings-footer-buttons">
                <Button variant="ghost" onClick={() => setDraft(saved)} disabled={busy}>
                  Discard
                </Button>
                <Button variant="primary" onClick={save} disabled={busy}>
                  {busy ? "Saving…" : "Save recipients"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ListEditorCard({
  items,
  mode,
  onReload,
}: {
  items: SettingsListItem[];
  mode: "categories" | "units" | "partners";
  onReload: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftAbbr, setDraftAbbr] = useState("");
  const [newName, setNewName] = useState("");
  const [newAbbr, setNewAbbr] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const startEdit = (item: SettingsListItem) => {
    setEditingId(item.id);
    setDraftName(item.name);
    setDraftAbbr(item.abbreviation ?? "");
  };

  const saveEdit = async () => {
    if (!editingId || !draftName.trim()) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "categories") {
        await patchCategory(editingId, { name: draftName.trim() });
      } else if (mode === "partners") {
        await patchPartner(editingId, { name: draftName.trim() });
      } else {
        await patchUnit(editingId, {
          name: draftName.trim(),
          abbreviation: draftAbbr.trim() || undefined,
        });
      }
      setEditingId(null);
      onReload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    if (mode !== "partners" && target.productCount > 0) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "categories") await patchCategory(id, { active: false });
      else if (mode === "partners") await patchPartner(id, { active: false });
      else await patchUnit(id, { active: false });
      onReload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove that item.");
    } finally {
      setBusy(false);
    }
  };

  const addItem = async () => {
    const name = newName.trim();
    if (!name) return;
    if (mode === "units" && !newAbbr.trim()) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "categories") await createCategory(name);
      else if (mode === "partners") await createPartner(name);
      else await createUnit({ name, abbreviation: newAbbr.trim() });
      setNewName("");
      setNewAbbr("");
      onReload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add that item.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="settings-list-card">
      {error ? <p className="auth-error" style={{ textAlign: "left", padding: "8px 12px 0" }}>{error}</p> : null}
      <div className="settings-list-body">
        {items.map((item) => {
          const isEditing = editingId === item.id;
          return (
            <div key={item.id} className="settings-list-row">
              {isEditing ? (
                <div className="settings-list-edit">
                  <input
                    className="settings-list-input"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    aria-label={`Rename ${item.name}`}
                  />
                  {mode === "units" ? (
                    <input
                      className="settings-list-input settings-list-input-abbr"
                      value={draftAbbr}
                      onChange={(event) => setDraftAbbr(event.target.value)}
                      aria-label={`Abbreviation for ${item.name}`}
                      placeholder="Abbr."
                    />
                  ) : null}
                  <button type="button" className="settings-list-save" onClick={saveEdit} disabled={busy}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="settings-list-cancel"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="settings-list-main">
                  <div className="settings-list-name">
                    <span className="settings-list-label">{item.name}</span>
                    {item.abbreviation ? (
                      <span className="settings-list-abbr">({item.abbreviation})</span>
                    ) : null}
                  </div>
                  {mode === "partners" ? null : (
                    <span className="settings-list-count">{productLabel(item.productCount)}</span>
                  )}
                  <div className="settings-list-actions">
                    <button
                      type="button"
                      className="settings-list-icon-btn"
                      aria-label={`Rename ${item.name}`}
                      onClick={() => startEdit(item)}
                    >
                      <img src={assetSrc(rowEdit)} alt="" />
                    </button>
                    <button
                      type="button"
                      className="settings-list-icon-btn"
                      aria-label={`Remove ${item.name}`}
                      disabled={(mode !== "partners" && item.productCount > 0) || busy}
                      onClick={() => removeItem(item.id)}
                    >
                      <img src={assetSrc(rowDelete)} alt="" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="settings-list-footer">
        {mode === "units" ? (
          <div className="settings-list-add-stack">
            <input
              className="settings-list-input"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="New unit, e.g. Tubes"
              aria-label="New unit name"
            />
            <input
              className="settings-list-input"
              value={newAbbr}
              onChange={(event) => setNewAbbr(event.target.value)}
              placeholder="Abbr."
              aria-label="New unit abbreviation"
            />
            <button type="button" className="settings-btn settings-list-add-btn" onClick={addItem} disabled={busy}>
              <img src={assetSrc(addPlus)} alt="" />
              Add
            </button>
          </div>
        ) : (
          <div className="settings-list-add-row">
            <input
              className="settings-list-input grow"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder={
                mode === "partners"
                  ? "New supplier & stores, e.g. Pmc manufacturing"
                  : "New category, e.g. Hair care"
              }
              aria-label={mode === "partners" ? "New supplier or store name" : "New category name"}
            />
            <button type="button" className="settings-btn settings-list-add-btn" onClick={addItem} disabled={busy}>
              <img src={assetSrc(addPlus)} alt="" />
              Add
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoriesPanel({
  items,
  onReload,
}: {
  items: SettingsListItem[];
  onReload: () => void;
}) {
  return (
    <div className="settings-body">
      <SettingsRow
        title="Product categories"
        description="Used to group and filter products. A category in use can be renamed but not removed."
        bordered={false}
      >
        <ListEditorCard items={items} mode="categories" onReload={onReload} />
      </SettingsRow>
    </div>
  );
}

function UnitsPanel({
  items,
  onReload,
}: {
  items: SettingsListItem[];
  onReload: () => void;
}) {
  return (
    <div className="settings-body">
      <SettingsRow
        title="Units of measurement"
        description="Every product records its quantity in one unit. A unit in use can be renamed but not removed."
        bordered={false}
      >
        <ListEditorCard items={items} mode="units" onReload={onReload} />
      </SettingsRow>
    </div>
  );
}

function PartnersPanel({
  items,
  onReload,
}: {
  items: SettingsListItem[];
  onReload: () => void;
}) {
  return (
    <div className="settings-body">
      <SettingsRow
        title="Suppliers & stores"
        description="Track suppliers and stores who stock or products are gotten from or sent to."
        bordered={false}
      >
        <ListEditorCard items={items} mode="partners" onReload={onReload} />
      </SettingsRow>
    </div>
  );
}

export function Settings() {
  const router = useRouter();
  const params = useSearchParams();
  const { token, ready } = useAuth();
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  const activeTab = useMemo<SettingsTabId>(() => {
    const tab = params.get("tab");
    if (settingsTabs.some((item) => item.id === tab)) return tab as SettingsTabId;
    return "stock-expiry";
  }, [params]);

  const load = useCallback(async () => {
    setError("");
    try {
      setSettings(await fetchSettings());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load settings.");
    }
  }, []);

  useEffect(() => {
    if (!ready || !token) return;
    load();
  }, [ready, token, load]);

  const selectTab = (tab: SettingsTabId) => {
    if (tab === "stock-expiry") router.replace("/settings");
    else router.replace(`/settings?tab=${tab}`);
  };

  const categories: SettingsListItem[] = ((settings?.categories as Array<Record<string, unknown>>) || [])
    .filter((row) => row.active !== false)
    .map((row) => ({
      id: String(row.id),
      name: String(row.name),
      productCount: Number(row.productCount || 0),
    }));

  const units: SettingsListItem[] = ((settings?.units as Array<Record<string, unknown>>) || [])
    .filter((row) => row.active !== false)
    .map((row) => ({
      id: String(row.id),
      name: String(row.name),
      abbreviation: String(row.abbreviation || ""),
      productCount: Number(row.productCount || 0),
    }));

  const partners: SettingsListItem[] = ((settings?.partners as Array<Record<string, unknown>>) || [])
    .filter((row) => row.active !== false)
    .map((row) => ({
      id: String(row.id),
      name: String(row.name),
      productCount: Number(row.productCount || 0),
    }));

  return (
    <AppLayout breadcrumb={<strong>Settings</strong>} contentClassName="settings-content">
      <div className="settings-frame">
        <div className="page-header settings-page-header">
          <div>
            <h1>Settings</h1>
            <p className="subtitle">
              System configuration for every user. Changes are recorded in the change log.
            </p>
          </div>
        </div>

        {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}

        <div className="settings-tabs" role="tablist" aria-label="Settings sections">
          {settingsTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`settings-tab${activeTab === tab.id ? " active" : ""}`}
              onClick={() => selectTab(tab.id)}
            >
              {tab.label}
              {activeTab === tab.id ? <span className="settings-tab-underline" /> : null}
            </button>
          ))}
        </div>

        {activeTab === "stock-expiry" ? <StockExpiryPanel loaded={settings} onSaved={load} /> : null}
        {activeTab === "alert-recipients" ? (
          <AlertRecipientsPanel loaded={settings} onSaved={load} />
        ) : null}
        {activeTab === "categories" ? <CategoriesPanel items={categories} onReload={load} /> : null}
        {activeTab === "units" ? <UnitsPanel items={units} onReload={load} /> : null}
        {activeTab === "partners" ? <PartnersPanel items={partners} onReload={load} /> : null}
      </div>
    </AppLayout>
  );
}
