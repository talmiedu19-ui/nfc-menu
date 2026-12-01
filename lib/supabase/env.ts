export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** האם משתני הסביבה הבסיסיים של Supabase מוגדרים. בלעדיהם האפליקציה עובדת על נתוני דמה. */
export function hasSupabaseEnv(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export const STORAGE_BUCKET = "menu-images";
