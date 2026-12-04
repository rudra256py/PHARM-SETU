// Place at: lib/job.ts
// Home -> Scan -> Result: teeno pages ke beech photo aur result yahin se jaate hain (sirf is tab me, sessionStorage).
import { SAMPLES, buildFallback } from "./samples";
import type { DecodeResponse, DecodeSuccess, Lang } from "./types";

export type Mode = "prescription" | "strip";
export type Job = { imageBase64: string; mimeType: string; lang: Lang; mode: Mode; sample: number | null };
export type StoredResult = DecodeSuccess & { offline?: boolean };
export type DecodeOutcome = { ok: true; data: StoredResult } | { ok: false; message: string; detail?: string };

const KJ = "ps_job";
const KR = "ps_result";
const KL = "ps_last";
const LAST_TTL = 24 * 3600_000; // saved medicine list expires after a day: phones in villages are often shared

// small fingerprint of the photo, so the same photo + same language never calls the AI twice
function fingerprint(j: Job): string {
  let h = 5381;
  for (let i = 0; i < j.imageBase64.length; i += 997) h = ((h << 5) + h + j.imageBase64.charCodeAt(i)) | 0;
  return `${j.imageBase64.length}.${(h >>> 0).toString(36)}.${j.mode}`;
}
const cacheKey = (j: Job, lang: Lang) => `ps_rc:${fingerprint(j)}:${lang}`;

const NET_ERR: Record<Lang, string> = {
  hi: "इंटरनेट या सर्वर में दिक्कत है। दोबारा कोशिश करें।",
  bh: "इंटरनेट भा सर्वर में दिक्कत बा। फेर से कोशिश करीं।",
  en: "Internet or server problem. Please try again.",
};

export function saveJob(j: Job) {
  try { sessionStorage.setItem(KJ, JSON.stringify(j)); sessionStorage.removeItem(KR); } catch { /* storage band */ }
}

export function updateJobLang(lang: Lang) {
  try {
    const j = loadJob();
    if (j) sessionStorage.setItem(KJ, JSON.stringify({ ...j, lang }));
  } catch { /* ignore */ }
}

export function loadJob(): Job | null {
  try { const r = sessionStorage.getItem(KJ); return r ? (JSON.parse(r) as Job) : null; } catch { return null; }
}

export function saveResult(r: StoredResult) {
  try {
    sessionStorage.setItem(KR, JSON.stringify(r));
    // /generic (sasti dawai) page isi se parchi ki dawaiyan padhta hai (24 ghante baad apne aap hat jata hai)
    localStorage.setItem(KL, JSON.stringify({ at: Date.now(), m: r.medicines.map((m) => ({ b: m.brandName, s: m.genericSalt, f: m.form, t: m.strength })) }));
  } catch { /* ignore */ }
}

export function loadResult(): StoredResult | null {
  try { const r = sessionStorage.getItem(KR); return r ? (JSON.parse(r) as StoredResult) : null; } catch { return null; }
}

export type LastMed = { b: string; s: string; f?: string; t?: string | null };

/** Medicines of the last scan (for /generic and /verify). Returns [] once they are older than 24 hours. */
export function loadLastMeds(): LastMed[] {
  try {
    const raw = localStorage.getItem(KL);
    if (!raw) return [];
    const j = JSON.parse(raw) as { at?: number; m?: LastMed[] } | LastMed[];
    if (Array.isArray(j) || typeof j?.at !== "number" || !Array.isArray(j.m)) { localStorage.removeItem(KL); return []; } // old format without a date: drop it
    if (Date.now() - j.at > LAST_TTL) { localStorage.removeItem(KL); return []; }
    return j.m;
  } catch { return []; }
}

/** One tap "delete my data": photo, result, cached answers and the saved medicine list. */
export function clearSavedData() {
  try {
    const kill: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); if (k && (k === KJ || k === KR || k.startsWith("ps_rc:"))) kill.push(k); }
    kill.forEach((k) => sessionStorage.removeItem(k));
    localStorage.removeItem(KL);
  } catch { /* ignore */ }
}

// Photo ko AI se padhwata hai. Demo parchi ke liye AI fail ho to offline jawab turant mil jata hai.
export async function decodeJob(job: Job): Promise<DecodeOutcome> {
  const fallback = (): DecodeOutcome | null => {
    const fb = job.sample !== null ? buildFallback(SAMPLES[job.sample].id, job.lang) : null;
    return fb ? { ok: true, data: { ...fb, offline: true } } : null;
  };
  try {
    if (job.sample === null) { // language switch back and forth must not cost another 10-20 s AI call
      const hit = sessionStorage.getItem(cacheKey(job, job.lang));
      if (hit) return { ok: true, data: JSON.parse(hit) as StoredResult };
    }
  } catch { /* cache is optional */ }
  try {
    const res = await fetch("/api/decode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: job.imageBase64, mimeType: job.mimeType, lang: job.lang, mode: job.mode }),
    });
    const json = (await res.json()) as DecodeResponse & { detail?: string };
    if (json.ok) {
      try { if (job.sample === null) sessionStorage.setItem(cacheKey(job, job.lang), JSON.stringify(json)); } catch { /* storage full: fine */ }
      return { ok: true, data: json };
    }
    return fallback() ?? { ok: false, message: json.message, detail: json.detail };
  } catch {
    return fallback() ?? { ok: false, message: NET_ERR[job.lang] };
  }
}
