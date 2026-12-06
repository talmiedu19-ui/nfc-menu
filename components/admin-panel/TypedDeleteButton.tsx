"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

/**
 * מחיקה בלתי הפיכה עם אישור מוגבר: צריך להקליד את הכתובת של העסק.
 * מונע מחיקה בטעות ומחיקה בלחיצה אחת.
 */
export function TypedDeleteButton({
  slug,
  name,
  onDelete,
  redirectTo,
}: {
  slug: string;
  name: string;
  onDelete: (confirmSlug: string) => Promise<{ ok: boolean; error?: string }>;
  redirectTo: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <button
        type="button"
        className="btn btn-link-danger"
        onClick={() => {
          setTyped("");
          setError(null);
          ref.current?.showModal();
        }}
      >
        מחיקת העסק
      </button>
      <dialog ref={ref} className="confirm-dialog" aria-labelledby="del-title">
        <h2 id="del-title">למחוק את {name} לצמיתות?</h2>
        <p>
          כל הקטגוריות, המנות והתמונות של העסק יימחקו, ואי אפשר לשחזר אותם. אם רק רוצים להפסיק את השירות, עדיף להקפיא או להשבית.
        </p>
        <p>
          כדי לאשר, הקלידו את כתובת העסק: <strong dir="ltr">{slug}</strong>
        </p>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          dir="ltr"
          aria-label="הקלדת כתובת העסק לאישור"
          autoComplete="off"
        />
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
            disabled={pending || typed.trim() !== slug}
            onClick={() =>
              start(async () => {
                const res = await onDelete(typed);
                if (res.ok) {
                  ref.current?.close();
                  router.push(redirectTo);
                  router.refresh();
                } else {
                  setError(res.error ?? "המחיקה נכשלה");
                }
              })
            }
          >
            {pending ? "מוחק..." : "מחיקה לצמיתות"}
          </button>
        </div>
      </dialog>
    </>
  );
}
