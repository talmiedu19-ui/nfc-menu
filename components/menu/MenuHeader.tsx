import type { Business } from "@/lib/types";
import { DAY_LABELS } from "@/lib/labels";

export function MenuHeader({ business }: { business: Business }) {
  const initial = business.name.trim().charAt(0);

  return (
    <header className="menu-header">
      <div
        className="menu-cover"
        style={
          business.coverUrl
            ? { backgroundImage: `url(${business.coverUrl})` }
            : undefined
        }
        aria-hidden="true"
      />
      <div className="menu-header-body">
        <div className="menu-logo" aria-hidden={!business.logoUrl}>
          {business.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={business.logoUrl} alt={`הלוגו של ${business.name}`} />
          ) : (
            <span>{initial}</span>
          )}
        </div>
        <h1 className="menu-title">{business.name}</h1>
        {business.description && (
          <p className="menu-description">{business.description}</p>
        )}

        <ul className="menu-contact">
          {business.address && <li>{business.address}</li>}
          {business.phone && (
            <li>
              <a href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}>
                {business.phone}
              </a>
            </li>
          )}
          {business.instagramUrl && (
            <li>
              <a href={business.instagramUrl} target="_blank" rel="noreferrer">
                אינסטגרם
              </a>
            </li>
          )}
          {business.websiteUrl && (
            <li>
              <a href={business.websiteUrl} target="_blank" rel="noreferrer">
                אתר
              </a>
            </li>
          )}
        </ul>

        {business.hours.length > 0 && (
          <details className="menu-hours">
            <summary>שעות פעילות</summary>
            <table>
              <tbody>
                {business.hours.map((h) => (
                  <tr key={h.day}>
                    <th scope="row">{DAY_LABELS[h.day]}</th>
                    <td>
                      {h.closed || !h.open || !h.close
                        ? "סגור"
                        : `${h.open}–${h.close}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </div>
    </header>
  );
}
