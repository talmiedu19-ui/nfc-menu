"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "סקירה", exact: true },
  { href: "/admin/businesses", label: "עסקים" },
  { href: "/admin/users", label: "משתמשים" },
  { href: "/admin/analytics", label: "נתוני שימוש" },
  { href: "/admin/audit", label: "יומן פעולות" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="dash-nav" aria-label="ניווט ניהול מערכת">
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
