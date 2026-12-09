"use client";

import { assetSrc } from "../lib/asset";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dropdownChevron from "../assets/dropdown-chevron.svg";
import "./ui.css";

type SelectOption = {
  value: string;
  label: string;
};

type SelectFieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  id?: string;
};

type MenuPlacement = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
};

const VIEWPORT_GAP = 8;
const MENU_MAX = 240;

function measurePlacement(trigger: HTMLElement): MenuPlacement {
  const rect = trigger.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_GAP;
  const spaceAbove = rect.top - VIEWPORT_GAP;
  const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
  const available = openUp ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(120, Math.min(MENU_MAX, available));
  const top = openUp ? Math.max(VIEWPORT_GAP, rect.top - maxHeight - 4) : rect.bottom + 4;
  return {
    top,
    left: rect.left,
    width: rect.width,
    maxHeight,
    openUp,
  };
}

export function SelectField({
  label,
  value,
  placeholder = "Select",
  options,
  onChange,
  id,
}: SelectFieldProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<MenuPlacement | null>(null);

  const selected = options.find((option) => option.value === value);
  const display = selected?.label || placeholder;

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    const update = () => {
      if (!triggerRef.current) return;
      setPlacement(measurePlacement(triggerRef.current));
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="field select-field" ref={rootRef}>
      <label className="field-label" htmlFor={fieldId}>
        {label}
      </label>
      <div className="field-control select-field-control">
        <button
          id={fieldId}
          ref={triggerRef}
          type="button"
          className={`select-field-trigger${open ? " open" : ""}${!selected ? " placeholder" : ""}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
        >
          <span>{display}</span>
          <img src={assetSrc(dropdownChevron)} alt="" />
        </button>
      </div>
      {open && placement && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              className={`select-field-menu${placement.openUp ? " open-up" : ""}`}
              role="listbox"
              aria-labelledby={fieldId}
              style={{
                top: placement.top,
                left: placement.left,
                width: placement.width,
                maxHeight: placement.maxHeight,
              }}
            >
              <button
                type="button"
                role="option"
                aria-selected={!value}
                className={`select-field-option${!value ? " selected" : ""}`}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                {placeholder}
              </button>
              {options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  className={`select-field-option${option.value === value ? " selected" : ""}`}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
