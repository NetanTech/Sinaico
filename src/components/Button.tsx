import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./ui.css";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  block?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  block = false,
  icon,
  className = "",
  children,
  ...props
}: Props) {
  return (
    <button
      className={`btn btn-${variant}${block ? " btn-block" : ""} ${className}`.trim()}
      type={props.type ?? "button"}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
