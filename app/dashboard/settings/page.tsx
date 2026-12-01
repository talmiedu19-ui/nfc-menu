import { requireBusiness } from "@/lib/auth";
import { loadHours } from "@/lib/dashboard-data";
import { updateSettingsAction } from "@/lib/actions/settings";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";
import { HoursEditor } from "@/components/dashboard/HoursEditor";

export default async function SettingsPage() {
  const session = await requireBusiness();
  const hours = await loadHours(session);
  const b = session.business;

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>הגדרות עסק</h1>
      </header>

      <section className="card">
        <h2 className="card-title">פרטים</h2>
        <ActionForm action={updateSettingsAction}>
          <Field label="שם העסק" name="name">
            <input id="name" name="name" defaultValue={b.name} required maxLength={80} />
          </Field>
          <Field label="תיאור קצר" name="description">
            <textarea id="description" name="description" rows={3} maxLength={400} defaultValue={b.description ?? ""} />
          </Field>
          <div className="form-grid">
            <Field label="כתובת" name="address">
              <input id="address" name="address" maxLength={150} defaultValue={b.address ?? ""} />
            </Field>
            <Field label="טלפון" name="phone">
              <input id="phone" name="phone" inputMode="tel" dir="ltr" defaultValue={b.phone ?? ""} />
            </Field>
            <Field label="אינסטגרם" name="instagramUrl" hint="קישור מלא, מתחיל ב-https://">
              <input id="instagramUrl" name="instagramUrl" dir="ltr" defaultValue={b.instagram_url ?? ""} />
            </Field>
            <Field label="אתר" name="websiteUrl" hint="קישור מלא, מתחיל ב-https://">
              <input id="websiteUrl" name="websiteUrl" dir="ltr" defaultValue={b.website_url ?? ""} />
            </Field>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="logo">לוגו</label>
              {b.logo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.logo_url} alt="הלוגו הנוכחי" className="image-preview image-preview-logo" />
              )}
              <input id="logo" name="logo" type="file" accept="image/jpeg,image/png,image/webp" />
              {b.logo_url && (
                <label className="check">
                  <input type="checkbox" name="remove_logo" />
                  הסרת הלוגו
                </label>
              )}
            </div>
            <div className="field">
              <label htmlFor="cover">תמונת Cover</label>
              {b.cover_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.cover_url} alt="תמונת ה-Cover הנוכחית" className="image-preview" />
              )}
              <input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
              {b.cover_url && (
                <label className="check">
                  <input type="checkbox" name="remove_cover" />
                  הסרת ה-Cover
                </label>
              )}
            </div>
          </div>

          <SubmitButton>שמירת פרטים</SubmitButton>
        </ActionForm>
      </section>

      <section className="card">
        <h2 className="card-title">שעות פעילות</h2>
        <HoursEditor initial={hours} />
      </section>
    </main>
  );
}
