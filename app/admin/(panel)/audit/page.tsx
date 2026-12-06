import { listAuthUsers, requireAdmin } from "@/lib/admin";
import { formatDateTime, loadAllBusinesses } from "@/lib/admin-data";

interface AuditRow {
  id: number;
  actor_id: string | null;
  business_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string;
}

const ACTION_LABELS: Record<string, string> = {
  "business.create": "יצירת עסק",
  "business.update": "עדכון פרטי עסק",
  "business.status": "שינוי סטטוס עסק",
  "business.delete": "מחיקת עסק",
  "business.hours": "עדכון שעות פעילות",
  "business.design": "עדכון עיצוב",
  "support.enter": "כניסה לניהול עסק (תמיכה)",
  "support.exit": "יציאה ממצב תמיכה",
  "user.add_to_business": "הוספת משתמש לעסק",
  "user.password_set": "קביעת סיסמה למשתמש",
  "user.reset_link": "שליחת קישור לאיפוס סיסמה",
  "user.delete": "מחיקת משתמש",
  "item.create": "הוספת מנה",
  "item.update": "עדכון מנה",
  "item.delete": "מחיקת מנה",
  "item.duplicate": "שכפול מנה",
  "category.create": "הוספת קטגוריה",
  "category.update": "עדכון קטגוריה",
  "category.delete": "מחיקת קטגוריה",
};

export default async function AuditPage() {
  const admin = await requireAdmin();

  const [{ data }, businesses, users] = await Promise.all([
    admin.supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150),
    loadAllBusinesses(admin),
    listAuthUsers(),
  ]);

  const rows = (data ?? []) as AuditRow[];
  const bizName = new Map(businesses.map((b) => [b.id, b.name]));
  const email = new Map(users.map((u) => [u.id, u.email]));

  const detail = (r: AuditRow) => {
    const parts = r.after ?? r.before;
    if (!parts) return "";
    const s = JSON.stringify(parts);
    return s.length > 120 ? s.slice(0, 117) + "..." : s;
  };

  return (
    <main className="dash-main dash-main-wide">
      <header className="dash-head">
        <h1>יומן פעולות</h1>
        <p className="muted">150 הפעולות האחרונות בכל המערכת.</p>
      </header>

      {rows.length === 0 ? (
        <section className="card">
          <p className="empty-state">עדיין אין פעולות ביומן.</p>
        </section>
      ) : (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>זמן</th>
                <th>מי</th>
                <th>פעולה</th>
                <th>עסק</th>
                <th>פרטים</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{formatDateTime(r.created_at)}</td>
                  <td dir="ltr">{(r.actor_id && email.get(r.actor_id)) || "-"}</td>
                  <td>{ACTION_LABELS[r.action] ?? r.action}</td>
                  <td>{(r.business_id && bizName.get(r.business_id)) || "-"}</td>
                  <td dir="ltr" className="muted audit-detail">
                    {detail(r)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
