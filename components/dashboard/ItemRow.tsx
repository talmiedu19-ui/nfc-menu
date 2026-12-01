"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  deleteItemAction,
  duplicateItemAction,
  toggleItemFlagAction,
} from "@/lib/actions/items";
import { formatPrice } from "@/lib/labels";
import { ConfirmButton } from "./ConfirmButton";
import { Toggle } from "./Toggle";

export function ItemRow({
  id,
  name,
  priceAgorot,
  imageUrl,
  isAvailable,
  isVisible,
  isFeatured,
}: {
  id: string;
  name: string;
  priceAgorot: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="row-main item-admin-row">
      <div className="item-thumb" aria-hidden="true">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" loading="lazy" />
        ) : (
          <span>🍽️</span>
        )}
      </div>
      <div className="row-info">
        <strong>
          {name}
          {isFeatured && <span className="badge badge-featured">מומלץ</span>}
          {!isVisible && <span className="badge badge-soldout">מוסתר</span>}
        </strong>
        <span className="muted">{formatPrice(priceAgorot)}</span>
        {error && (
          <span className="form-msg form-msg-error" role="alert">
            {error}
          </span>
        )}
      </div>
      <div className="row-actions">
        <Toggle
          label={isAvailable ? "זמינה" : "אזלה"}
          checked={isAvailable}
          onChange={(v) => toggleItemFlagAction(id, "isAvailable", v)}
        />
        <Toggle
          label="מוצגת"
          checked={isVisible}
          onChange={(v) => toggleItemFlagAction(id, "isVisible", v)}
        />
        <Link href={`/dashboard/items/${id}`} className="btn btn-ghost">
          עריכה
        </Link>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={pending}
          onClick={() => {
            setError(null);
            start(async () => {
              const res = await duplicateItemAction(id);
              if (!res.ok) setError(res.error ?? "השכפול נכשל");
            });
          }}
        >
          {pending ? "משכפל..." : "שכפול"}
        </button>
        <ConfirmButton
          label="מחיקה"
          title={`למחוק את "${name}"?`}
          message="המנה תוסר מהתפריט. אי אפשר לבטל את הפעולה."
          onConfirm={() => deleteItemAction(id)}
        />
      </div>
    </div>
  );
}
