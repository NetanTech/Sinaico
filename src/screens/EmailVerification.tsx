"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "../components/Button";
import { AuthDisclaimer, AuthLayout } from "../layouts/AuthLayout";
import { forgotPassword, verifyResetOtp } from "../lib/api/auth";
import { ApiError } from "../lib/api/client";
import { setResetToken } from "../lib/auth/session";

export function EmailVerification() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [seconds, setSeconds] = useState(59);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!email) router.replace("/reset-password");
  }, [email, router]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);

  function updateDigit(index: number, value: string) {
    const char = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = char;
    setDigits(next);
    if (char && index < 5) refs.current[index + 1]?.focus();
  }

  function onKeyDown(index: number, key: string) {
    if (key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await verifyResetOtp(email, code);
      setResetToken(result.resetToken);
      router.push("/new-password");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That code did not work.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!email || seconds > 0) return;
    setError("");
    setBusy(true);
    try {
      await forgotPassword(email);
      setSeconds(59);
      setDigits(["", "", "", "", "", ""]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not resend the code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout width={468}>
      <form className="auth-stack" onSubmit={onSubmit}>
        <div className="auth-heading">
          <h1>Email verification</h1>
          <p>
            A verification code has been sent to {email}. Kindly input the code to reset
            your password.
          </p>
        </div>

        <div className="otp-row">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                refs.current[index] = el;
              }}
              className={`otp-cell${digit ? " active" : ""}`}
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => updateDigit(index, e.target.value)}
              onKeyDown={(e) => onKeyDown(index, e.key)}
              aria-label={`Digit ${index + 1}`}
            />
          ))}
        </div>

        {error ? <p className="auth-error">{error}</p> : null}

        <div className="auth-stack" style={{ gap: 10 }}>
          <Button type="submit" block disabled={busy}>
            {busy ? "Verifying…" : "Verify"}
          </Button>
          <div className="auth-resend">
            <span>Did not receive the otp?</span>
            <button type="button" disabled={seconds > 0 || busy} onClick={resend}>
              Resend
            </button>
            <span>{seconds > 0 ? `In ${seconds}s` : ""}</span>
          </div>
        </div>

        <AuthDisclaimer />
      </form>
    </AuthLayout>
  );
}
