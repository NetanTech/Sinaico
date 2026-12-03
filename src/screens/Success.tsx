"use client";

import { assetSrc } from "../lib/asset";
import { useRouter } from "next/navigation";
import successCheck from "../assets/success-check.svg";
import { Button } from "../components/Button";
import { AuthDisclaimer, AuthLayout } from "../layouts/AuthLayout";

export function Success() {
  const router = useRouter();

  return (
    <AuthLayout width={440}>
      <div className="auth-stack">
        <div className="auth-heading">
          <div className="auth-success-icon">
            <img src={assetSrc(successCheck)} alt="" />
          </div>
          <h1>Password changed</h1>
          <p>
            Your password was changed successfully. You can now log in with your new
            password
          </p>
        </div>
        <Button block onClick={() => router.push("/login")}>
          Back to login
        </Button>
        <AuthDisclaimer />
      </div>
    </AuthLayout>
  );
}
