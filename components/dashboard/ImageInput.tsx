"use client";

import { useState } from "react";

const MAX_SIDE = 1600;
const MAX_ORIGINAL = 25 * 1024 * 1024;

/** מקטין תמונה בדפדפן (צלעות עד 1600px, WebP) כדי שתעבור את מגבלת הגודל של השרת. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/webp", 0.85));
  if (!blob) throw new Error("encode");
  const name = file.name.replace(/\.[^.]+$/, "") + ".webp";
  return new File([blob], name, { type: "image/webp" });
}

export function ImageInput({
  id,
  name,
  onPreview,
}: {
  id: string;
  name: string;
  onPreview?: (url: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    setError(null);
    if (!file) return;
    if (file.size > MAX_ORIGINAL) {
      setError("הקובץ גדול מדי (מעל 25MB)");
      input.value = "";
      return;
    }
    setBusy(true);
    try {
      const small = await shrink(file);
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
      onPreview?.(URL.createObjectURL(small));
    } catch {
      if (file.size > 3.5 * 1024 * 1024) {
        setError("לא הצלחנו לעבד את התמונה. נסו קובץ JPG או PNG קטן יותר.");
        input.value = "";
      } else {
        onPreview?.(URL.createObjectURL(file));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input id={id} name={name} type="file" accept="image/jpeg,image/png,image/webp" onChange={onChange} />
      {busy && <span className="form-hint">מקטין את התמונה...</span>}
      {error && (
        <span className="form-msg form-msg-error" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
