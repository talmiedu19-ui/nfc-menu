import { requireAdmin } from "@/lib/admin";
import { createBusinessAction } from "@/lib/actions/admin";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";

export default async function NewBusinessPage() {
  await requireAdmin();

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>הוספת עסק</h1>
        <p className="muted">
          נוצרים העסק ומשתמש מנהל לעסק, עם הסיסמה שתקבעו. מסרו אותה למנהל העסק, והוא יוכל להחליף אותה בעצמו.
        </p>
      </header>

      <ActionForm action={createBusinessAction} className="card">
        <h2 className="card-title">פרטי העסק</h2>
        <div className="form-grid">
          <Field label="שם העסק" name="name">
            <input id="name" name="name" required maxLength={80} />
          </Field>
          <Field
            label="כתובת התפריט"
            name="slug"
            hint="אנגלית קטנה, ספרות ומקף. למשל bella-vita. הקישור יהיה /bella-vita"
          >
            <input id="slug" name="slug" required dir="ltr" maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
          </Field>
          <Field label="טלפון העסק (לא חובה)" name="phone">
            <input id="phone" name="phone" dir="ltr" inputMode="tel" />
          </Field>
        </div>

        <h2 className="card-title">מנהל העסק</h2>
        <div className="form-grid">
          <Field label="שם מלא" name="ownerName">
            <input id="ownerName" name="ownerName" required maxLength={80} />
          </Field>
          <Field label="דוא״ל (שם המשתמש)" name="ownerEmail">
            <input id="ownerEmail" name="ownerEmail" type="email" required dir="ltr" autoComplete="off" />
          </Field>
          <Field label="סיסמה ראשונית" name="password" hint="לפחות 8 תווים">
            <input
              id="password"
              name="password"
              type="text"
              required
              minLength={8}
              maxLength={72}
              dir="ltr"
              autoComplete="off"
            />
          </Field>
        </div>

        <SubmitButton pendingText="יוצר...">יצירת עסק ומשתמש</SubmitButton>
      </ActionForm>
    </main>
  );
}
