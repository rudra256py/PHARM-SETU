// Run: npm run test:safety  - checks the Suraksha Chakra rule engine (incl. the crash that used to happen when the AI returned no salt).
import { runSafetyRules, RULE_COUNT } from "../lib/safety";
import type { Medicine } from "../lib/types";

const med = (brandName: string, genericSalt = brandName): Medicine => ({ brandName, genericSalt, strength: null, form: "tablet", purpose: "", sigOriginal: null, sigExplained: "", schedule: { morning: 1, afternoon: 0, night: 0 }, timing: "any", durationDays: null, foodWarnings: [], speech: "", needsCheck: false });
let fails = 0;
const ids = (ms: Medicine[]) => runSafetyRules(ms, "en").map((a) => a.id + ":" + a.medicines.join("&"));
function expect(name: string, got: string[], want: string[], exact = false) {
  const ok = want.every((w) => got.some((g) => g.startsWith(w))) && (!exact || got.length === want.length);
  if (!ok) fails++;
  console.log(ok ? "PASS" : "FAIL", name.padEnd(48), "->", got.join(" | ") || "(none)");
}

expect("azithromycin + antacid", ids([med("Azithromycin 500"), med("Digene")]), ["azithro_antacid"]);
expect("two NSAIDs", ids([med("Diclofenac 50"), med("Ibuprofen 400")]), ["nsaid_dup"]);
expect("three NSAIDs -> all 3 pairs", ids([med("Diclofenac 50"), med("Ibuprofen 400"), med("Naproxen 250")]).filter((x) => x.startsWith("nsaid_dup")), ["nsaid_dup:Diclofenac 50&Ibuprofen 400", "nsaid_dup:Diclofenac 50&Naproxen 250", "nsaid_dup:Ibuprofen 400&Naproxen 250"], true);
expect("warfarin + metronidazole", ids([med("Warfarin 5"), med("Metronidazole 400")]), ["warfarin_interact"]);
expect("sildenafil + isosorbide", ids([med("Sildenafil 50"), med("Isosorbide mononitrate 20")]), ["pde5_nitrate"]);
expect("tramadol + sertraline", ids([med("Tramadol 50"), med("Sertraline 50")]), ["tramadol_serotonergic"]);
expect("clopidogrel + omeprazole", ids([med("Clopidogrel 75"), med("Omeprazole 20")]), ["clopidogrel_ppi"]);
expect("clopidogrel + pantoprazole -> no alert", ids([med("Clopidogrel 75"), med("Pantoprazole 40")]), [], true);
expect("ramipril + spironolactone", ids([med("Ramipril 5"), med("Spironolactone 25")]), ["raas_k_sparing"]);
expect("amlodipine + metformin -> no alert", ids([med("Amlodipine 5"), med("Metformin 500")]), [], true);

// robustness: the AI may leave fields empty - this must never throw
let crashed = false;
try { runSafetyRules([{ ...med("X"), genericSalt: undefined as unknown as string }, { ...med("Y"), brandName: undefined as unknown as string }], "en"); } catch { crashed = true; }
if (crashed) fails++;
console.log(crashed ? "FAIL" : "PASS", "missing salt/brand does not crash".padEnd(48));
console.log(`\n${RULE_COUNT} rule groups loaded.`, fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
