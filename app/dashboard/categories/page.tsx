import { requireBusiness } from "@/lib/auth";
import { loadAdminMenu } from "@/lib/dashboard-data";
import { createCategoryAction } from "@/lib/actions/categories";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";
import { CategoryList } from "@/components/dashboard/CategoryList";

export default async function CategoriesPage() {
  const session = await requireBusiness();
  const { categories, items } = await loadAdminMenu(session);

  const rows = categories.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    isVisible: c.is_visible,
    itemCount: items.filter((i) => i.category_id === c.id).length,
  }));

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>קטגוריות</h1>
        <p className="muted">גוררים כדי לשנות את הסדר שבו הן מופיעות בתפריט.</p>
      </header>

      <section className="card">
        <h2 className="card-title">קטגוריה חדשה</h2>
        <ActionForm action={createCategoryAction} resetOnSuccess className="form-row">
          <Field label="שם" name="name">
            <input id="name" name="name" required maxLength={60} placeholder="למשל: ראשונות" />
          </Field>
          <Field label="תיאור קצר (לא חובה)" name="description">
            <input id="description" name="description" maxLength={200} />
          </Field>
          <SubmitButton pendingText="מוסיף...">הוספה</SubmitButton>
        </ActionForm>
      </section>

      <section className="card">
        {rows.length === 0 ? (
          <p className="empty-state">עדיין אין קטגוריות. הוסיפו את הראשונה למעלה.</p>
        ) : (
          <CategoryList rows={rows} />
        )}
      </section>
    </main>
  );
}
