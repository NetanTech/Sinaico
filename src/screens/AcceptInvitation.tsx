"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import eyeClose from "../assets/eye-close.svg";
import eyeOpen from "../assets/eye-open.svg";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { AuthDisclaimer, AuthLayout } from "../layouts/AuthLayout";
import { acceptInvitation, getInvitation } from "../lib/api/auth";
import { ApiError } from "../lib/api/client";
import { useAuth } from "../lib/auth/AuthProvider";

export function AcceptInvitation() {
  const router = useRouter();
  const params = useSearchParams();
  const inviteToken = params.get("token") || "";
  const { applySession } = useAuth();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!inviteToken) {
        setError("This invitation link is missing or invalid.");
        setLoading(false);
        return;
      }
      try {
        const invite = await getInvitation(inviteToken);
        if (cancelled) return;
        setName(invite.name);
        setEmail(invite.email);
        setRole(invite.role);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "This invitation could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [inviteToken]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!inviteToken) return;
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await acceptInvitation(inviteToken, password);
      applySession(result.token, result.user);
      router.push("/overview");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That did not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout width={420}>
      <form className="auth-stack" onSubmit={onSubmit}>
        <div className="auth-heading">
          <h1>Complete your Sinai account</h1>
          <p>Create your password to access the system</p>
        </div>

        <div className="auth-fields">
          <TextField
            label="Full name"
            labelTone="disabled"
            value={loading ? "Loading…" : name}
            disabledLook
            readOnly
          />
          <TextField
            label="Work email"
            labelTone="disabled"
            value={loading ? "Loading…" : email}
            disabledLook
            readOnly
          />
          <TextField
            label="Role"
            labelTone="disabled"
            value={loading ? "Loading…" : role}
            disabledLook
            readOnly
          />
          <TextField
            label="Create your password"
            labelTone="muted"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            trailing={
              <button
                type="button"
                className="field-icon-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                <img src={assetSrc(showPassword ? eyeOpen : eyeClose)} alt="" />
              </button>
            }
          />
        </div>

        {error ? <p className="auth-error">{error}</p> : null}

        <Button type="submit" block disabled={busy || loading || !name}>
          {busy ? "Saving…" : "Complete account"}
        </Button>
        <AuthDisclaimer />
      </form>
    </AuthLayout>
  );
}
