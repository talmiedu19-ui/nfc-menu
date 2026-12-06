import Link from "next/link";
import { loginAction } from "@/lib/actions/auth";
import { safeNextPath } from "@/lib/slug";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";

const ERRORS: Record<string, string> = {
  config: "המערכת עדיין לא מחוברת לבסיס הנתונים (חסרים משתני סביבה).",
  no_business: "המשתמש הזה אינו משויך לעסק. יש לפנות למנהל המערכת.",
  inactive: "החשבון של העסק מושבת או מוקפא. יש לפנות למנהל המערכת.",
  link: "הקישור אינו תקין או שפג תוקפו.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string; reauth?: string }>;
}) {
  const { error, next, reauth } = await searchParams;
  const safeNext = safeNextPath(next);

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>כניסה לניהול התפריט</h1>
        {reauth && !error && (
          <p className="auth-sub">מטעמי אבטחה יש להזדהות מחדש בלשונית הזו.</p>
        )}
        {safeNext && !reauth && !error && (
          <p className="auth-sub">יש להזדהות כדי להמשיך לעמוד המבוקש.</p>
        )}
        {error && ERRORS[error] && (
          <p className="form-msg form-msg-error" role="alert">
            {ERRORS[error]}
          </p>
        )}
        <ActionForm action={loginAction}>
          {safeNext && <input type="hidden" name="next" value={safeNext} />}
          <Field label="דוא״ל" name="email">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              dir="ltr"
            />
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
        <p className="auth-links">
          <Link href="/reset-password">שכחתי סיסמה</Link>
        </p>
      </div>
    </main>
  );
}
