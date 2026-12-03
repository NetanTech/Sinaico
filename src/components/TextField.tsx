import type { InputHTMLAttributes, ReactNode } from "react";
import "./ui.css";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  labelTone?: "default" | "muted" | "disabled";
  linkLabel?: string;
  onLinkClick?: () => void;
  trailing?: ReactNode;
  suffix?: string;
  help?: string;
  disabledLook?: boolean;
};

export function TextField({
  label,
  labelTone = "default",
  linkLabel,
  onLinkClick,
  trailing,
  suffix,
  help,
  disabledLook = false,
  className = "",
  ...props
}: Props) {
  return (
    <label className={`field ${className}`.trim()}>
      <div className="field-label-row">
        <span className={`field-label ${labelTone !== "default" ? labelTone : ""}`}>
          {label}
        </span>
        {linkLabel ? (
          <button type="button" className="field-link" onClick={onLinkClick}>
            {linkLabel}
          </button>
        ) : null}
      </div>
      <div className={`field-control${disabledLook ? " disabled" : ""}`}>
        <input {...props} disabled={disabledLook || props.disabled} />
        {suffix ? <span className="field-suffix">{suffix}</span> : null}
        {trailing}
      </div>
      {help ? <span className="field-help">{help}</span> : null}
    </label>
  );
}
