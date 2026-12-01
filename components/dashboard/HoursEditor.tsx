"use client";

import { useState, useTransition } from "react";
import { updateHoursAction } from "@/lib/actions/settings";
import { DAY_LABELS } from "@/lib/labels";
import type { BusinessHours } from "@/lib/types";

export function HoursEditor({ initial }: { initial: BusinessHours[] }) {
  const [rows, setRows] = useState<BusinessHours[]>(() =>
    [0, 1, 2, 3, 4, 5, 6].map(
      (day) =>
        initial.find((h) => h.day === day) ?? {
          day,
          open: "09:00",
          close: "22:00",
          closed: day === 6,
        },
    ),
  );
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function patch(day: number, p: Partial<BusinessHours>) {
    setRows((r) => r.map((h) => (h.day === day ? { ...h, ...p } : h)));
    setMsg(null);
  }

  function save() {
    start(async () => {
      const res = await updateHoursAction(
        rows.map((h) => ({
          day: h.day,
          closed: h.closed,
          open: h.closed ? null : h.open,
          close: h.closed ? null : h.close,
        })),
      );
      setMsg(
        res.ok
          ? { ok: true, text: "שעות הפעילות נשמרו" }
          : { ok: false, text: res.error ?? "השמירה נכשלה" },
      );
    });
  }

  return (
    <div className="hours-editor">
      <table>
        <tbody>
          {rows.map((h) => (
            <tr key={h.day}>
              <th scope="row">{DAY_LABELS[h.day]}</th>
              <td>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={h.closed}
                    onChange={(e) => patch(h.day, { closed: e.target.checked })}
                  />
                  סגור
                </label>
              </td>
              <td>
                <input
                  type="time"
                  aria-label={`שעת פתיחה, יום ${DAY_LABELS[h.day]}`}
                  value={h.open ?? ""}
                  disabled={h.closed}
                  onChange={(e) => patch(h.day, { open: e.target.value })}
                  dir="ltr"
                />
              </td>
              <td>
                <input
                  type="time"
                  aria-label={`שעת סגירה, יום ${DAY_LABELS[h.day]}`}
                  value={h.close ?? ""}
                  disabled={h.closed}
                  onChange={(e) => patch(h.day, { close: e.target.value })}
                  dir="ltr"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {msg && (
        <p
          className={`form-msg ${msg.ok ? "form-msg-ok" : "form-msg-error"}`}
          role={msg.ok ? "status" : "alert"}
        >
          {msg.text}
        </p>
      )}
      <button type="button" className="btn btn-primary" onClick={save} disabled={pending}>
        {pending ? "שומר..." : "שמירת שעות"}
      </button>
    </div>
  );
}
