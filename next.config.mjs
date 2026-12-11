const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  // מונע הטמעת האתר ב-iframe של אתר אחר (Clickjacking)
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
      ]
    : []),
];

// אזורים פרטיים: לא נשמרים במטמון (כך שכפתור "אחורה" אחרי התנתקות לא חושף נתונים)
// ולא נכנסים לאינדקס של מנועי חיפוש
const privateHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // ברירת המחדל היא 1MB. ב-Vercel התקרה של בקשה היא 4.5MB, והדפדפן מקטין תמונות מראש.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/dashboard/:path*", headers: privateHeaders },
      { source: "/admin/:path*", headers: privateHeaders },
      { source: "/login", headers: privateHeaders },
      { source: "/reset-password", headers: privateHeaders },
    ];
  },
};

export default nextConfig;
