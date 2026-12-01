"use client";

import { useState, useTransition } from "react";

/** מתג שמחליף ערך בשרת מיד. ממשק אופטימי, חוזר אחורה בכשל. */
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [value, setValue] = useState(checked);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <span className="toggle-wrap">
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        className={`toggle${value ? " is-on" : ""}`}
        disabled={pending}
        onClick={() => {
          const next = !value;
          setValue(next);
          setError(null);
          start(async () => {
            const res = await onChange(next);
            if (!res.ok) {
              setValue(!next);
              setError(res.error ?? "העדכון נכשל");
            }
          });
        }}
      >
        <span className="toggle-knob" />
      </button>
      <span className="toggle-label">{label}</span>
      {error && (
        <span className="toggle-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
