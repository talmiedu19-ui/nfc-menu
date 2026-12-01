import type { CSSProperties } from "react";
import type { PublicMenu as PublicMenuData } from "@/lib/types";
import { CategoryNav } from "./CategoryNav";
import { MenuHeader } from "./MenuHeader";
import { MenuTracker } from "./MenuTracker";
import { MenuItemCard } from "./MenuItemCard";

export function PublicMenu({ menu }: { menu: PublicMenuData }) {
  const { business, categories } = menu;

  const brand = {
    "--primary": business.primaryColor,
    "--secondary": business.secondaryColor,
  } as CSSProperties;

  const featured = categories.flatMap((c) =>
    c.items.filter((i) => i.isFeatured && i.isAvailable),
  );

  return (
    <div className="menu-root" style={brand}>
      <MenuTracker slug={business.slug} />
      <MenuHeader business={business} />

      <CategoryNav
        slug={business.slug}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />

      <main className="menu-main">
        {categories.length === 0 && (
          <p className="empty-state">התפריט עדיין בבנייה. נחזור בקרוב.</p>
        )}

        {featured.length > 0 && (
          <section className="featured-strip" aria-label="מנות מומלצות">
            <h2 className="featured-title">מומלצות הבית</h2>
            <ul>
              {featured.map((i) => (
                <li key={i.id}>
                  <span className="featured-emoji" aria-hidden="true">
                    {i.placeholderEmoji ?? "🍽️"}
                  </span>
                  <span>{i.name}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {categories.map((category) => (
          <section
            key={category.id}
            id={`cat-${category.id}`}
            className="category-section"
          >
            <h2 className="category-title">{category.name}</h2>
            {category.description && (
              <p className="category-description">{category.description}</p>
            )}

            {category.items.length === 0 ? (
              <p className="empty-state">אין כרגע מנות זמינות בקטגוריה זו.</p>
            ) : (
              <div className="item-list">
                {category.items.map((item) => (
                  <MenuItemCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>
        ))}
      </main>

      <footer className="menu-footer">
        <p>פרטי האלרגנים הם לידיעה כללית. לכל שאלה אפשר לפנות לצוות.</p>
      </footer>
    </div>
  );
}
