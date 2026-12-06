"use client";

import { useEffect, useState } from "react";

const FLAG = "tab_auth_ok";
const COOKIE = "fresh_login";

/**
 * דורש הזדהות מחדש כשקישור לאזור הניהול נפתח בלשונית חדשה (הדבקה, העתקה לחלון אחר).
 * הסשן עצמו נשמר בעוגיה המשותפת לכל הלשוניות, ולכן הלשונית מסמנת את עצמה ב-sessionStorage
 * (שייך ללשונית אחת בלבד) רק אחרי התחברות אמיתית. ההגנה האמיתית על הנתונים נשארת בשרת.
 */
export function TabGuard({
  loginPath,
  children,
}: {
  loginPath: "/login" | "/admin/login";
  children: React.ReactNode;
}) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let verified = false;
    try {
      verified = sessionStorage.getItem(FLAG) === "1";
    } catch {
      /* אחסון חסום: ממשיכים לבדיקת העוגיה */
    }

    if (!verified && document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE}=`))) {
      document.cookie = `${COOKIE}=; Max-Age=0; Path=/`;
      try {
        sessionStorage.setItem(FLAG, "1");
      } catch {
        /* ignore */
      }
      verified = true;
    }

    if (verified) {
      setOk(true);
      return;
    }
    const next = window.location.pathname + window.location.search;
    window.location.replace(`${loginPath}?reauth=1&next=${encodeURIComponent(next)}`);
  }, [loginPath]);

  return ok ? <>{children}</> : null;
}
