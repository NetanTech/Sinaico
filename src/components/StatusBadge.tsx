import { assetSrc, type AssetSource } from "../lib/asset";
import type { InventoryStatus } from "../data/mockData";
import statusIn from "../assets/status-in.svg";
import statusLow from "../assets/status-low.svg";
import statusOut from "../assets/status-out.svg";
import statusExpired from "../assets/status-expired.svg";
import statusExpiring from "../assets/status-expiring.svg";
import statusUnassigned from "../assets/status-unassigned.svg";
import statusNegative from "../assets/alerts-badge-minus.svg";
import "./ui.css";

export type BadgeStatus = InventoryStatus | "Negative balance";

const icons: Record<BadgeStatus, AssetSource> = {
  "In stock": statusIn,
  "Low stock": statusLow,
  "Out of stock": statusOut,
  Expired: statusExpired,
  Expiring: statusExpiring,
  Unassigned: statusUnassigned,
  "Negative balance": statusNegative,
};

const classes: Record<BadgeStatus, string> = {
  "In stock": "status-in",
  "Low stock": "status-low",
  "Out of stock": "status-out",
  Expired: "status-expired",
  Expiring: "status-expiring",
  Unassigned: "status-unassigned",
  "Negative balance": "status-expired",
};

export function StatusBadge({ status, label }: { status: BadgeStatus; label?: string }) {
  return (
    <span className={`status-badge ${classes[status]}`}>
      <img src={assetSrc(icons[status])} alt="" />
      {label ?? status}
    </span>
  );
}
