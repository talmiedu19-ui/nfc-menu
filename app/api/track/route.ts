import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";

const bodySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  source: z.enum(["nfc", "qr", "link"]),
  sessionId: z.string().regex(/^[a-z0-9]{8,40}$/),
  categoryId: z.string().uuid().optional(),
});

/**
 * רישום צפייה בתפריט, ללא עוגיות, ללא IP שנשמר, וללא מידע מזהה.
 * ה-IP משמש רק להגבלת קצב בזיכרון ואינו נכתב לבסיס הנתונים.
 */
export async function POST(request: NextRequest) {
  if (!hasSupabaseEnv()) return new NextResponse(null, { status: 204 });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`track:${ip}`, 120, 60_000).ok) {
    return new NextResponse(null, { status: 429 });
  }

  const service = createServiceClient();
  if (!service) return new NextResponse(null, { status: 204 });

  const { data: business } = await service
    .from("businesses")
    .select("id")
    .eq("slug", parsed.data.slug)
    .eq("status", "active")
    .maybeSingle();
  if (!business) return new NextResponse(null, { status: 204 });

  let categoryId: string | null = null;
  if (parsed.data.categoryId) {
    const { data: cat } = await service
      .from("categories")
      .select("id")
      .eq("id", parsed.data.categoryId)
      .eq("business_id", business.id)
      .maybeSingle();
    categoryId = cat?.id ?? null;
  }

  await service.from("menu_views").insert({
    business_id: business.id,
    source: parsed.data.source,
    session_id: parsed.data.sessionId,
    category_id: categoryId,
  });

  return new NextResponse(null, { status: 204 });
}
