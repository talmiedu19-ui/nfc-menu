"use client";

import { useActionState, useState } from "react";
import { updateDesignAction } from "@/lib/actions/settings";
import type { FormState } from "@/lib/actions/auth";
import { FormMessage, SubmitButton } from "@/components/admin/Form";

const PRESETS = [
  { name: "זית", primary: "#2f5d3a", secondary: "#c8643b" },
  { name: "כחול ים", primary: "#1f3a5f", secondary: "#e0a030" },
  { name: "בורדו", primary: "#6b1f2a", secondary: "#c9a24a" },
  { name: "פחם", primary: "#26262b", secondary: "#e07a5f" },
  { name: "סגול", primary: "#4a2c6f", secondary: "#e08cae" },
];

export function DesignForm({
  name,
  initialPrimary,
  initialSecondary,
}: {
  name: string;
  initialPrimary: string;
  initialSecondary: string;
}) {
  const [state, action] = useActionState(updateDesignAction, {} as FormState);
  const [primary, setPrimary] = useState(initialPrimary);
  const [secondary, setSecondary] = useState(initialSecondary);

  return (
    <div className="design-grid">
      <form action={action} className="card">
        <div className="presets" role="group" aria-label="ערכות צבע מוכנות">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className="preset"
              onClick={() => {
                setPrimary(p.primary);
                setSecondary(p.secondary);
              }}
            >
              <span className="swatch" style={{ background: p.primary }} />
              <span className="swatch" style={{ background: p.secondary }} />
              {p.name}
            </button>
          ))}
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="primaryColor">צבע ראשי</label>
            <input
              id="primaryColor"
              name="primaryColor"
              type="color"
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="secondaryColor">צבע משני</label>
            <input
              id="secondaryColor"
              name="secondaryColor"
              type="color"
              value={secondary}
              onChange={(e) => setSecondary(e.target.value)}
            />
          </div>
        </div>
        <p className="field-hint">
          כדאי לבחור צבע ראשי כהה מספיק כדי שטקסט לבן יהיה קריא עליו.
        </p>

        <FormMessage state={state} />
        <SubmitButton>שמירת עיצוב</SubmitButton>
      </form>

      <div
        className="design-preview"
        style={{ "--primary": primary, "--secondary": secondary } as React.CSSProperties}
        aria-label="תצוגה מקדימה חיה"
      >
        <div className="menu-cover" style={{ height: 90 }} aria-hidden="true" />
        <div className="design-preview-body">
          <h3 className="menu-title" style={{ fontSize: "1.5rem" }}>
            {name}
          </h3>
          <div className="category-nav" style={{ position: "static" }}>
            <ul>
              <li>
                <button type="button" className="is-active" tabIndex={-1}>
                  ראשונות
                </button>
              </li>
              <li>
                <button type="button" tabIndex={-1}>
                  עיקריות
                </button>
              </li>
            </ul>
          </div>
          <div className="item-card" style={{ animation: "none" }}>
            <div className="item-media">
              <span className="item-placeholder">🍽️</span>
            </div>
            <div className="item-body">
              <div className="item-top">
                <h4 className="item-name">מנה לדוגמה</h4>
                <span className="item-price">₪54</span>
              </div>
              <span className="badge badge-featured">מומלץ</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
