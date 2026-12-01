"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveItemAction } from "@/lib/actions/items";
import type { FormState } from "@/lib/actions/auth";
import { ALLERGEN_LABELS, TAG_LABELS } from "@/lib/labels";
import { ALLERGEN_CODES, DIETARY_CODES } from "@/lib/validation";
import { Field, FormMessage, SubmitButton } from "@/components/admin/Form";

export interface ItemFormValues {
  name: string;
  description: string;
  ingredients: string;
  price: string;
  categoryId: string;
  imageUrl: string | null;
  isAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  tags: string[];
  allergens: string[];
}

export function ItemForm({
  itemId,
  categories,
  initial,
}: {
  itemId: string | null;
  categories: { id: string; name: string }[];
  initial: ItemFormValues;
}) {
  const [state, formAction] = useActionState(
    saveItemAction.bind(null, itemId),
    {} as FormState,
  );
  const [preview, setPreview] = useState<string | null>(initial.imageUrl);
  const [fileError, setFileError] = useState<string | null>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setFileError(null);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFileError("התמונה גדולה מ-5MB");
      e.target.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
  }

  return (
    <form action={formAction} className="item-form card">
      <Field label="שם המנה" name="name">
        <input id="name" name="name" defaultValue={initial.name} required maxLength={80} />
      </Field>

      <div className="form-grid">
        <Field label="מחיר (₪)" name="price" hint="למשל 54 או 54.50">
          <input
            id="price"
            name="price"
            defaultValue={initial.price}
            required
            inputMode="decimal"
            dir="ltr"
            pattern="\d{1,5}([.,]\d{1,2})?"
          />
        </Field>
        <Field label="קטגוריה" name="categoryId">
          <select id="categoryId" name="categoryId" defaultValue={initial.categoryId} required>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="תיאור" name="description">
        <textarea id="description" name="description" rows={3} maxLength={400} defaultValue={initial.description} />
      </Field>

      <Field label="רכיבים" name="ingredients" hint="לא חובה">
        <input id="ingredients" name="ingredients" maxLength={300} defaultValue={initial.ingredients} />
      </Field>

      <fieldset className="check-group">
        <legend>תגיות תזונתיות</legend>
        {DIETARY_CODES.map((code) => (
          <label key={code} className="check">
            <input type="checkbox" name="tags" value={code} defaultChecked={initial.tags.includes(code)} />
            {TAG_LABELS[code]}
          </label>
        ))}
      </fieldset>

      <fieldset className="check-group">
        <legend>אלרגנים</legend>
        {ALLERGEN_CODES.map((code) => (
          <label key={code} className="check">
            <input type="checkbox" name="allergens" value={code} defaultChecked={initial.allergens.includes(code)} />
            {ALLERGEN_LABELS[code]}
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="image">תמונה</label>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="תצוגה מקדימה של התמונה" className="image-preview" />
        )}
        <input id="image" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} />
        <p className="field-hint">JPG, PNG או WebP, עד 5MB. התמונה מקטנת ומותאמת אוטומטית.</p>
        {fileError && <p className="form-msg form-msg-error" role="alert">{fileError}</p>}
        {initial.imageUrl && (
          <label className="check">
            <input type="checkbox" name="removeImage" />
            הסרת התמונה הנוכחית
          </label>
        )}
      </div>

      <fieldset className="check-group">
        <legend>סטטוס</legend>
        <label className="check">
          <input type="checkbox" name="isAvailable" defaultChecked={initial.isAvailable} />
          זמינה להזמנה כרגע
        </label>
        <label className="check">
          <input type="checkbox" name="isVisible" defaultChecked={initial.isVisible} />
          מוצגת בתפריט
        </label>
        <label className="check">
          <input type="checkbox" name="isFeatured" defaultChecked={initial.isFeatured} />
          מנה מומלצת
        </label>
      </fieldset>

      <FormMessage state={state} />
      <div className="form-actions">
        <SubmitButton>{itemId ? "שמירת שינויים" : "הוספת המנה"}</SubmitButton>
        <Link href="/dashboard/items" className="btn btn-ghost">
          ביטול
        </Link>
      </div>
    </form>
  );
}
