import { assetSrc } from "../lib/asset";
import type { ReactNode } from "react";
import logo from "../assets/sinai-logo.png";
import footer from "../assets/auth-footer.png";
import "./AuthLayout.css";

type Props = {
  children: ReactNode;
  width?: number;
};

export function AuthLayout({ children, width = 399 }: Props) {
  return (
    <div className="auth-page">
      <div className="auth-center" style={{ width }}>
        <div className="auth-logo">
          <img src={assetSrc(logo)} alt="Sinai Collaterals Limited" />
        </div>
        {children}
      </div>
      <div className="auth-footer-art" aria-hidden="true">
        <img src={assetSrc(footer)} alt="" />
      </div>
    </div>
  );
}

export function AuthDisclaimer() {
  return (
    <p className="auth-disclaimer">
      Internal system of Sinai Collaterals Limited. Authorized staff only.
    </p>
  );
}
