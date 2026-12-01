import type { MenuItem } from "@/lib/types";
import { ALLERGEN_LABELS, TAG_LABELS, formatPrice } from "@/lib/labels";

export function MenuItemCard({ item }: { item: MenuItem }) {
  return (
    <article
      className={`item-card${item.isAvailable ? "" : " is-unavailable"}`}
    >
      <div className="item-media" aria-hidden={!item.imageUrl}>
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt={item.name} loading="lazy" />
        ) : (
          <span className="item-placeholder">
            {item.placeholderEmoji ?? "🍽️"}
          </span>
        )}
      </div>

      <div className="item-body">
        <div className="item-top">
          <h3 className="item-name">{item.name}</h3>
          <span className="item-price">{formatPrice(item.priceAgorot)}</span>
        </div>

        {(item.isFeatured || !item.isAvailable) && (
          <div className="item-badges">
            {item.isFeatured && item.isAvailable && (
              <span className="badge badge-featured">מומלץ</span>
            )}
            {!item.isAvailable && (
              <span className="badge badge-soldout">אזל זמנית</span>
            )}
          </div>
        )}

        {item.description && (
          <p className="item-description">{item.description}</p>
        )}

        {item.tags.length > 0 && (
          <ul className="item-tags" aria-label="תגיות תזונתיות">
            {item.tags.map((t) => (
              <li key={t} className={`tag tag-${t}`}>
                {TAG_LABELS[t]}
              </li>
            ))}
          </ul>
        )}

        {item.allergens.length > 0 && (
          <p className="item-allergens">
            <span>אלרגנים: </span>
            {item.allergens.map((a) => ALLERGEN_LABELS[a]).join(", ")}
          </p>
        )}
      </div>
    </article>
  );
}
