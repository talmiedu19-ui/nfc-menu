"use client";

/**
 * מזהה סשן אקראי ואנונימי, תקף ליום אחד בדפדפן. נשמר ב-localStorage (לא עוגייה)
 * ומשמש רק לספירת מבקרים ייחודיים ביום. אין בו שום מידע על המשתמש.
 */
function sessionId(): string {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const raw = localStorage.getItem("mv_sid");
    if (raw) {
      const [day, id] = raw.split(":");
      if (day === today && id) return id;
    }
    const id = Array.from(crypto.getRandomValues(new Uint8Array(10)))
      .map((b) => (b % 36).toString(36))
      .join("");
    localStorage.setItem("mv_sid", `${today}:${id}`);
    return id;
  } catch {
    return "anon" + Math.random().toString(36).slice(2, 10);
  }
}

function sourceFromUrl(): "nfc" | "qr" | "link" {
  const s = new URLSearchParams(window.location.search).get("s");
  return s === "nfc" || s === "qr" ? s : "link";
}

export function trackView(slug: string, categoryId?: string) {
  try {
    const body = JSON.stringify({
      slug,
      source: sourceFromUrl(),
      sessionId: sessionId(),
      ...(categoryId ? { categoryId } : {}),
    });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/track", blob)) {
      void fetch("/api/track", { method: "POST", body, keepalive: true });
    }
  } catch {
    // המדידה לא אמורה לפגוע בחוויית התפריט
  }
}
