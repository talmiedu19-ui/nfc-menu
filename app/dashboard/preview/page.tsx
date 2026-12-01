import { headers } from "next/headers";
import QRCode from "qrcode";
import { requireBusiness } from "@/lib/auth";
import { CopyButton } from "@/components/dashboard/CopyButton";

async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function PreviewPage() {
  const { business } = await requireBusiness();
  const origin = await siteOrigin();
  const menuUrl = `${origin}/${business.slug}`;

  // מקור הכניסה נמדד לפי הפרמטר ?s=. ב-QR שמורד מוסיפים s=qr, ובתג NFC מומלץ s=nfc.
  const qrUrl = `${menuUrl}?s=qr`;
  const nfcUrl = `${menuUrl}?s=nfc`;

  const [qrSvg, qrPng] = await Promise.all([
    QRCode.toString(qrUrl, { type: "svg", margin: 2, errorCorrectionLevel: "M" }),
    QRCode.toDataURL(qrUrl, { margin: 2, width: 1024, errorCorrectionLevel: "M" }),
  ]);

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>תצוגה, קישור ו-QR</h1>
      </header>

      <section className="card">
        <h2 className="card-title">הקישור לתפריט</h2>
        <p className="link-box" dir="ltr">
          {menuUrl}
        </p>
        <div className="form-actions">
          <CopyButton text={menuUrl} />
          <a href={`/${business.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost">
            פתיחת התפריט כפי שהלקוח רואה
          </a>
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">תג NFC</h2>
        <p className="muted">
          כותבים לתג את הקישור הבא (אפליקציית NFC Tools או דומה, סוג רשומה URL). הקישור קבוע, ועדכוני תפריט לא
          דורשים לכתוב את התג מחדש. הסיומת <code dir="ltr">?s=nfc</code> מאפשרת למדוד כמה כניסות הגיעו מהתג.
        </p>
        <p className="link-box" dir="ltr">
          {nfcUrl}
        </p>
        <CopyButton text={nfcUrl} label="העתקת קישור ל-NFC" />
      </section>

      <section className="card qr-card">
        <h2 className="card-title">קוד QR</h2>
        <div className="qr-box" dangerouslySetInnerHTML={{ __html: qrSvg }} aria-label="קוד QR לתפריט" role="img" />
        <div className="form-actions">
          <a href={qrPng} download={`qr-${business.slug}.png`} className="btn btn-primary">
            הורדת QR כתמונה (PNG)
          </a>
        </div>
      </section>
    </main>
  );
}
