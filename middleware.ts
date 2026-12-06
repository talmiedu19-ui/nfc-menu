import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * מרענן את סשן ההתחברות וחוסם גישה ל-/dashboard ול-/admin למי שלא מחובר.
 * מי שפותח קישור לאזור מוגן בלי להיות מחובר מופנה להתחברות, ואחרי ההזדהות
 * חוזר בדיוק לקישור שניסה לפתוח (פרמטר next, מאומת בשרת).
 * ההרשאה עצמה (עסק או מנהל מערכת) נבדקת בכל עמוד ובכל פעולה, לא כאן.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  const loginPath = isAdminArea ? "/admin/login" : "/login";

  // דף ההתחברות של המנהל פתוח, אחרת אי אפשר להגיע אליו
  if (pathname === "/admin/login") return NextResponse.next();

  if (!url || !anon) {
    const target = request.nextUrl.clone();
    target.pathname = loginPath;
    target.search = "?error=config";
    return NextResponse.redirect(target);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[],
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const target = request.nextUrl.clone();
    target.pathname = loginPath;
    target.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(target);
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
