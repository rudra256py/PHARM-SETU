// Security headers for every page. (A strict Content-Security-Policy is the next step: it needs nonces for Next.js inline scripts.)
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // the app itself needs camera (photo), microphone (voice search) and location (nearest Kendra); nothing else
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] }, // never let a CDN or browser keep a prescription answer
    ];
  },
};
export default nextConfig;
