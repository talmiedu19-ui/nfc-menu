import { listAuthUsers, requireAdmin } from "@/lib/admin";
import { formatDateTime, loadAllBusinesses, loadMembers } from "@/lib/admin-data";
import { addUserToBusinessAction } from "@/lib/actions/admin";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";
import { UserActions } from "@/components/admin-panel/UserActions";

const ROLE_LABELS: Record<string, string> = { owner: "בעלים", manager: "מנהל", staff: "עובד" };

export default async function UsersPage() {
  const admin = await requireAdmin();
  const db = admin.supabase;

  const [users, members, businesses, adminsRes] = await Promise.all([
    listAuthUsers(),
    loadMembers(admin),
    loadAllBusinesses(admin),
    db.from("platform_admins").select("user_id"),
  ]);

  const businessById = new Map(businesses.map((b) => [b.id, b]));
  const adminIds = new Set((adminsRes.data ?? []).map((a) => a.user_id as string));

  const rows = [...users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <main className="dash-main dash-main-wide">
      <header className="dash-head">
        <h1>משתמשים</h1>
        <p className="muted">{users.length} משתמשים במערכת</p>
      </header>

      <ActionForm action={addUserToBusinessAction} resetOnSuccess className="card">
        <h2 className="card-title">הוספת משתמש לעסק</h2>
        <p className="muted">
          אם הדוא״ל כבר רשום, המשתמש הקיים ישויך לעסק והסיסמה שלו לא תשתנה. אם הוא חדש, חובה להגדיר לו סיסמה.
        </p>
        <div className="form-grid">
          <Field label="עסק" name="businessId">
            <select id="businessId" name="businessId" required defaultValue="">
              <option value="" disabled>
                בחירת עסק
              </option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.slug})
                </option>
              ))}
            </select>
          </Field>
          <Field label="תפקיד" name="role">
            <select id="role" name="role" defaultValue="manager">
              <option value="manager">מנהל</option>
              <option value="owner">בעלים</option>
            </select>
          </Field>
          <Field label="דוא״ל" name="email">
            <input id="email" name="email" type="email" required dir="ltr" autoComplete="off" />
          </Field>
          <Field label="שם מלא (למשתמש חדש)" name="fullName">
            <input id="fullName" name="fullName" maxLength={80} />
          </Field>
          <Field label="סיסמה (למשתמש חדש)" name="password" hint="לפחות 8 תווים">
            <input id="password" name="password" type="text" dir="ltr" maxLength={72} autoComplete="off" />
          </Field>
        </div>
        <SubmitButton pendingText="מוסיף...">הוספה</SubmitButton>
      </ActionForm>

      <div className="table-wrap card">
        <table className="data-table">
          <thead>
            <tr>
              <th>משתמש</th>
              <th>עסקים</th>
              <th>הצטרפות</th>
              <th>כניסה אחרונה</th>
              <th>פעולות</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const mine = members.filter((m) => m.user_id === u.id);
              return (
                <tr key={u.id}>
                  <td>
                    {u.fullName && <strong>{u.fullName}</strong>}
                    {u.fullName && <br />}
                    <span dir="ltr">{u.email}</span>
                    {adminIds.has(u.id) && <span className="badge badge-featured">מנהל מערכת</span>}
                    {!u.confirmed && <span className="badge badge-soldout">לא מאושר</span>}
                  </td>
                  <td>
                    {mine.length === 0 ? (
                      <span className="muted">ללא עסק</span>
                    ) : (
                      mine.map((m) => (
                        <div key={m.business_id}>
                          {businessById.get(m.business_id)?.name ?? "?"}{" "}
                          <span className="muted">({ROLE_LABELS[m.role] ?? m.role})</span>
                        </div>
                      ))
                    )}
                  </td>
                  <td>{formatDateTime(u.createdAt)}</td>
                  <td>{formatDateTime(u.lastSignInAt)}</td>
                  <td>
                    <UserActions userId={u.id} email={u.email} isSelf={u.id === admin.userId} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
