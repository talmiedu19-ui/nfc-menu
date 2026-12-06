import { adminLoginAction } from "@/lib/actions/auth";
import { safeNextPath } from "@/lib/slug";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";

const ERRORS: Record<string, string> = {
  config: "המערכת עדיין לא מחוברת לבסיס הנתונים (חסרים משתני סביבה).",
  forbidden: "למשתמש הזה אין הרשאת ניהול מערכת.",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; reauth?: string }>;
}) {
  const { error, next, reauth } = await searchParams;
  const safeNext = safeNextPath(next);

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>ניהול מערכת</h1>
        <p className="auth-sub">
          {reauth ? "מטעמי אבטחה יש להזדהות מחדש בלשונית הזו." : "כניסה למנהלי המערכת בלבד."}
        </p>
        {error && ERRORS[error] && (
          <p className="form-msg form-msg-error" role="alert">
            {ERRORS[error]}
          </p>
        )}
        <ActionForm action={adminLoginAction}>
          {safeNext && <input type="hidden" name="next" value={safeNext} />}
          <Field label="דוא״ל" name="email">
            <input id="email" name="email" type="email" autoComplete="email" required dir="ltr" />
          </Field>
          <Field label="סיסמה" name="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              dir="ltr"
            />
          </Field>
          <SubmitButton pendingText="מתחבר...">התחברות</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
