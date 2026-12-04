import { useId, type InputHTMLAttributes, type ReactNode } from "react";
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
  id,
  ...props
}: Props) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <div className={`field ${className}`.trim()}>
      <div className="field-label-row">
        <label htmlFor={inputId} className={`field-label ${labelTone !== "default" ? labelTone : ""}`}>
          {label}
        </label>
        {linkLabel ? (
          <button type="button" className="field-link" onClick={onLinkClick}>
            {linkLabel}
          </button>
        ) : null}
      </div>
      <div className={`field-control${disabledLook ? " disabled" : ""}`}>
        <input id={inputId} {...props} disabled={disabledLook || props.disabled} />
        {suffix ? <span className="field-suffix">{suffix}</span> : null}
        {trailing}
      </div>
      {help ? <span className="field-help">{help}</span> : null}
    </div>
  );
}
