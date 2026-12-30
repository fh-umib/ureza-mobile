// The phone number, the same rule in every field that asks for one (Profili, a new Miku, the
// emergency contact of a property). A Kosovo number has 8 digits after +383 (or 9 with the 0 in
// front) and starts with an area or mobile code that exists. Our clients live abroad, so a number
// of another country is fine too, with + and its code. An empty text is fine: the form decides
// whether a number is needed. The database checks only the shape (profili.sql, udhezimet.sql).

const KOSOVE_SHIFRA = 8;
const JASHTE_MIN = 8; // with the country code
const JASHTE_MAX = 15; // the longest phone number there is (ITU E.164)
const SHENJA_MAX = 20; // what both tables accept, spaces included
// mobile 43–49, landline 28, 29, 38, 39
const KODET = /^(4[3-9]|2[89]|3[89])/;

const GABIM_KOSOVE = "Numri i Kosovës: 044 000 000 ose +383 44 000 000. Për shtet tjetër fillo me + dhe kodin e shtetit.";
const GABIM_JASHTE = "Numri nga shteti tjetër ka 8 deri në 15 shifra bashkë me kodin, p.sh. +49 000 0000000.";

const shifrat = (t: string) => t.replace(/\D/g, "");

// Used while typing: only digits, spaces and a + at the start, and no more digits than a real
// number has. What is over the limit is simply not written.
export function kufizoTelefonin(tekst: string): string {
  let t = tekst
    .replace(/\(0\)/g, "") // "+49 (0)170 …" as it is often written
    .replace(/^\s*00/, "+");
  const plus = t.trimStart().startsWith("+");
  t = t.replace(/[^0-9 ]/g, "").replace(/ +/g, " ").trimStart();
  const s = shifrat(t);
  const maks = plus
    ? s.startsWith("383")
      ? 3 + KOSOVE_SHIFRA
      : JASHTE_MAX
    : s.startsWith("0")
      ? 1 + KOSOVE_SHIFRA
      : 3 + KOSOVE_SHIFRA; // 383… written without the +
  let mbetur = maks;
  let dalja = "";
  for (const c of t) {
    if (c !== " " && mbetur-- <= 0) break;
    dalja += c;
  }
  return (plus ? "+" : "") + dalja;
}

// The 8 digits of a Kosovo number, or null when it is not written as one.
function shifratEKosoves(t: string): string | null {
  const s = shifrat(t);
  if (s.startsWith("383") && s.length === 3 + KOSOVE_SHIFRA) return s.slice(3);
  if (!t.startsWith("+") && s.startsWith("0") && s.length === 1 + KOSOVE_SHIFRA) return s.slice(1);
  return null;
}

// The number as it is saved: a Kosovo one always as "+383 44 000 000".
export function pastroTelefonin(tekst: string): string {
  const t = kufizoTelefonin(tekst).trim();
  const k = shifratEKosoves(t);
  if (k) return `+383 ${k.slice(0, 2)} ${k.slice(2, 5)} ${k.slice(5)}`;
  return t.length > SHENJA_MAX ? t.replace(/ /g, "") : t;
}

// An error message, or null when the number is fine (or empty).
export function gabimiITelefonit(tekst: string): string | null {
  const t = kufizoTelefonin(tekst).trim();
  if (t === "") return tekst.trim() === "" ? null : GABIM_KOSOVE;
  const k = shifratEKosoves(t);
  if (k) return KODET.test(k) ? null : GABIM_KOSOVE;
  const s = shifrat(t);
  if (!t.startsWith("+") || s.startsWith("383")) return GABIM_KOSOVE;
  return s.length < JASHTE_MIN || s.startsWith("0") ? GABIM_JASHTE : null;
}
