import type { IconName } from "@/components/UrezaIcon";

import { PJESA_E_MIKUT } from "./kushtet";
import { dataNeTekst, type Vizita } from "./vizitat";

// The Miku's work, counted from the visits they hold: which phase each visit is in, what it means
// for the Miku's pay, and the totals on Kërkesat. In the prototype the money moves outside the app
// (kushtet.ts, PAGESA_NE_PROTOTIP), so these are the amounts the Miku is owed, not payments made.

// Kërkesat is split into three lists: new requests, the Miku's tasks still to do, and the done ones.
export type FazaEPunes = "te_reja" | "aktive" | "te_kryera";

export function fazaEVizites(v: Vizita): FazaEPunes {
  if (v.statusi === "kerkuar") return "te_reja";
  if (v.statusi === "pranuar" || v.statusi === "vizita") return "aktive";
  return "te_kryera";
}

// What a sent report means for the Miku's pay (art. 7.6–7.8 and 14.5 of the contract):
//   fituar          the report was approved by the client, or by the admin after a dispute
//   ne_pritje       the client has not decided yet, or a dispute waits for the admin
//   sipas_vendimit  the admin chose a repeat, a partial refund or another solution: the amount
//                   follows the admin's note, so the app does not count it
//   pa_pagese       the client gets all the money back
export type GjendjaEPageses = "fituar" | "ne_pritje" | "sipas_vendimit" | "pa_pagese";

export const PAGESAT: Record<GjendjaEPageses, { emri: string; ikona: IconName; ngjyra: "ok" | "kujdes" | "petrol" | "gabim" }> = {
  fituar: { emri: `${PJESA_E_MIKUT} € të fituara`, ikona: "check", ngjyra: "ok" },
  ne_pritje: { emri: `${PJESA_E_MIKUT} € në pritje`, ikona: "clock", ngjyra: "kujdes" },
  sipas_vendimit: { emri: "Sipas vendimit të adminit", ikona: "doc", ngjyra: "petrol" },
  pa_pagese: { emri: "Pa pagesë (rimbursim)", ikona: "warning", ngjyra: "gabim" },
};

// null while the visit has no report yet (new or active).
export function pagesaEVizites(v: Vizita): GjendjaEPageses | null {
  switch (v.statusi) {
    case "miratuar":
      return "fituar";
    case "raporti_gati":
      return "ne_pritje";
    case "kundershtuar":
      if (!v.shqyrtuarAt || !v.vendimiAdminit) return "ne_pritje";
      if (v.vendimiAdminit === "miratim" || v.vendimiAdminit === "miku") return "fituar";
      if (v.vendimiAdminit === "rimbursim_plote" || v.vendimiAdminit === "klienti") return "pa_pagese";
      return "sipas_vendimit";
    default:
      return null;
  }
}

// When the pay became certain: the client's approval, or the admin's decision.
function kurUFitua(v: Vizita): string | null {
  return v.statusi === "miratuar" ? v.vendosurAt : v.shqyrtuarAt;
}

export type StatistikatEPunes = {
  teReja: number;
  aktive: number;
  teKryera: number;
  fituar: number; // euros
  fituarKeteMuaj: number; // euros
  nePritje: number; // euros
  sipasVendimit: number; // visits
  // of the reports the client has decided on: approved by the client without a dispute
  miratuarDrejt: number;
  vendosura: number;
};

// `uid` is the Miku; new requests are the open ones every verified Miku sees.
export function statistikatEPunes(vizitat: Vizita[], uid: string | null, sot: Date = new Date()): StatistikatEPunes {
  const muaji = dataNeTekst(sot).slice(0, 7); // "2026-11"
  const s: StatistikatEPunes = {
    teReja: 0,
    aktive: 0,
    teKryera: 0,
    fituar: 0,
    fituarKeteMuaj: 0,
    nePritje: 0,
    sipasVendimit: 0,
    miratuarDrejt: 0,
    vendosura: 0,
  };
  for (const v of vizitat) {
    const faza = fazaEVizites(v);
    if (faza === "te_reja") {
      s.teReja++;
      continue;
    }
    if (!uid || v.mikuId !== uid) continue;
    if (faza === "aktive") s.aktive++;
    else s.teKryera++;

    if (v.statusi === "miratuar") s.miratuarDrejt++;
    if (v.statusi === "miratuar" || v.statusi === "kundershtuar") s.vendosura++;

    const pagesa = pagesaEVizites(v);
    if (pagesa === "fituar") {
      s.fituar += PJESA_E_MIKUT;
      const kur = kurUFitua(v);
      if (kur && dataNeTekst(new Date(kur)).startsWith(muaji)) s.fituarKeteMuaj += PJESA_E_MIKUT;
    } else if (pagesa === "ne_pritje") s.nePritje += PJESA_E_MIKUT;
    else if (pagesa === "sipas_vendimit") s.sipasVendimit++;
  }
  return s;
}

// "100%" or null when the client has not decided on any report yet.
export function shkallaEMiratimit(s: StatistikatEPunes): string | null {
  return s.vendosura === 0 ? null : `${Math.round((s.miratuarDrejt / s.vendosura) * 100)}%`;
}

// The Miku's next visit to go to: the active task with the earliest day (a visit already started
// comes first, since the Miku is on site).
export function vizitaERadhes(vizitat: Vizita[], uid: string | null): Vizita | null {
  if (!uid) return null;
  const aktive = vizitat.filter((v) => v.mikuId === uid && fazaEVizites(v) === "aktive");
  aktive.sort(
    (a, b) =>
      Number(b.statusi === "vizita") - Number(a.statusi === "vizita") ||
      a.data.localeCompare(b.data) ||
      a.krijuar.localeCompare(b.krijuar),
  );
  return aktive[0] ?? null;
}

// "Sot", "Nesër", "Dje", "Pas 3 ditësh", "Vonë 2 ditë" for a visit day, seen from `sot`.
export function ditaRelative(data: string, sot: Date = new Date()): string {
  const [v, m, d] = data.split("-").map(Number);
  const dita = Date.UTC(v, m - 1, d);
  const sotUtc = Date.UTC(sot.getFullYear(), sot.getMonth(), sot.getDate());
  const diff = Math.round((dita - sotUtc) / 86_400_000);
  if (diff === 0) return "Sot";
  if (diff === 1) return "Nesër";
  if (diff === -1) return "Dje";
  if (diff > 1) return `Pas ${diff} ditësh`;
  return `${-diff} ditë më parë`;
}

// The order of each list on Kërkesat: new requests and active tasks by the nearest day, done
// visits with the latest first.
export function renditSipasFazes(vizitat: Vizita[], faza: FazaEPunes): Vizita[] {
  const lista = [...vizitat];
  if (faza === "te_kryera") return lista.sort((a, b) => b.data.localeCompare(a.data) || b.krijuar.localeCompare(a.krijuar));
  return lista.sort((a, b) => a.data.localeCompare(b.data) || a.krijuar.localeCompare(b.krijuar));
}
