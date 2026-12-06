"use client";

import { useRef, useState, useTransition } from "react";
import {
  deleteUserAction,
  sendResetLinkAction,
  setUserPasswordAction,
} from "@/lib/actions/admin";
import { ConfirmButton } from "@/components/dashboard/ConfirmButton";

/** פעולות על משתמש: קישור לאיפוס, סיסמה זמנית, מחיקה. */
export function UserActions({
  userId,
  email,
  isSelf,
}: {
  userId: string;
  email: string;
  isSelf: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function sendLink() {
    setNote(null);
    start(async () => {
      const res = await sendResetLinkAction(userId);
      setNote(
        res.ok
          ? { ok: true, text: "נשלח קישור לאיפוס אל " + email }
          : { ok: false, text: res.error ?? "השליחה נכשלה" },
      );
    });
  }

  function savePassword() {
    setNote(null);
    start(async () => {
      const res = await setUserPasswordAction(userId, password);
      if (res.ok) {
        setPassword("");
        dialogRef.current?.close();
        setNote({ ok: true, text: "הסיסמה עודכנה. יש למסור אותה למשתמש." });
      } else {
        setNote({ ok: false, text: res.error ?? "העדכון נכשל" });
      }
    });
  }

  return (
    <div className="row-actions">
      <button type="button" className="btn btn-ghost" onClick={sendLink} disabled={pending}>
        קישור לאיפוס
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          setNote(null);
          dialogRef.current?.showModal();
        }}
      >
        סיסמה זמנית
      </button>
      {!isSelf && (
        <ConfirmButton
          label="מחיקה"
          title={`למחוק את המשתמש ${email}?`}
          message="המשתמש לא יוכל להתחבר יותר. אי אפשר לבטל את הפעולה."
          onConfirm={() => deleteUserAction(userId)}
        />
      )}
      {note && (
        <span className={note.ok ? "form-msg form-msg-ok" : "form-msg form-msg-error"} role="status">
          {note.text}
        </span>
      )}

      <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby={`pw-${userId}`}>
        <h2 id={`pw-${userId}`}>סיסמה חדשה ל-{email}</h2>
        <p className="muted">הסיסמה תוחלף מיד. מסרו אותה למשתמש בדרך בטוחה.</p>
        <input
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          dir="ltr"
          minLength={8}
          maxLength={72}
          autoComplete="off"
          aria-label="סיסמה חדשה"
        />
        {note && !note.ok && (
          <p className="form-msg form-msg-error" role="alert">
            {note.text}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={() => dialogRef.current?.close()}>
            ביטול
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={savePassword}
            disabled={pending || password.length < 8}
          >
            {pending ? "שומר..." : "עדכון סיסמה"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
