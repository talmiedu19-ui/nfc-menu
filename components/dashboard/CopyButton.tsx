"use client";

import { useState } from "react";

export function CopyButton({ text, label = "העתקת קישור" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2500);
  }

  return (
    <button type="button" className="btn btn-primary" onClick={copy}>
      {state === "copied" ? "הועתק ✓" : state === "failed" ? "ההעתקה נכשלה, אפשר להעתיק ידנית" : label}
    </button>
  );
}
