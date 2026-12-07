"use client";

import { assetSrc } from "../lib/asset";
import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import eyeClose from "../assets/eye-close.svg";
import eyeOpen from "../assets/eye-open.svg";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { AuthDisclaimer, AuthLayout } from "../layouts/AuthLayout";
import { useAuth } from "../lib/auth/AuthProvider";
import { ApiError } from "../lib/api/client";

export function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const timedOut = searchParams.get("reason") === "timeout";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace("/overview");
      // Keep busy true until the overview page replaces this screen.
      // Resetting it here flashes "Log in" before navigation finishes.
    } catch (err) {
      setBusy(false);
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reach the server. Check your connection and try again.",
      );
    }
  }

  return (
    <AuthLayout>
      <form className="auth-stack" onSubmit={onSubmit}>
        <div className="auth-heading">
          <h1>Welcome back</h1>
          <p>
            {timedOut
              ? "You were signed out after 30 minutes of inactivity. Sign in again to continue."
              : "Use your Sinai Collaterals work account."}
          </p>
        </div>

        <div className="auth-fields">
          <TextField
            label="Work email"
            type="email"
            placeholder="name@sinaicollaterals.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
          <div className="auth-password-field">
            <div className="field-label-row">
              <label htmlFor="login-password" className="field-label muted">
                Password
              </label>
              <Link href="/reset-password" className="field-link">
                Forgot password?
              </Link>
            </div>
            <TextField
              id="login-password"
              label=""
              className="auth-password-input"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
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
        </div>

        {error ? <p className="auth-error">{error}</p> : null}

        <Button type="submit" block disabled={busy}>
          {busy ? "Signing in…" : "Log in"}
        </Button>
        <AuthDisclaimer />
      </form>
    </AuthLayout>
  );
}
