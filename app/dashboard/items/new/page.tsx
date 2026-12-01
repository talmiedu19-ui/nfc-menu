import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { loadAdminMenu } from "@/lib/dashboard-data";
import { ItemForm } from "@/components/dashboard/ItemForm";

export default async function NewItemPage() {
  const session = await requireBusiness();
  const { categories } = await loadAdminMenu(session);

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>מנה חדשה</h1>
      </header>
      {categories.length === 0 ? (
        <section className="callout">
          <p>
            כדי להוסיף מנה צריך קודם קטגוריה.{" "}
            <Link href="/dashboard/categories">להוספת קטגוריה</Link>.
          </p>
        </section>
      ) : (
        <ItemForm
          itemId={null}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          initial={{
            name: "",
            description: "",
            ingredients: "",
            price: "",
            categoryId: categories[0].id,
            imageUrl: null,
            isAvailable: true,
            isVisible: true,
            isFeatured: false,
            tags: [],
            allergens: [],
          }}
        />
      )}
    </main>
  );
}
