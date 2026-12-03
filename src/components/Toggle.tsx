import "./ui.css";

type Props = {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
};

export function Toggle({ checked, onChange, ariaLabel }: Props) {
  return (
    <button
      type="button"
      className={`toggle${checked ? " on" : ""}`}
      aria-pressed={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  );
}
