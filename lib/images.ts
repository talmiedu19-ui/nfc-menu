import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import { STORAGE_BUCKET } from "./supabase/env";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export type ImageKind = "item" | "logo" | "cover" | "category";

const SIZES: Record<ImageKind, { width: number; height?: number }> = {
  item: { width: 900 },
  category: { width: 900 },
  logo: { width: 400, height: 400 },
  cover: { width: 1600 },
};

export class ImageError extends Error {}

/**
 * מאמת, מקטין וממיר ל-WebP, ומעלה לתיקייה של העסק. מחזיר כתובת ציבורית.
 * הבדיקה של סוג הקובץ נעשית גם לפי התוכן (sharp נכשל על קובץ שאינו תמונה),
 * ולא רק לפי הסיומת או ה-MIME שהדפדפן שלח.
 */
export async function uploadImage(
  supabase: SupabaseClient,
  businessId: string,
  file: File,
  kind: ImageKind,
): Promise<string> {
  if (file.size === 0) throw new ImageError("הקובץ ריק");
  if (file.size > MAX_BYTES) throw new ImageError("התמונה גדולה מ-5MB");
  if (!ALLOWED.has(file.type)) {
    throw new ImageError("אפשר להעלות רק JPG, PNG או WebP");
  }

  const input = Buffer.from(await file.arrayBuffer());
  const size = SIZES[kind];

  let output: Buffer;
  try {
    output = await sharp(input)
      .rotate() // מכבד כיוון EXIF מהטלפון
      .resize({
        width: size.width,
        height: size.height,
        fit: size.height ? "cover" : "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new ImageError("הקובץ אינו תמונה תקינה");
  }

  const path = `${businessId}/${kind}-${randomUUID()}.webp`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, output, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) throw new ImageError("העלאת התמונה נכשלה. נסה שוב.");

  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** מוחק קובץ מהאחסון לפי הכתובת הציבורית שלו (רק אם הוא בתיקיית העסק). */
export async function deleteImageByUrl(
  supabase: SupabaseClient,
  businessId: string,
  url: string | null,
) {
  if (!url) return;
  const marker = `/${STORAGE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const path = url.slice(idx + marker.length);
  if (!path.startsWith(`${businessId}/`)) return;
  await supabase.storage.from(STORAGE_BUCKET).remove([path]);
}
