"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { AuthDisclaimer, AuthLayout } from "../layouts/AuthLayout";
import { forgotPassword } from "../lib/api/auth";
import { ApiError } from "../lib/api/client";

export function ResetPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!address) {
      setError("Enter your work email.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await forgotPassword(address);
      router.push(`/email-verification?email=${encodeURIComponent(address)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That did not send. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <form className="auth-stack" onSubmit={onSubmit}>
        <div className="auth-heading">
          <h1>Reset password</h1>
          <p>Let us verify it is you. Kindly enter your email</p>
        </div>

        <div className="auth-fields">
          <TextField
            label="Work email"
            type="email"
            placeholder="name@sinaicollaterals.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        {error ? <p className="auth-error">{error}</p> : null}

        <Button type="submit" block disabled={busy}>
          {busy ? "Sending…" : "Continue"}
        </Button>
        <AuthDisclaimer />
      </form>
    </AuthLayout>
  );
}
