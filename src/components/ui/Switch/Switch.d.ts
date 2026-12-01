export interface ISwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  hint?: string;
  disabled?: boolean;
  /**
   * `row` (default) — a glass field-like row with label + hint, for a setting of its own.
   * `inline` — just the track and a small label, for toggles inside a form block (embed options).
   */
  variant?: 'row' | 'inline';
  className?: string;
}
