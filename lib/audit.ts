import "server-only";
import { createServiceClient } from "./supabase/service";

/**
 * רושם פעולת ניהול ביומן. הכתיבה נעשית עם הרשאת שירות, כי ליומן אין מדיניות
 * הוספה למשתמשים. כשל ביומן לא מפיל את הפעולה עצמה, אך נרשם בלוג השרת.
 */
export async function logAudit(entry: {
  actorId: string;
  businessId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}) {
  const service = createServiceClient();
  if (!service) return;
  const { error } = await service.from("audit_log").insert({
    actor_id: entry.actorId,
    business_id: entry.businessId || null,
    action: entry.action,
    entity: entry.entity ?? null,
    entity_id: entry.entityId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
  if (error) console.error("audit_log insert failed:", error.message);
}
