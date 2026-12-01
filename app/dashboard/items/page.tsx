import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { loadAdminMenu } from "@/lib/dashboard-data";
import { ItemList } from "@/components/dashboard/ItemList";

export default async function ItemsPage() {
  const session = await requireBusiness();
  const { categories, items } = await loadAdminMenu(session);

  return (
    <main className="dash-main">
      <header className="dash-head dash-head-row">
        <div>
          <h1>מנות</h1>
          <p className="muted">
            גוררים כדי לשנות סדר בתוך קטגוריה. שינוי זמינות והסתרה נשמרים מיד.
          </p>
        </div>
        {categories.length > 0 && (
          <Link href="/dashboard/items/new" className="btn btn-primary">
            הוספת מנה
          </Link>
        )}
      </header>

      {categories.length === 0 && (
        <section className="callout">
          <h2>קודם צריך קטגוריה</h2>
          <p>
            כל מנה שייכת לקטגוריה.{" "}
            <Link href="/dashboard/categories">הוסיפו קטגוריה ראשונה</Link>.
          </p>
        </section>
      )}

      {categories.map((c) => {
        const rows = items
          .filter((i) => i.category_id === c.id)
          .map((i) => ({
            id: i.id,
            name: i.name,
            priceAgorot: i.price_agorot,
            imageUrl: i.image_url,
            isAvailable: i.is_available,
            isVisible: i.is_visible,
            isFeatured: i.is_featured,
          }));

        return (
          <section key={c.id} className="card">
            <h2 className="card-title">
              {c.name}
              {!c.is_visible && <span className="badge badge-soldout">קטגוריה מוסתרת</span>}
            </h2>
            {rows.length === 0 ? (
              <p className="empty-state">אין מנות בקטגוריה הזו.</p>
            ) : (
              <ItemList categoryId={c.id} rows={rows} />
            )}
          </section>
        );
      })}
    </main>
  );
}
