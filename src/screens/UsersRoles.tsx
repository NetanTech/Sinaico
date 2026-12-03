"use client";

import { assetSrc, type AssetSource } from "../lib/asset";
import { useCallback, useEffect, useMemo, useState } from "react";
import userAdd from "../assets/user-add.svg";
import search from "../assets/search.svg";
import moreHorizontal from "../assets/more-horizontal.svg";
import userSquare from "../assets/user-square.svg";
import keySquare from "../assets/key-square.svg";
import userMinus from "../assets/user-minus.svg";
import permYes from "../assets/perm-yes.svg";
import permNo from "../assets/perm-no.svg";
import permView from "../assets/perm-view-only.svg";
import modalClose from "../assets/modal-close.svg";
import radioDot from "../assets/radio-dot.svg";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import {
  permissionMatrix,
  roleCards,
  roleOptions,
  userStatusFilters,
  type Permission,
  type RoleName,
  type UserRow,
} from "../data/mockData";
import { ApiError } from "../lib/api/client";
import {
  fetchUsers,
  forgotPasswordForUser,
  inviteUser,
  patchUser,
} from "../lib/api/data";
import { useAuth } from "../lib/auth/AuthProvider";
import { AppLayout } from "../layouts/AppLayout";
import "./UsersRoles.css";

type Tab = "users" | "roles";
type Filter = (typeof userStatusFilters)[number];
type AvatarTone = "amber" | "green" | "blue" | "grey";

const permIcon: Record<Permission, AssetSource> = {
  yes: permYes,
  no: permNo,
  view: permView,
};

const permLabel: Record<Permission, string> = {
  yes: "Yes",
  no: "No",
  view: "View only",
};

const tones: AvatarTone[] = ["amber", "green", "blue", "grey"];

function toneFor(id: string): AvatarTone {
  let hash = 0;
  for (const ch of id) hash = (hash + ch.charCodeAt(0)) % tones.length;
  return tones[hash];
}

function statusClass(status: UserRow["status"]) {
  return status.toLowerCase();
}

function statusLabel(status: UserRow["status"]) {
  return status === "Invited" ? "Invite sent" : status;
}

function formatLastActive(value: string | null) {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function mapUser(row: Record<string, unknown>, meId?: string): UserRow {
  return {
    id: String(row.id),
    name: String(row.name || ""),
    email: String(row.email || ""),
    role: row.role as RoleName,
    status: row.status as UserRow["status"],
    initials: String(row.initials || "?"),
    tone: toneFor(String(row.id)),
    lastActive: formatLastActive((row.lastActive as string | null) || null),
    isYou: meId != null && String(row.id) === meId,
  };
}

function InviteDialog({
  onClose,
  onInvited,
}: {
  onClose: () => void;
  onInvited: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<RoleName>("Inventory Staff");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function send() {
    setError("");
    setBusy(true);
    try {
      await inviteUser({ name: name.trim(), email: email.trim(), role });
      onInvited();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the invitation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ur-overlay">
      <div className="ur-overlay-scrim" onClick={onClose} />
      <div className="ur-dialog" role="dialog" aria-modal="true" aria-labelledby="invite-title">
        <div className="ur-dialog-head">
          <div className="ur-dialog-copy">
            <h2 id="invite-title">Invite user</h2>
            <p>They&apos;ll get an email to set a password. Access starts with the role you choose.</p>
          </div>
          <button type="button" className="ur-dialog-close" aria-label="Close" onClick={onClose}>
            <img src={assetSrc(modalClose)} alt="" />
          </button>
        </div>

        <div className="ur-dialog-body">
          <div className="ur-field-row">
            <TextField
              label="Full name"
              placeholder="e.g. Ngozi Obi"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              label="Work email"
              type="email"
              placeholder="name@sinaicollaterals.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="ur-role-label">Role</div>
          <div className="ur-role-radios" role="radiogroup" aria-label="Role">
            {roleOptions.map((option) => {
              const selected = role === option.name;
              return (
                <label key={option.name} className={`ur-radio${selected ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="invite-role"
                    value={option.name}
                    checked={selected}
                    onChange={() => setRole(option.name)}
                  />
                  <span className="ur-radio-mark">{selected ? <img src={assetSrc(radioDot)} alt="" /> : null}</span>
                  <span className="ur-radio-copy">
                    <span className="ur-radio-title">{option.name}</span>
                    <span className="ur-radio-desc">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}
        </div>

        <div className="ur-dialog-foot">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={send} disabled={busy || !name.trim() || !email.trim()}>
            {busy ? "Sending…" : "Send invitation"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ChangeRoleDialog({
  user,
  onClose,
  onSaved,
}: {
  user: UserRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [role, setRole] = useState<RoleName>(user.role);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await patchUser(user.id, { role });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not change the role.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ur-overlay">
      <div className="ur-overlay-scrim" onClick={onClose} />
      <div className="ur-dialog" role="dialog" aria-modal="true">
        <div className="ur-dialog-head">
          <div className="ur-dialog-copy">
            <h2>Change role</h2>
            <p>{user.name}</p>
          </div>
          <button type="button" className="ur-dialog-close" aria-label="Close" onClick={onClose}>
            <img src={assetSrc(modalClose)} alt="" />
          </button>
        </div>
        <div className="ur-dialog-body">
          <div className="ur-role-radios" role="radiogroup">
            {roleOptions.map((option) => {
              const selected = role === option.name;
              return (
                <label key={option.name} className={`ur-radio${selected ? " selected" : ""}`}>
                  <input
                    type="radio"
                    name="change-role"
                    checked={selected}
                    onChange={() => setRole(option.name)}
                  />
                  <span className="ur-radio-mark">{selected ? <img src={assetSrc(radioDot)} alt="" /> : null}</span>
                  <span className="ur-radio-copy">
                    <span className="ur-radio-title">{option.name}</span>
                    <span className="ur-radio-desc">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}
        </div>
        <div className="ur-dialog-foot">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save role"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function UsersTab({
  users,
  onReload,
  message,
  setMessage,
}: {
  users: UserRow[];
  onReload: () => void;
  message: string;
  setMessage: (value: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [roleUser, setRoleUser] = useState<UserRow | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuId]);

  const counts = useMemo(
    () => ({
      All: users.length,
      Active: users.filter((u) => u.status === "Active").length,
      Invited: users.filter((u) => u.status === "Invited").length,
      Deactivated: users.filter((u) => u.status === "Deactivated").length,
    }),
    [users],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (filter !== "All" && user.status !== filter) return false;
      if (!q) return true;
      return `${user.name} ${user.email}`.toLowerCase().includes(q);
    });
  }, [filter, query, users]);

  async function sendReset(user: UserRow) {
    setMenuId(null);
    try {
      await forgotPasswordForUser(user.email);
      setMessage(`Password reset email sent to ${user.email}.`);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send the reset email.");
    }
  }

  async function deactivate(user: UserRow) {
    setMenuId(null);
    try {
      await patchUser(user.id, { status: "deactivated" });
      setMessage(`${user.name} was deactivated.`);
      onReload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not deactivate that account.");
    }
  }

  async function reactivate(user: UserRow) {
    setMenuId(null);
    try {
      await patchUser(user.id, { status: "active" });
      setMessage(`${user.name} was reactivated.`);
      onReload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reactivate that account.");
    }
  }

  return (
    <>
      <div className="ur-controls">
        <label className="ur-search">
          <img src={assetSrc(search)} alt="" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email"
            aria-label="Search name or email"
          />
        </label>
        <div className="ur-pills">
          {userStatusFilters.map((item) => (
            <button
              key={item}
              type="button"
              className={`ur-pill${filter === item ? " active" : ""}`}
              onClick={() => setFilter(item)}
            >
              {item}{" "}
              <span className="count">{counts[item]}</span>
            </button>
          ))}
        </div>
      </div>

      {message ? <p className="subtitle">{message}</p> : null}
      {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}

      <div className="ur-card">
        <div className="ur-card-inner has-menu">
          <table className="ur-table">
            <colgroup>
              <col style={{ width: "37.5%" }} />
              <col style={{ width: "23.9%" }} />
              <col style={{ width: "15.1%" }} />
              <col style={{ width: "19%" }} />
              <col style={{ width: "48px" }} />
            </colgroup>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last active</th>
                <th className="actions" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((user) => {
                const dimmed = user.status === "Deactivated";
                return (
                  <tr key={user.id}>
                    <td>
                      <div className="ur-user">
                        <div className={`ur-avatar tone-${user.tone}${dimmed ? " dimmed" : ""}`}>
                          {user.initials}
                        </div>
                        <div className="ur-user-meta">
                          <div className={`ur-user-name${dimmed ? " dimmed" : ""}`}>
                            {user.name}
                            {user.isYou ? <span className="ur-you">You</span> : null}
                          </div>
                          <div className="ur-user-email">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="ur-role-chip">{user.role}</span>
                    </td>
                    <td>
                      <span className={`ur-status ${statusClass(user.status)}`}>
                        <span className="dot" />
                        {statusLabel(user.status)}
                      </span>
                    </td>
                    <td>
                      <span className="ur-last-active">{user.lastActive}</span>
                    </td>
                    <td className="actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="ur-row-btn"
                        aria-label={`Actions for ${user.name}`}
                        aria-haspopup="menu"
                        aria-expanded={menuId === user.id}
                        onClick={() => setMenuId((id) => (id === user.id ? null : user.id))}
                      >
                        <img src={assetSrc(moreHorizontal)} alt="" />
                      </button>
                      {menuId === user.id ? (
                        <div className="ur-menu" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            className="ur-menu-item"
                            onClick={() => {
                              setMenuId(null);
                              setRoleUser(user);
                            }}
                          >
                            <img src={assetSrc(userSquare)} alt="" />
                            Change role
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="ur-menu-item"
                            onClick={() => sendReset(user)}
                          >
                            <img src={assetSrc(keySquare)} alt="" />
                            Send password reset
                          </button>
                          <div className="ur-menu-divider" />
                          {user.status === "Deactivated" ? (
                            <button
                              type="button"
                              role="menuitem"
                              className="ur-menu-item"
                              onClick={() => reactivate(user)}
                            >
                              <img src={assetSrc(userAdd)} alt="" />
                              Reactivate account
                            </button>
                          ) : (
                            <button
                              type="button"
                              role="menuitem"
                              className="ur-menu-item danger"
                              onClick={() => deactivate(user)}
                            >
                              <img src={assetSrc(userMinus)} alt="" />
                              Deactivate account
                            </button>
                          )}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {roleUser ? (
        <ChangeRoleDialog user={roleUser} onClose={() => setRoleUser(null)} onSaved={onReload} />
      ) : null}
    </>
  );
}

function RolesTab({ users }: { users: UserRow[] }) {
  const cards = roleCards.map((role) => ({
    ...role,
    members: users
      .filter((user) => user.role === role.name && user.status !== "Deactivated")
      .map((user) => ({ initials: user.initials, tone: user.tone })),
  }));

  return (
    <div className="ur-card is-matrix">
      <div className="ur-roles-grid">
        {cards.map((role) => (
          <div key={role.name} className="ur-role-card">
            <div className="ur-role-card-top">
              <span className="ur-role-chip">{role.name}</span>
              <span className="ur-role-count">
                {role.members.length} {role.members.length === 1 ? "user" : "users"}
              </span>
            </div>
            <p className="ur-role-desc">{role.description}</p>
            <div className="ur-role-avatars">
              {role.members.map((member) => (
                <div key={`${role.name}-${member.initials}`} className={`ur-avatar tone-${member.tone}`}>
                  {member.initials}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="ur-card is-matrix">
        <div className="ur-card-inner ur-matrix-scroll">
          <table className="ur-table matrix">
            <colgroup>
              <col style={{ width: "31.7%" }} />
              <col style={{ width: "15.2%" }} />
              <col style={{ width: "19.8%" }} />
              <col style={{ width: "16.2%" }} />
              <col style={{ width: "16.9%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Action</th>
                {roleCards.map((role) => (
                  <th key={role.name}>{role.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissionMatrix.map((row) => (
                <tr key={row.action}>
                  <td>
                    <span className="ur-action">{row.action}</span>
                  </td>
                  {row.access.map((value, index) => (
                    <td key={roleCards[index].name}>
                      <span className={`ur-perm ${value}`}>
                        <img src={assetSrc(permIcon[value])} alt="" />
                        {permLabel[value]}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function UsersRoles() {
  const { user, token, ready } = useAuth();
  const [tab, setTab] = useState<Tab>("users");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const rows = await fetchUsers();
      setUsers(rows.map((row) => mapUser(row, user?.id)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load users.");
    }
  }, [user?.id]);

  useEffect(() => {
    if (!ready || !token) return;
    load();
  }, [ready, token, load]);

  return (
    <AppLayout breadcrumb={<strong>Users &amp; roles</strong>}>
      <div className="ur-header">
        <div>
          <h1>Users &amp; roles</h1>
          <p className="subtitle">Invite staff, assign roles and control who can sign in</p>
        </div>
        <Button
          className="ur-invite-btn"
          icon={<img src={assetSrc(userAdd)} alt="" />}
          onClick={() => setInviteOpen(true)}
        >
          Invite user
        </Button>
      </div>

      {error ? <p className="auth-error" style={{ textAlign: "left" }}>{error}</p> : null}

      <div className="ur-tabs-wrap">
        <div className="ur-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "users"}
            className={`ur-tab${tab === "users" ? " active" : ""}`}
            onClick={() => setTab("users")}
          >
            Users
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "roles"}
            className={`ur-tab${tab === "roles" ? " active" : ""}`}
            onClick={() => setTab("roles")}
          >
            Roles &amp; permissions
          </button>
        </div>
      </div>

      {tab === "users" ? (
        <UsersTab users={users} onReload={load} message={message} setMessage={setMessage} />
      ) : (
        <RolesTab users={users} />
      )}

      {inviteOpen ? (
        <InviteDialog
          onClose={() => setInviteOpen(false)}
          onInvited={() => {
            setMessage("Invitation sent.");
            load();
          }}
        />
      ) : null}
    </AppLayout>
  );
}
