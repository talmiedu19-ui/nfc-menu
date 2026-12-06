"use client";

import { useState, useTransition } from "react";
import { setBusinessStatusAction } from "@/lib/actions/admin";

type Status = "active" | "suspended" | "frozen";

const OPTIONS: { value: Status; label: string }[] = [
  { value: "active", label: "פעיל" },
  { value: "frozen", label: "מוקפא" },
  { value: "suspended", label: "מושבת" },
];

/** שינוי סטטוס חשבון מיידי. אופטימי, וחוזר אחורה עם הודעה אם נכשל. */
export function StatusSwitcher({
  businessId,
  initial,
}: {
  businessId: string;
  initial: Status;
}) {
  const [value, setValue] = useState<Status>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <span className="status-switch">
      <select
        value={value}
        disabled={pending}
        aria-label="סטטוס החשבון"
        className={`status-select status-${value}`}
        onChange={(e) => {
          const next = e.target.value as Status;
          const previous = value;
          setValue(next);
          setError(null);
          start(async () => {
            const res = await setBusinessStatusAction(businessId, next);
            if (!res.ok) {
              setValue(previous);
              setError(res.error ?? "העדכון נכשל");
            }
          });
        }}
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && (
        <span className="toggle-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
