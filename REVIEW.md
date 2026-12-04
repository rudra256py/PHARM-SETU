[REVIEW.md](https://github.com/user-attachments/files/35867917/REVIEW.md)
# PHARM SETU – code review (13 Nov 2026)

**Scope:** all 50 files read (app, components, lib, scripts, data build; globals.css skimmed for a11y/perf signals).
**Checked by running:** `tsc`, the 3 existing test scripts, a production `next build`, `next start` + curl probes of the API routes, and new tests (`npm test`).
**NOT checked (no keys / no device here):** live Gemini output quality and latency, Google Places, real phones, screen readers, Vercel behaviour.

## 1. What was wrong (and what is now fixed)

| # | Sev | Where | Problem | Status |
|---|-----|-------|---------|--------|
| 1 | HIGH | `api/decode` GET | `?diag=1` was public: anyone could trigger up to ~6 billed Gemini calls per hit and read key details | **Fixed** – needs `DIAG_TOKEN` header |
| 2 | HIGH | `api/decode`, `api/verify` | No rate limit (only `/api/kendra` had one) – anyone can burn your Gemini quota | **Fixed (partly)** – in-memory limiter. On Vercel each instance has its own memory, so add WAF rules / Upstash for real protection |
| 3 | HIGH | `lib/safety.ts` | `m.genericSalt.toLowerCase()` threw when the AI left the salt empty → whole scan returned 500 *after* paying for the AI call (reproduced) | **Fixed** + server now sanitises every AI field |
| 4 | HIGH | `lib/safety.ts`, result page | Only 8 rules, yet UI said "no risky combination found". Reproduced misses: warfarin+metronidazole, sildenafil+nitrate, tramadol+sertraline, clopidogrel+omeprazole; 3 NSAIDs flagged only one pair | **Partly fixed** – 5 rules added, all pairs flagged, message now says "N basic checks… not a complete check". **Needs pharmacist review**; a real interaction database is still required |
| 5 | HIGH | AI prompt / `Medicine.schedule` | Schedule can only express morning/afternoon/night once a day. Weekly (e.g. methotrexate), alternate-day, 4×/day would show as a plain daily schedule | **Mitigated** – prompt forces `needsCheck` + exact written frequency. Proper `frequency` field still to build |
| 6 | HIGH | `/generic` savings | Strip price compared with pack price. Example: ₹150 for a 15-tab brand strip vs 10-tab Jan Aushadhi pack (₹12.47) showed ₹137.53 saving; correct like-for-like is ₹87.53. ~15 % of JA tablet/capsule packs are not 10s | **Fixed** – optional "tablets in your strip" field, brand price scaled to same quantity |
| 7 | HIGH | privacy | Medicine list kept in `localStorage` forever; shared phones are common | **Fixed** – 24 h expiry + "Delete my data" button. **Open:** consent text/privacy policy; check Gemini data-use terms for the tier you use (as far as I know, free-tier inputs may be used by Google to improve products) and India's DPDP Act duties for health data |
| 8 | MED | `app/scan` | ≈2.6 s of artificial waiting on every scan (1.4 s + 0.6 s + 0.6 s) | **Fixed** (now 0.5 s minimum) |
| 9 | MED | `api/decode` | After a slow first pass, "list models" (up to 20 s) could start past the 48 s deadline → exceeds Vercel's 60 s limit | **Fixed** (guard) |
| 10 | MED | `lib/job.ts` | Every language switch re-ran the AI (10–20 s + cost), even switching back | **Fixed** – cached per photo+language for the session |
| 11 | MED | `api/kendra` | Cached the *first* visitor's distances for everyone in that 1 km cell; unbounded cache; spoofable IP (first X-Forwarded-For); "PMBJK" Kendras filtered out | **Fixed** |
| 12 | MED | `lib/config.ts` | Map fallback was hard-coded to CUSB Gaya – wrong for every other user | **Fixed** ("near me" search) |
| 13 | MED | home page, `LangBar`, `CallKendra` | `hidden` file inputs unreachable by keyboard; ARIA tablist with no panels; dialog had no Escape / scroll-lock / focus | **Fixed** |
| 14 | MED | verify page | Wrong or blurry strip could never be removed | **Fixed** |
| 15 | MED | all API routes | Dev-only text shown to visitors ("put a new key in Vercel", upstream error text) | **Fixed** (detail only outside production) |
| 16 | MED | API routes | Image type trusted from the client's label | **Fixed** (magic-byte check) |
| 17 | LOW | `next.config.mjs` | No security headers, `X-Powered-By` on | **Fixed** (CSP still open: needs nonces) |
| 18 | LOW | result page | Matcher ran twice per medicine | **Fixed** |
| 19 | LOW | repo | No lockfile, no `.env.example`, no single test command | **Fixed** (`npm test`) |

### Still open (not changed)
- **Brand prices exist for only 34 of 1,893 Jan Aushadhi codes (~2 %)**, so "you save ₹X" appears for very few medicines. This is the biggest product gap.
- 81 groups of products share one match key; the matcher picks one arbitrarily (should prefer same pack size / cheapest per unit).
- `api/decode` and `lib/gemini.ts` duplicate the same Gemini fallback logic – merge them.
- Server error messages are Roman Hinglish regardless of the chosen language.
- CSS names the font "Mukta" but never loads it (system fonts are used – fine for speed, just remove the name or self-host).
- `trust` claims (WHO-GMP, NABL) and "PMBI list (Aug 2026)" are hard-coded strings – cite source/date from the data build.
- Speech uses `hi-IN` for Bhojpuri, and never checks that a Hindi voice exists on the phone.
- New Hindi/Bhojpuri alert texts need a native speaker + pharmacist to approve.
- Tests are scripts only; add CI (`npm test` on every push).

## 2. Where the time really goes
- Matcher load: ~111 ms in Node for 1,893 rows (parsing), search 0.4 ms per keystroke; data is 260 KB (44 KB gzipped). **Not the bottleneck** (on a low-end phone expect a few times slower – estimate, not measured).
- The real wait is the Gemini call (your UI promises 10–20 s) plus the fake delays removed above.
- Worth trying next (measure before adopting): `ThinkingLevel.LOW` for the first attempt, shorter first timeout with a faster second model, downscale to ~1280 px, pre-parse salts at build time.

## 3. Becoming a Truemeds / Tata 1mg competitor – honest view
They run **licensed pharmacy operations** (stock, pharmacists, delivery, large catalogues, funding). Code optimisation alone will not make PHARM SETU one of them, and a student project should not start selling medicines without the licences. Check current e-pharmacy rules with a lawyer; I have not verified them.

**Where you can win instead (they do not focus here):**
1. **Bhojpuri/Hindi, voice-first prescription understanding** for first-time smartphone users.
2. **Counter verification** – strip vs prescription, expiry, over-MRP check (consumer protection).
3. **Jan Aushadhi first** – the government scheme with the biggest price gap; you already match ~1,900 products.
4. **Low-bandwidth / PWA** (install, offline shell, works on 2G).

**Roadmap**
- *Phase 1 (1–2 wks, trust):* pharmacist review of safety rules; privacy policy + consent; WAF rate limits; CSP; CI; Sentry-type error tracking.
- *Phase 2 (1–2 months, data):* real interaction data; brand→salt→price database from **legal** sources (PMBI list, NPPA ceiling prices – check licence/terms; do not scrape competitor sites); per-unit pricing everywhere; `frequency` field.
- *Phase 3 (3–6 months, reach):* PWA + reminders (WhatsApp/push), family profiles with encrypted history, pharmacist chat, partner-pharmacy / Kendra stock enquiry (WhatsApp enquiry already built) and only then, with licensed partners, ordering.
