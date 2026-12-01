"use client";

import { useRef, useState, useTransition } from "react";

/** כפתור הרסני עם חלון אישור, מריץ פעולת שרת ומציג שגיאה אם נכשלה. */
export function ConfirmButton({
  label,
  title,
  message,
  confirmLabel = "מחיקה",
  onConfirm,
}: {
  label: string;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => Promise<{ ok: boolean; error?: string }>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run() {
    setError(null);
    start(async () => {
      const res = await onConfirm();
      if (res.ok) ref.current?.close();
      else setError(res.error ?? "הפעולה נכשלה");
    });
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-link-danger"
        onClick={() => {
          setError(null);
          ref.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog ref={ref} className="confirm-dialog" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        {error && (
          <p className="form-msg form-msg-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => ref.current?.close()}
            disabled={pending}
          >
            ביטול
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={run}
            disabled={pending}
          >
            {pending ? "מוחק..." : confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
