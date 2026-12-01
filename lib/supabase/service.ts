import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/**
 * לקוח עם הרשאות מלאות (עוקף RLS). לשימוש בשרת בלבד, ורק לפעולות שאין להן
 * מדיניות RLS: רישום צפיות, יומן פעולות, זיהוי עסק לא פעיל.
 * לעולם לא מייבאים אותו מקוד לקוח, והמפתח לא מקבל קידומת NEXT_PUBLIC.
 */
export function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createSupabaseClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
