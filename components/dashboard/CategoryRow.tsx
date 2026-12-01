"use client";

import { useState, useTransition } from "react";
import {
  deleteCategoryAction,
  updateCategoryAction,
} from "@/lib/actions/categories";
import { ConfirmButton } from "./ConfirmButton";
import { Toggle } from "./Toggle";

export function CategoryRow({
  id,
  name,
  description,
  isVisible,
  itemCount,
}: {
  id: string;
  name: string;
  description: string | null;
  isVisible: boolean;
  itemCount: number;
}) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save(formData: FormData) {
    setError(null);
    start(async () => {
      const res = await updateCategoryAction(id, {
        name: String(formData.get("name") ?? ""),
        description: String(formData.get("description") ?? ""),
      });
      if (res.ok) setEditing(false);
      else setError(res.error ?? "העדכון נכשל");
    });
  }

  if (editing) {
    return (
      <form action={save} className="inline-edit">
        <input
          name="name"
          defaultValue={name}
          aria-label="שם הקטגוריה"
          required
          maxLength={60}
          autoFocus
        />
        <input
          name="description"
          defaultValue={description ?? ""}
          aria-label="תיאור קצר"
          placeholder="תיאור קצר (לא חובה)"
          maxLength={200}
        />
        <div className="inline-edit-actions">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "שומר..." : "שמירה"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setEditing(false);
              setError(null);
            }}
          >
            ביטול
          </button>
        </div>
        {error && (
          <p className="form-msg form-msg-error" role="alert">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="row-main">
      <div className="row-info">
        <strong>{name}</strong>
        <span className="muted">
          {itemCount} מנות{description ? ` · ${description}` : ""}
        </span>
      </div>
      <div className="row-actions">
        <Toggle
          label={isVisible ? "מוצגת" : "מוסתרת"}
          checked={isVisible}
          onChange={(next) => updateCategoryAction(id, { isVisible: next })}
        />
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
          עריכה
        </button>
        <ConfirmButton
          label="מחיקה"
          title={`למחוק את הקטגוריה "${name}"?`}
          message={
            itemCount > 0
              ? `גם ${itemCount} המנות שבתוכה יוסרו מהתפריט. אי אפשר לבטל את הפעולה.`
              : "אי אפשר לבטל את הפעולה."
          }
          onConfirm={() => deleteCategoryAction(id)}
        />
      </div>
    </div>
  );
}
