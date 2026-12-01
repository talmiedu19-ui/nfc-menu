import { requireBusiness } from "@/lib/auth";
import { DesignForm } from "@/components/dashboard/DesignForm";

export default async function DesignPage() {
  const { business } = await requireBusiness();
  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>עיצוב התפריט</h1>
        <p className="muted">הצבעים שייבחרו יופיעו בתפריט שהלקוחות רואים.</p>
      </header>
      <DesignForm
        name={business.name}
        initialPrimary={business.primary_color}
        initialSecondary={business.secondary_color}
      />
    </main>
  );
}
