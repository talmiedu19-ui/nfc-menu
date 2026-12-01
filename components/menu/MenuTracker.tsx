"use client";

import { useEffect } from "react";
import { trackView } from "@/lib/track-client";

/** רושם צפייה אחת בטעינת התפריט. לא מציג דבר. */
export function MenuTracker({ slug }: { slug: string }) {
  useEffect(() => {
    trackView(slug);
  }, [slug]);
  return null;
}
