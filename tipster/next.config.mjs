// Sicherheits-Header für alle Seiten. Keine Einbettung in fremde Seiten, kein MIME-Raten, kein Referrer an Dritte.
const headers = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];
const nextConfig = { poweredByHeader: false, async headers() { return [{ source: "/(.*)", headers }]; } };
export default nextConfig;
