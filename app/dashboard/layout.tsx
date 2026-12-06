import { requireBusiness } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { endSupportAction } from "@/lib/actions/admin";
import { TabGuard } from "@/components/admin/TabGuard";
import { DashboardNav } from "@/components/dashboard/DashboardNav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireBusiness();

  return (
    <TabGuard loginPath="/login">
      {session.support && (
        <div className="support-banner" role="status">
          <span>
            מצב תמיכה: אתה מנהל כרגע את <strong>{session.business.name}</strong> כמנהל מערכת.
            כל פעולה נרשמת ביומן.
          </span>
          <form action={endSupportAction}>
            <button type="submit" className="btn btn-ghost">
              יציאה ממצב תמיכה
            </button>
          </form>
        </div>
      )}
    <div className="dash-shell">
      <aside className="dash-side">
        <div className="dash-brand">
          <span className="dash-brand-name">{session.business.name}</span>
          <span className="dash-brand-sub">ניהול תפריט</span>
        </div>
        <DashboardNav />
        <form action={logoutAction} className="dash-logout">
          <button type="submit" className="btn btn-ghost">
            התנתקות
          </button>
          <span className="dash-email" dir="ltr">
            {session.email}
          </span>
        </form>
      </aside>
      <div className="dash-content">{children}</div>
    </div>
    </TabGuard>
  );
}
