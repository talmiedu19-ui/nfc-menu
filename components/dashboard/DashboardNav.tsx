"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "סקירה", exact: true },
  { href: "/dashboard/items", label: "מנות" },
  { href: "/dashboard/categories", label: "קטגוריות" },
  { href: "/dashboard/settings", label: "הגדרות עסק" },
  { href: "/dashboard/design", label: "עיצוב" },
  { href: "/dashboard/preview", label: "תצוגה וקישור" },
  { href: "/dashboard/analytics", label: "צפיות" },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav className="dash-nav" aria-label="ניווט ניהול">
      <ul>
        {LINKS.map((l) => {
          const active = l.exact
            ? pathname === l.href
            : pathname === l.href || pathname.startsWith(`${l.href}/`);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                className={active ? "is-active" : undefined}
                aria-current={active ? "page" : undefined}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
