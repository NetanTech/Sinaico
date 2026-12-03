"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "./AppShell";

const PUBLIC_PREFIXES = [
  "/login",
  "/reset-password",
  "/email-verification",
  "/new-password",
  "/accept-invitation",
  "/success",
];

function isPublicPath(pathname: string) {
  return PUBLIC_PREFIXES.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function ShellGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isPublicPath(pathname)) return <>{children}</>;
  return <AppShell>{children}</AppShell>;
}
