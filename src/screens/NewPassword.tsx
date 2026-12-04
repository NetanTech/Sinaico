"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import eyeClose from "../assets/eye-close.svg";
import eyeOpen from "../assets/eye-open.svg";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { AuthDisclaimer, AuthLayout } from "../layouts/AuthLayout";
import { resetPassword } from "../lib/api/auth";
import { ApiError } from "../lib/api/client";
import { clearResetToken, getResetToken } from "../lib/auth/session";

function PasswordToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="field-icon-btn"
      aria-label={visible ? "Hide password" : "Show password"}
      onClick={onToggle}
    >
      <img src={assetSrc(visible ? eyeOpen : eyeClose)} alt="" />
    </button>
  );
}

export function NewPassword() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const resetToken = getResetToken();
    if (!resetToken) {
      router.replace("/reset-password");
      return;
    }
    setToken(resetToken);
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await resetPassword(token, password);
      clearResetToken();
      router.push("/success");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That did not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout width={440}>
      <form className="auth-stack" onSubmit={onSubmit}>
        <div className="auth-heading">
          <h1>New password</h1>
          <p>Kindly enter your new password</p>
        </div>

        <div className="auth-fields" style={{ width: "100%" }}>
          <TextField
            label="New password"
            labelTone="muted"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            trailing={
              <PasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />
            }
          />
          <TextField
            label="Confirm password"
            labelTone="muted"
            type={showConfirm ? "text" : "password"}
            placeholder="Re-enter your password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            required
            trailing={
              <PasswordToggle
                visible={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
              />
            }
          />
        </div>

        {error ? <p className="auth-error">{error}</p> : null}

        <Button type="submit" block disabled={busy || !token}>
          {busy ? "Saving…" : "Continue"}
        </Button>
        <AuthDisclaimer />
      </form>
    </AuthLayout>
  );
}
