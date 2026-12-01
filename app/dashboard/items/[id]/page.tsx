import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { loadAdminMenu } from "@/lib/dashboard-data";
import { ItemForm } from "@/components/dashboard/ItemForm";

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireBusiness();
  const { categories, items, tags } = await loadAdminMenu(session);

  const item = items.find((i) => i.id === id);
  if (!item) notFound();

  const itemTags = tags.filter((t) => t.item_id === id);
  const price = item.price_agorot / 100;

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>עריכת מנה</h1>
      </header>
      <ItemForm
        itemId={item.id}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          name: item.name,
          description: item.description ?? "",
          ingredients: item.ingredients ?? "",
          price: Number.isInteger(price) ? String(price) : price.toFixed(2),
          categoryId: item.category_id,
          imageUrl: item.image_url,
          isAvailable: item.is_available,
          isVisible: item.is_visible,
          isFeatured: item.is_featured,
          tags: itemTags.filter((t) => t.kind === "dietary").map((t) => t.code),
          allergens: itemTags.filter((t) => t.kind === "allergen").map((t) => t.code),
        }}
      />
    </main>
  );
}
