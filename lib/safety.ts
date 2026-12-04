// Place at: lib/safety.ts
// Suraksha Chakra rule engine – API route aur offline demo dono yahi use karte hain.
import type { Alert, Lang, Medicine } from "./types";

type Sev = "high" | "medium";
type M = Record<Lang, string>;

/* ------------------- Suraksha Chakra: rule-based alerts ------------------- */
// Ye hamare apne verified rules hain – AI ke bharose nahi. Judges ke saamne yahi bharosa dilata hai.

const ANTACID = /antacid|aluminium|aluminum|magnesium|calcium carbonate|digene|gelusil|mucaine/;
const MINERAL = /antacid|aluminium|aluminum|magnesium|calcium|ferrous|iron|zinc|digene|gelusil|mucaine/;
const BINDERS = /floxacin|doxycycline|tetracycline|minocycline/;
const NSAID = /diclofenac|ibuprofen|aceclofenac|naproxen|nimesulide|etoricoxib|piroxicam|ketorolac/;
const THINNER = /warfarin|acenocoumarol|clopidogrel|aspirin|ticagrelor|apixaban|rivaroxaban/;

type RuleBase = { id: string; sev: Sev; icons: string[]; msg: M };
type Rule =
  | (RuleBase & { kind: "single"; a: RegExp })
  | (RuleBase & { kind: "dup"; a: RegExp })
  | (RuleBase & { kind: "pair"; a: RegExp; b: RegExp });

const RULES: Rule[] = [
  {
    id: "azithro_antacid", kind: "pair", a: /azithromycin/, b: ANTACID, sev: "medium", icons: ["⏱️"],
    msg: {
      en: "Do not take {A} and {B} together. Keep a 2-hour gap.",
      hi: "{A} और {B} एक साथ न लें। दोनों के बीच 2 घंटे का अंतर रखें।",
      bh: "{A} आ {B} एक साथे मत खाईं। दूनो के बीच 2 घंटा के अंतर राखीं।",
    },
  },
  {
    id: "mineral_binding", kind: "pair", a: BINDERS, b: MINERAL, sev: "medium", icons: ["⏱️"],
    msg: {
      en: "{B} weakens {A}. Keep at least a 2-3 hour gap (ask your pharmacist for exact timing).",
      hi: "{B} से {A} का असर कम हो जाता है। कम से कम 2-3 घंटे का अंतर रखें (सही समय फार्मासिस्ट से पूछें)।",
      bh: "{B} से {A} के असर कम हो जाला। कम से कम 2-3 घंटा के अंतर राखीं (सही समय फार्मासिस्ट से पूछीं)।",
    },
  },
  {
    id: "levo_mineral", kind: "pair", a: /levothyroxine|thyroxine|thyronorm|eltroxin/, b: MINERAL, sev: "medium", icons: ["⏱️"],
    msg: {
      en: "{B} reduces the effect of {A}. Keep at least a 4-hour gap.",
      hi: "{B} से {A} का असर घटता है। कम से कम 4 घंटे का अंतर रखें।",
      bh: "{B} से {A} के असर घट जाला। कम से कम 4 घंटा के अंतर राखीं।",
    },
  },
  {
    id: "nsaid_thinner", kind: "pair", a: NSAID, b: THINNER, sev: "high", icons: ["🩸"],
    msg: {
      en: "{A} with {B} raises the risk of bleeding. Do not take together without the doctor's advice.",
      hi: "{A} और {B} साथ लेने से खून बहने का खतरा बढ़ता है। डॉक्टर की सलाह के बिना साथ न लें।",
      bh: "{A} आ {B} साथे खइला से खून बहे के खतरा बढ़ जाला। डॉक्टर के सलाह बिना साथे मत खाईं।",
    },
  },
  {
    id: "nsaid_dup", kind: "dup", a: NSAID, sev: "high", icons: ["🛑"],
    msg: {
      en: "{A} and {B} are both pain-killers (NSAID). Together they raise the risk of stomach bleeding. Ask the doctor.",
      hi: "{A} और {B} दोनों दर्द की दवाई (NSAID) हैं। साथ लेने से पेट में घाव/खून का खतरा है। डॉक्टर से पूछें।",
      bh: "{A} आ {B} दूनो दर्द के दवाई (NSAID) बाड़ी सन। साथे खइला से पेट में घाव/खून के खतरा बा। डॉक्टर से पूछीं।",
    },
  },
  {
    id: "paracetamol_dup", kind: "dup", a: /paracetamol|acetaminophen/, sev: "high", icons: ["🛑"],
    msg: {
      en: "{A} and {B} both contain paracetamol. Together they can cross the safe daily limit and harm the liver.",
      hi: "{A} और {B} दोनों में पैरासिटामोल है। साथ लेने से सीमा से ज़्यादा हो सकती है और लिवर को नुकसान हो सकता है।",
      bh: "{A} आ {B} दूनो में पैरासिटामोल बा। साथे खइला से सीमा से जादे हो सकेला आ लिवर के नुकसान हो सकेला।",
    },
  },
  {
    id: "warfarin_interact", kind: "pair", a: /warfarin|acenocoumarol/, b: /metronidazole|tinidazole|ornidazole|fluconazole|trimethoprim|sulfamethoxazole|sulphamethoxazole|co-?trimoxazole/, sev: "high", icons: ["🩸"],
    msg: {
      en: "{A} with {B} can strongly increase the blood-thinning effect and cause bleeding. Do not combine without the doctor's advice; an INR blood test may be needed.",
      hi: "{A} और {B} साथ लेने से खून पतला करने का असर बहुत बढ़ सकता है और खून बहने का खतरा है। डॉक्टर की सलाह के बिना साथ न लें; INR जाँच की ज़रूरत पड़ सकती है।",
      bh: "{A} आ {B} साथे खइला से खून पातर करे के असर बहुत बढ़ सकेला आ खून बहे के खतरा बा। डॉक्टर के सलाह बिना साथे मत खाईं; INR जाँच के जरूरत पड़ सकेला।",
    },
  },
  {
    id: "pde5_nitrate", kind: "pair", a: /sildenafil|tadalafil|vardenafil/, b: /nitrate|nitroglycerin|glyceryl trinitrate|isosorbide|nicorandil/, sev: "high", icons: ["🛑"],
    msg: {
      en: "{A} with {B} can drop blood pressure dangerously. Do not take together. Ask the doctor at once.",
      hi: "{A} और {B} साथ लेने से ब्लड प्रेशर खतरनाक रूप से गिर सकता है। साथ न लें। तुरंत डॉक्टर से पूछें।",
      bh: "{A} आ {B} साथे खइला से ब्लड प्रेशर खतरनाक तरीका से गिर सकेला। साथे मत खाईं। तुरंत डॉक्टर से पूछीं।",
    },
  },
  {
    id: "tramadol_serotonergic", kind: "pair", a: /tramadol/, b: /sertraline|fluoxetine|paroxetine|fluvoxamine|citalopram|escitalopram|venlafaxine|duloxetine/, sev: "high", icons: ["⚠️"],
    msg: {
      en: "{A} with {B} raises the risk of seizures and serotonin syndrome (restlessness, fever, shaking). Ask the doctor before taking them together.",
      hi: "{A} और {B} साथ लेने से दौरे और सेरोटोनिन सिंड्रोम (बेचैनी, बुखार, कंपकंपी) का खतरा बढ़ता है। साथ लेने से पहले डॉक्टर से पूछें।",
      bh: "{A} आ {B} साथे खइला से दौरा आ सेरोटोनिन सिंड्रोम (बेचैनी, बुखार, कँपकँपी) के खतरा बढ़ जाला। साथे खाए से पहिले डॉक्टर से पूछीं।",
    },
  },
  {
    id: "clopidogrel_ppi", kind: "pair", a: /clopidogrel/, b: /omeprazole|esomeprazole/, sev: "medium", icons: ["⚠️"],
    msg: {
      en: "{B} can weaken the effect of {A}. Ask your doctor or pharmacist whether this combination is suitable.",
      hi: "{B} से {A} का असर कम हो सकता है। डॉक्टर या फार्मासिस्ट से पूछें कि यह मेल ठीक है या नहीं।",
      bh: "{B} से {A} के असर कम हो सकेला। डॉक्टर भा फार्मासिस्ट से पूछीं कि ई मेल ठीक बा कि ना।",
    },
  },
  {
    id: "raas_k_sparing", kind: "pair", a: /[a-z]+pril\b|[a-z]+sartan\b/, b: /spironolactone|eplerenone|amiloride|triamterene/, sev: "medium", icons: ["⚠️"],
    msg: {
      en: "{A} with {B} can raise potassium in the blood to a dangerous level. Doctors sometimes combine them with blood tests; do not change anything on your own.",
      hi: "{A} और {B} साथ लेने से खून में पोटैशियम खतरनाक स्तर तक बढ़ सकता है। डॉक्टर कभी-कभी इन्हें खून की जाँच के साथ देते हैं; अपने आप कुछ न बदलें।",
      bh: "{A} आ {B} साथे खइला से खून में पोटैशियम खतरनाक स्तर तक बढ़ सकेला। डॉक्टर कबो-कबो ई दूनो के खून के जाँच के साथे देलन; अपने से कुछ मत बदलीं।",
    },
  },
  {
    id: "alcohol", kind: "single", a: /metronidazole|tinidazole|ornidazole|secnidazole/, sev: "high", icons: ["🍺❌"],
    msg: {
      en: "{A}: alcohol is strictly forbidden during the course and for 3 days after it (vomiting, palpitations).",
      hi: "{A}: दवा के दौरान और उसके 3 दिन बाद तक शराब बिल्कुल मना है (उल्टी, घबराहट हो सकती है)।",
      bh: "{A}: दवाई चलला के दौरान आ ओकरा 3 दिन बाद तक दारू बिल्कुल मना बा (उल्टी, घबराहट हो सकेला)।",
    },
  },
  {
    id: "milk", kind: "single", a: BINDERS, sev: "medium", icons: ["🥛❌"],
    msg: {
      en: "{A}: do not take with milk or curd; it weakens the medicine.",
      hi: "{A}: दूध या दही के साथ न लें, इससे दवा का असर कम होता है।",
      bh: "{A}: दूध भा दही के साथे मत खाईं, एसे दवाई के असर कम हो जाला।",
    },
  },
];

// Number of checks the engine runs (shown in the UI so we never claim "all clear" for a combination we do not know).
export const RULE_COUNT = RULES.length + 1; // +1 = same medicine written twice

const SAME_SALT: M = {
  en: "{A} and {B} contain the same medicine. Taking both doubles the dose. Confirm with the doctor.",
  hi: "{A} और {B} में एक ही दवा है। दोनों लेने से डोज़ दोगुना हो जाएगा। डॉक्टर से पूछें।",
  bh: "{A} आ {B} में एके दवाई बा। दूनो खइला से डोज़ दुगुना हो जाई। डॉक्टर से पूछीं।",
};

export function runSafetyRules(meds: Medicine[], lang: Lang): Alert[] {
  const names = meds.map((m) => m.brandName || m.genericSalt || "?");
  const txt = meds.map((m) => `${m.brandName ?? ""} ${m.genericSalt ?? ""}`.toLowerCase());
  const out: Alert[] = [];
  const seen = new Set<string>();

  const add = (id: string, sev: Sev, icons: string[], msg: M, idx: number[]) => {
    const key = `${id}:${idx.join("-")}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      id, severity: sev, icons,
      medicines: idx.map((i) => names[i]),
      message: msg[lang].replace(/\{A\}/g, names[idx[0]]).replace(/\{B\}/g, names[idx[1]] ?? ""),
    });
  };

  const pairsCovered = new Set<string>();
  for (const r of RULES) {
    const hit = txt.map((t, i) => (r.a.test(t) ? i : -1)).filter((i) => i >= 0);
    if (r.kind === "single") hit.forEach((i) => add(r.id, r.sev, r.icons, r.msg, [i]));
    else if (r.kind === "dup") {
      for (let x = 0; x < hit.length; x++)
        for (let y = x + 1; y < hit.length; y++) {
          add(r.id, r.sev, r.icons, r.msg, [hit[x], hit[y]]);
          pairsCovered.add([hit[x], hit[y]].sort().join("-"));
        }
    } else {
      for (const i of hit) txt.forEach((t, j) => i !== j && r.b.test(t) && add(r.id, r.sev, r.icons, r.msg, [i, j]));
    }
  }

  // Ek hi salt do baar likha ho (alag brand naam se)
  const bySalt = new Map<string, number[]>();
  meds.forEach((m, i) => {
    const k = (m.genericSalt ?? "").toLowerCase().replace(/[^a-z+]/g, "");
    if (k.length > 3) bySalt.set(k, [...(bySalt.get(k) ?? []), i]);
  });
  bySalt.forEach((idx) => {
    if (idx.length >= 2 && !pairsCovered.has(idx.slice(0, 2).sort().join("-")))
      add("same_salt", "high", ["🛑"], SAME_SALT, idx.slice(0, 2));
  });

  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1));
}

