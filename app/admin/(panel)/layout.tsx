import { requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { TabGuard } from "@/components/admin/TabGuard";
import { AdminNav } from "@/components/admin-panel/AdminNav";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function adminLogoutAction() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <TabGuard loginPath="/admin/login">
    <div className="dash-shell">
      <aside className="dash-side">
        <div className="dash-brand">
          <span className="dash-brand-name">ניהול מערכת</span>
          <span className="dash-brand-sub">Super Admin</span>
        </div>
        <AdminNav />
        <form action={adminLogoutAction} className="dash-logout">
          <button type="submit" className="btn btn-ghost">
            התנתקות
          </button>
          <span className="dash-email" dir="ltr">
            {admin.email}
          </span>
        </form>
      </aside>
      <div className="dash-content">{children}</div>
    </div>
    </TabGuard>
  );
}
