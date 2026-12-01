import Link from "next/link";
import {
  requestPasswordResetAction,
  setNewPasswordAction,
} from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";

/**
 * אותו נתיב משרת שני מצבים: בקשת קישור (לא מחובר), והגדרת סיסמה חדשה
 * (אחרי לחיצה על הקישור בדוא״ל, כשכבר יש סשן זמני).
 */
export default async function ResetPasswordPage() {
  let hasSession = false;
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    hasSession = Boolean(user);
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        {hasSession ? (
          <>
            <h1>בחירת סיסמה חדשה</h1>
            <ActionForm action={setNewPasswordAction}>
              <Field label="סיסמה חדשה" name="password" hint="לפחות 8 תווים">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  dir="ltr"
                />
              </Field>
              <Field label="אימות סיסמה" name="confirm">
                <input
                  id="confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  dir="ltr"
                />
              </Field>
              <SubmitButton>שמירה והמשך</SubmitButton>
            </ActionForm>
          </>
        ) : (
          <>
            <h1>איפוס סיסמה</h1>
            <p className="auth-sub">נשלח לך קישור לבחירת סיסמה חדשה.</p>
            <ActionForm action={requestPasswordResetAction}>
              <Field label="דוא״ל" name="email">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  dir="ltr"
                />
              </Field>
              <SubmitButton pendingText="שולח...">שליחת קישור</SubmitButton>
            </ActionForm>
            <p className="auth-links">
              <Link href="/login">חזרה להתחברות</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
