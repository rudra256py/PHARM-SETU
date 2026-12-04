// Place at: lib/config.ts
import type { Lang } from "./types";

export const LANGS: { code: Lang; label: string; speechLang: string }[] = [
  { code: "hi", label: "हिंदी", speechLang: "hi-IN" },
  { code: "bh", label: "भोजपुरी", speechLang: "hi-IN" }, // browser me Bhojpuri voice nahi hoti, Hindi voice use hogi
  { code: "en", label: "Eng", speechLang: "en-IN" },
];

// Bina API key ke chalne wala Google Maps search link.
// Location na mile to "near me" search: Google Maps khud user ki jagah se khojta hai (pehle yahan CUSB Gaya ki fixed location thi, jo baaki sab users ke liye galat thi).
export const janAushadhiMapsUrl = (lat?: number | null, lng?: number | null) =>
  lat != null && lng != null
    ? `https://www.google.com/maps/search/Jan+Aushadhi+Kendra/@${lat},${lng},14z`
    : "https://www.google.com/maps/search/Jan+Aushadhi+Kendra+near+me";

export const COLORS = {
  bg: "#F8FAFC",
  primary: "#0D9488", // Trust Medical Teal
  success: "#16A34A", // Jan-Aushadhi Green
  danger: "#DC2626", // Suraksha Red
  voice: "#EA580C", // Marigold Orange
};
