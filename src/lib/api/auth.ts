import { apiRequest } from "./client";
import type { SessionUser } from "../auth/session";

export function loginRequest(email: string, password: string) {
  return apiRequest<{ token: string; user: SessionUser }>("/api/v1/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function forgotPassword(email: string) {
  return apiRequest<{ message: string; code?: string }>("/api/v1/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export function verifyResetOtp(email: string, code: string) {
  return apiRequest<{ resetToken: string; message: string }>("/api/v1/auth/verify-reset-otp", {
    method: "POST",
    body: { email, code },
  });
}

export function resetPassword(token: string, password: string) {
  return apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
    method: "POST",
    body: { token, password },
  });
}

export function getInvitation(token: string) {
  return apiRequest<{ name: string; email: string; role: string; status: string }>(
    `/api/v1/auth/invitation?token=${encodeURIComponent(token)}`,
  );
}

export function acceptInvitation(token: string, password: string) {
  return apiRequest<{ token: string; user: SessionUser }>("/api/v1/auth/accept-invitation", {
    method: "POST",
    body: { token, password },
  });
}
