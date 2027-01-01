import type { IconName } from "@/components/UrezaIcon";

import type { LlojiIPaketes } from "./kushtet";

// Types, labels and date helpers for visits (see src/lib/dhenat.tsx for loading and saving).

export type LlojiVizites = "inspektim" | "kujdes";
export type Statusi = "kerkuar" | "pranuar" | "vizita" | "raporti_gati" | "miratuar" | "kundershtuar";

export type Vizita = {
  id: string;
  pronaId: string;
  lloji: LlojiVizites;
  data: string; // the visit day, "YYYY-MM-DD"
  udhezime: string;
  statusi: Statusi;
  krijuar: string; // ISO timestamp
  // set when a Miku accepts the request
  mikuId: string | null;
  mikuEmri: string | null;
  pranuarAt: string | null; // ISO timestamp
  // set when the Miku starts the visit and when they send the evidence
  filluarAt: string | null;
  derguarAt: string | null;
  // set when the client approves or objects to the report (the reason only when objecting)
  vendosurAt: string | null;
  arsyeja: string | null;
  // set when an admin closes a disputed case: who was right, and the admin's note
  shqyrtuarAt: string | null;
  vendimiAdminit: VendimiAdminit | null;
  shenimiAdminit: string | null;
  // from supabase/kontrata.sql: the contract number, and on a visit to a parent the visited
  // person's own consent, recorded by the Miku on site (null: not asked yet)
  kontrataNr: number | null;
  pelqimiVizituarit: "po" | "jo" | null;
  pelqimiVizituaritAt: string | null;
  // from supabase/paketat.sql: the price of this visit (15 €, or 14 € / 13 € in a package, set by
  // the server) and the package it belongs to (null: a single visit)
  cmimi: number;
  paketaId: string | null;
  paketaLloji: LlojiIPaketes | null;
  urgjente: boolean; // today or tomorrow, 20 € (16 € to the Miku)
};

// The outcomes of a dispute (art. 14.5 of the contract, supabase/kontrata.sql). "klienti" and
// "miku" are the two outcomes of cases closed before the three-party contract.
export type VendimiAdminit =
  | "miratim"
  | "perseritje"
  | "rimbursim_plote"
  | "rimbursim_pjesshem"
  | "tjeter"
  | "klienti"
  | "miku";

export const VENDIMET_E_ADMINIT: Record<VendimiAdminit, { titulli: string; teksti: string }> = {
  miratim: { titulli: "Raporti u miratua", teksti: "Admini gjeti se vizita u krye siç u kërkua." },
  perseritje: { titulli: "Vizita përsëritet falas", teksti: "Miku e bën vizitën përsëri, pa pagesë shtesë." },
  rimbursim_plote: { titulli: "Rimbursim i plotë", teksti: "Klienti i merr të gjitha paratë e vizitës." },
  rimbursim_pjesshem: { titulli: "Rimbursim i pjesshëm", teksti: "Klienti merr mbrapsht një pjesë të pagesës." },
  tjeter: { titulli: "Zgjidhje tjetër", teksti: "Palët u pajtuan për zgjidhjen që përshkruan shënimi." },
  klienti: { titulli: "Kundërshtimi u pranua", teksti: "Admini i dha të drejtë klientit." },
  miku: { titulli: "Raporti qëndron", teksti: "Admini gjeti se vizita u krye siç u kërkua." },
};

// The choices the admin has today (the last two above are only for old cases).
export const ZGJIDHJET_E_ADMINIT: { vlera: VendimiAdminit; nen: string }[] = [
  { vlera: "miratim", nen: "Dëshmitë tregojnë se vizita u krye siç u kërkua." },
  { vlera: "perseritje", nen: "Diçka mungon, por mund të bëhet: Miku e përsërit pa pagesë." },
  { vlera: "rimbursim_plote", nen: "Vizita nuk u krye ose dëshmitë nuk vlejnë." },
  { vlera: "rimbursim_pjesshem", nen: "Vizita u krye vetëm pjesërisht." },
  { vlera: "tjeter", nen: "Palët pajtohen për diçka tjetër; shkruaje te shënimi." },
];

// The client may object within 48 hours of receiving the report (art. 14.2). Returns the last
// moment, or null when the report has no send time (sent before supabase/deshmia.sql).
export function afatiIKundershtimit(derguarAt: string | null, ore: number): Date | null {
  if (!derguarAt) return null;
  return new Date(new Date(derguarAt).getTime() + ore * 3600_000);
}

export const LLOJET_E_VIZITES: { vlera: LlojiVizites; titulli: string; nentitulli: string; icon: IconName }[] = [
  { vlera: "inspektim", titulli: "Inspektim prone", nentitulli: "Çati, ujë, rrymë, siguri", icon: "home" },
  { vlera: "kujdes", titulli: "Vizitë te prindërit", nentitulli: "Jo mjekësore, me pëlqim", icon: "user" },
];

export function titulliIVizites(lloji: LlojiVizites): string {
  return LLOJET_E_VIZITES.find((l) => l.vlera === lloji)?.titulli ?? "Vizitë";
}

// The status chips (colours from the design system) and the four steps shown on Ballina.
export const STATUSET: Record<Statusi, { emri: string; icon: IconName; bg: string; fg: string }> = {
  kerkuar: { emri: "Kërkuar", icon: "clock", bg: "#FFF2DE", fg: "#8A5210" },
  pranuar: { emri: "Pranuar", icon: "check", bg: "#E8F5F3", fg: "#175568" },
  vizita: { emri: "Në vizitë", icon: "pin", bg: "#E8F5F3", fg: "#175568" },
  raporti_gati: { emri: "Raporti gati", icon: "list", bg: "#E8F5F3", fg: "#175568" },
  miratuar: { emri: "Miratuar", icon: "check", bg: "#E4F6EB", fg: "#1E6B3E" },
  kundershtuar: { emri: "Kundërshtuar", icon: "warning", bg: "#FBE9E9", fg: "#9B2C2C" },
};

export const HAPAT = ["Kërkuar", "Pranuar", "Vizita", "Raporti"] as const;

// Index of the step a visit has reached (0 = requested ... 3 = report).
export function hapiIVizites(statusi: Statusi): number {
  switch (statusi) {
    case "kerkuar":
      return 0;
    case "pranuar":
      return 1;
    case "vizita":
      return 2;
    default:
      return 3;
  }
}

export const DITET = ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"];
export const DITET_SHKURT = ["DIE", "HËN", "MAR", "MËR", "ENJ", "PRE", "SHT"];
export const MUAJT = [
  "janar",
  "shkurt",
  "mars",
  "prill",
  "maj",
  "qershor",
  "korrik",
  "gusht",
  "shtator",
  "tetor",
  "nëntor",
  "dhjetor",
];

// "YYYY-MM-DD" for a local date (not UTC, so the day never shifts).
export function dataNeTekst(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dita = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dita}`;
}

export function dataNgaTekst(tekst: string): Date {
  const [v, m, d] = tekst.split("-").map(Number);
  return new Date(v, m - 1, d);
}

// "12 nëntor"
export function dataShkurt(tekst: string): string {
  const d = dataNgaTekst(tekst);
  return `${d.getDate()} ${MUAJT[d.getMonth()]}`;
}

// "e enjte, 20 nëntor 2026"
export function dataEPlote(tekst: string): string {
  const d = dataNgaTekst(tekst);
  return `${DITET[d.getDay()]}, ${d.getDate()} ${MUAJT[d.getMonth()]} ${d.getFullYear()}`;
}

// The next days a visit can be requested for, starting tomorrow.
export function ditetEZgjedhshme(sa = 14): Date[] {
  const sot = new Date();
  return Array.from({ length: sa }, (_, i) => new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() + i + 1));
}

// What the client is told about the visit, by status.
export const TEKSTI_STATUSIT: Record<Statusi, string> = {
  kerkuar: "Kërkesa është dërguar. Pret që një Miku ta pranojë.",
  pranuar: "Një Miku e pranoi kërkesën dhe do të shkojë në datën e caktuar.",
  vizita: "Miku është duke e kryer vizitën.",
  raporti_gati: "Miku e kreu vizitën dhe dërgoi dëshmitë. Lexo raportin dhe vendos.",
  miratuar: "Ti e miratove raportin e kësaj vizite.",
  kundershtuar: "Ti e kundërshtove raportin. Një admin e shqyrton rastin.",
};

// "12 nëntor, 18:40" for an ISO timestamp (local time).
export function dataMeOre(iso: string): string {
  const d = new Date(iso);
  const ora = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${d.getDate()} ${MUAJT[d.getMonth()]}, ${ora}`;
}

// What a Miku is told about a visit they have accepted (the other statuses use the client's text).
export const TEKSTI_STATUSIT_MIKU: Partial<Record<Statusi, string>> = {
  kerkuar: "Kjo kërkesë pret një Miku. Mund ta pranosh.",
  pranuar: "Ti e pranove këtë detyrë. Shko në datën e caktuar dhe fillo vizitën kur të jesh aty.",
  vizita: "Je në terren. Mblidh GPS-in, fotot dhe shënimin zanor, pastaj dërgoji.",
  raporti_gati: "Dëshmitë u dërguan. Klienti po e shqyrton raportin.",
  miratuar: "Klienti e miratoi raportin e kësaj vizite.",
  kundershtuar: "Klienti e kundërshtoi raportin. Një admin e shqyrton rastin.",
};

// "14:32" for an ISO timestamp (local time).
export function oraNeTekst(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// 42 seconds -> "00:42"
export function kohezgjatjaNeTekst(sekonda: number): string {
  const s = Math.max(0, Math.round(sekonda));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// The day the Miku was really at the property ("YYYY-MM-DD"): null while the visit is only asked
// for or accepted. It can be another day than the one the client asked for.
export function ditaEKontrollit(v: Vizita): string | null {
  if (v.statusi === "kerkuar" || v.statusi === "pranuar") return null;
  const koha = v.filluarAt ?? v.derguarAt;
  return koha ? dataNeTekst(new Date(koha)) : v.data;
}

// Days since a property was last checked, up to today (null when nobody has been there yet).
export function ditePara(pronaId: string, vizitat: Vizita[]): number | null {
  const ditet = vizitat.filter((v) => v.pronaId === pronaId).map(ditaEKontrollit).filter((d) => d !== null).sort();
  const eFundit = ditet.at(-1);
  if (!eFundit) return null;
  const sot = dataNgaTekst(dataNeTekst(new Date())).getTime();
  return Math.max(0, Math.round((sot - dataNgaTekst(eFundit).getTime()) / 86_400_000));
}
