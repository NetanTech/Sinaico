import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AuthProvider } from "../src/lib/auth/AuthProvider";
import { ShellGate } from "../src/layouts/ShellGate";
import "../src/styles/global.css";

export const metadata: Metadata = {
  title: "Sinai Collaterals",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Suspense>
          <AuthProvider>
            <ShellGate>{children}</ShellGate>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}
