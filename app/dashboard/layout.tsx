import { requireBusiness } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { DashboardNav } from "@/components/dashboard/DashboardNav";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireBusiness();

  return (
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
  );
}
