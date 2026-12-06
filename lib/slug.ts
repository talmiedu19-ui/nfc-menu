import { z } from "zod";

/**
 * כתובות שמורות: הן כבר משמשות נתיבים באפליקציה, ולכן עסק לא יכול לקבל אותן
 * (התפריט שלו לא היה נגיש, או שהיה מתנגש עם עמוד מערכת).
 */
export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "dashboard",
  "login",
  "logout",
  "reset-password",
  "signup",
  "register",
  "settings",
  "static",
  "public",
  "assets",
  "images",
  "favicon",
  "robots",
  "sitemap",
  "www",
  "app",
  "menu",
  "support",
  "help",
  "null",
  "undefined",
]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "הכתובת חייבת להכיל לפחות 3 תווים")
  .max(60, "עד 60 תווים")
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "אותיות אנגליות קטנות, ספרות ומקף בלבד (למשל bella-vita)",
  )
  .refine((v) => !RESERVED_SLUGS.has(v), {
    message: "הכתובת הזו שמורה למערכת. יש לבחור כתובת אחרת",
  });

/** מאפשר חזרה לכתובת פנימית בלבד אחרי התחברות, ומונע הפניה לאתר חיצוני. */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }
  if (value.startsWith("/login") || value.startsWith("/admin/login")) return null;
  if (!(value.startsWith("/dashboard") || value.startsWith("/admin"))) return null;
  return value;
}
