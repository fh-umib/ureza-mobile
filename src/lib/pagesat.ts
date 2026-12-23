import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import type { IconName } from "@/components/UrezaIcon";

import { CMIMI_EURO, PJESA_E_MIKUT, pjesaEMikut } from "./kushtet";
import { PA_LIDHJE, lexo, mesazhiIGabimit } from "./lexo";
import { pagesaEVizites, type Marrje } from "./puna";
import { supabase } from "./supabase";
import type { LlojiVizites, Statusi, VendimiAdminit } from "./vizitat";

// The payments made outside the app, recorded by the admin (supabase/pagesat.sql). In the
// prototype the money moves in cash or by bank; the app only keeps the record: the client paid,
// the Miku received their part, or the client got money back. A record is never changed or
// deleted: a wrong one is cancelled with a reason.

export type LlojiIPageses = "klienti_pagoi" | "miku_u_pagua" | "rimbursim";
export type Menyra = "cash" | "banke" | "tjeter";

export type Pagesa = {
  id: number;
  vizitaId: string | null; // null when the visit's account was deleted (the record stays)
  kontrataNr: number;
  lloji: LlojiIPageses;
  shuma: number;
  menyra: Menyra;
  paguarMe: string; // "YYYY-MM-DD"
  shenimi: string | null;
  regjistruarAt: string;
  anuluarAt: string | null;
  anuluarArsyeja: string | null;
};

// A visit as the admin sees it for paying: only what paying needs, never the property or report.
export type VizitaPerPagese = {
  vizitaId: string;
  kontrataNr: number | null;
  krijuarAt: string;
  lloji: LlojiVizites;
  dataVizites: string;
  statusi: Statusi;
  vendimiAdminit: VendimiAdminit | null;
  shqyrtuarAt: string | null;
  klientiEmri: string | null;
  mikuId: string | null;
  mikuEmri: string | null;
  cmimi: number; // 15 €, the package price, or 20 € urgent (supabase/paketat.sql)
  urgjente: boolean; // the Miku's part is 16 €
};

export const LLOJET_E_PAGESES: Record<LlojiIPageses, { emri: string; ikona: IconName; shumaZakonshme: number }> = {
  klienti_pagoi: { emri: "Klienti pagoi", ikona: "check", shumaZakonshme: CMIMI_EURO },
  miku_u_pagua: { emri: "Miku u pagua", ikona: "star", shumaZakonshme: PJESA_E_MIKUT },
  rimbursim: { emri: "Rimbursim", ikona: "warning", shumaZakonshme: CMIMI_EURO },
};

export const MENYRAT: { vlera: Menyra; emri: string }[] = [
  { vlera: "cash", emri: "Cash" },
  { vlera: "banke", emri: "Bankë" },
  { vlera: "tjeter", emri: "Tjetër" },
];

export const MUNGON_PAGESAT_SQL = "Pagesat punojnë pasi të ekzekutohet supabase/pagesat.sql në Supabase.";

// "12,50 €"
export function euroNeTekst(n: number): string {
  return `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")} €`;
}

// What still has to happen with the money of one visit, for the admin.
//   pret_klientin   the client has not paid yet
//   paguaj_mikun    the Miku's 12 € (16 € urgent) are certain and not handed over
//   sipas_vendimit  the admin's outcome decides the Miku's part (repeat, partial refund, other)
//   rimburso        the admin's outcome gives money back and no refund is recorded yet
//   ne_rregull      nothing left to do
export type HapiIPageses = "pret_klientin" | "paguaj_mikun" | "sipas_vendimit" | "rimburso" | "ne_rregull";

export const HAPAT_E_PAGESES: Record<HapiIPageses, { emri: string; ngjyra: "kujdes" | "petrol" | "gabim" | "ok" }> = {
  pret_klientin: { emri: "Pret pagesën e klientit", ngjyra: "kujdes" },
  paguaj_mikun: { emri: "Paguaj Mikun", ngjyra: "petrol" },
  sipas_vendimit: { emri: "Pjesa e Mikut sipas vendimit", ngjyra: "petrol" },
  rimburso: { emri: "Rimburso klientin", ngjyra: "gabim" },
  ne_rregull: { emri: "Në rregull", ngjyra: "ok" },
};

export type PagesatEVizites = {
  klienti: Pagesa | null;
  miku: Pagesa | null;
  rimbursimi: Pagesa | null;
  hapat: HapiIPageses[]; // empty means "ne_rregull"
};

// The active (not cancelled) records of one visit, and what is left to do.
export function pagesatEVizites(v: VizitaPerPagese, pagesat: Pagesa[]): PagesatEVizites {
  const aktive = pagesat.filter((p) => p.vizitaId === v.vizitaId && p.anuluarAt === null);
  const gjej = (l: LlojiIPageses) => aktive.find((p) => p.lloji === l) ?? null;
  const klienti = gjej("klienti_pagoi");
  const miku = gjej("miku_u_pagua");
  const rimbursimi = gjej("rimbursim");
  const pagesaEMikut = pagesaEVizites(v);
  const kthehen =
    v.statusi === "kundershtuar" &&
    v.shqyrtuarAt !== null &&
    (v.vendimiAdminit === "rimbursim_plote" || v.vendimiAdminit === "rimbursim_pjesshem" || v.vendimiAdminit === "klienti");

  const hapat: HapiIPageses[] = [];
  if (!klienti && !kthehen) hapat.push("pret_klientin");
  if (!miku && pagesaEMikut === "fituar") hapat.push("paguaj_mikun");
  if (!miku && pagesaEMikut === "sipas_vendimit") hapat.push("sipas_vendimit");
  if (klienti && !rimbursimi && kthehen) hapat.push("rimburso");
  return { klienti, miku, rimbursimi, hapat };
}

export type PermbledhjaEPagesave = {
  hyrje: number; // euros the clients paid
  dalje: number; // euros handed to Mikus
  rimbursime: number; // euros given back
  neArke: number; // hyrje - dalje - rimbursime: what Urëza holds
  vizitaTePaguara: number; // visits the client paid for and did not get fully back
  detyrimeMikut: number; // euros still owed to Mikus (approved, not handed over)
  rimbursimeNePritje: number; // visits waiting for a refund
  paPaguar: number; // visits whose client has not paid yet
};

export function permbledhjaEPagesave(vizitat: VizitaPerPagese[], pagesat: Pagesa[]): PermbledhjaEPagesave {
  const aktive = pagesat.filter((p) => p.anuluarAt === null);
  const shuma = (l: LlojiIPageses) => aktive.filter((p) => p.lloji === l).reduce((s, p) => s + p.shuma, 0);
  const hyrje = shuma("klienti_pagoi");
  const dalje = shuma("miku_u_pagua");
  const rimbursime = shuma("rimbursim");
  const p: PermbledhjaEPagesave = {
    hyrje,
    dalje,
    rimbursime,
    neArke: Math.round((hyrje - dalje - rimbursime) * 100) / 100,
    vizitaTePaguara: 0,
    detyrimeMikut: 0,
    rimbursimeNePritje: 0,
    paPaguar: 0,
  };
  for (const v of vizitat) {
    const g = pagesatEVizites(v, aktive);
    if (g.klienti && !(g.rimbursimi && g.rimbursimi.shuma >= g.klienti.shuma)) p.vizitaTePaguara++;
    if (g.hapat.includes("paguaj_mikun")) p.detyrimeMikut += pjesaEMikut(v);
    if (g.hapat.includes("rimburso")) p.rimbursimeNePritje++;
    if (g.hapat.includes("pret_klientin")) p.paPaguar++;
  }
  return p;
}

// The amount the form suggests: the Miku's part, what the client paid for a refund, or the price.
// `cmimi`: the price of this visit (15 €, 10 € a first visit, 14 € / 13 € in a package, 20 € urgent:
// paketat.sql).
export function shumaESugjeruar(lloji: LlojiIPageses, g: PagesatEVizites, cmimi: number = CMIMI_EURO, urgjente = false): number {
  if (lloji === "klienti_pagoi") return cmimi;
  if (lloji === "miku_u_pagua") return pjesaEMikut({ urgjente, cmimi });
  return g.klienti?.shuma ?? cmimi; // rimbursim
}

type RreshtPagese = {
  id: number;
  vizita_id: string | null;
  kontrata_nr: number;
  lloji: LlojiIPageses;
  shuma: number | string;
  menyra: Menyra;
  paguar_me: string;
  shenimi: string | null;
  regjistruar_at: string;
  anuluar_at: string | null;
  anuluar_arsyeja: string | null;
};

const KOLONAT =
  "id, vizita_id, kontrata_nr, lloji, shuma, menyra, paguar_me, shenimi, regjistruar_at, anuluar_at, anuluar_arsyeja";

function ngaRreshti(r: RreshtPagese): Pagesa {
  return {
    id: Number(r.id),
    vizitaId: r.vizita_id,
    kontrataNr: Number(r.kontrata_nr),
    lloji: r.lloji,
    shuma: Number(r.shuma),
    menyra: r.menyra,
    paguarMe: r.paguar_me,
    shenimi: r.shenimi,
    regjistruarAt: r.regjistruar_at,
    anuluarAt: r.anuluar_at,
    anuluarArsyeja: r.anuluar_arsyeja,
  };
}

type RreshtVizite = {
  vizita_id: string;
  kontrata_nr: number | string | null;
  krijuar_at: string;
  lloji: LlojiVizites;
  data_vizites: string;
  statusi: Statusi;
  vendimi_adminit: VendimiAdminit | null;
  shqyrtuar_at: string | null;
  klienti_emri: string | null;
  miku_id: string | null;
  miku_emri: string | null;
  cmimi?: number | string | null; // after pagesat.sql is run again with paketat.sql
  urgjente?: boolean | null;
};

// Errors in words: the SQL file is missing, not an admin, or the server's own message (the
// functions write their rules in Albanian).
function mesazhi(kodi: string | undefined, teksti: string | undefined): string {
  if (kodi === "PGRST202" || kodi === "PGRST205" || kodi === "42P01" || kodi === "42883") return MUNGON_PAGESAT_SQL;
  if (kodi === "42501") return "Vetëm admini i sheh dhe i shënon pagesat.";
  return mesazhiIGabimit({ code: kodi, message: teksti ?? "" });
}

export type BurimiIPagesave = "duke_ngarkuar" | "supabase" | "mungon" | "pa_lidhje";

export type PagesaERe = {
  vizitaId: string;
  lloji: LlojiIPageses;
  shuma: number;
  menyra: Menyra;
  paguarMe: string; // "YYYY-MM-DD"
  shenimi: string | null;
};

// For the admin: the visits to be paid and every record, with writing and cancelling.
export function usePagesatEAdminit(aktiv = true) {
  const [vizitat, setVizitat] = useState<VizitaPerPagese[]>([]);
  const [pagesat, setPagesat] = useState<Pagesa[]>([]);
  const [burimi, setBurimi] = useState<BurimiIPagesave>("duke_ngarkuar");
  const [gabim, setGabim] = useState<string | null>(null);
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    if (!aktiv) return;
    const gj = ++gjenerata.current;
    const [rv, rp] = await Promise.all([
      lexo<RreshtVizite[]>(supabase.rpc("vizitat_per_pagesa")),
      lexo<RreshtPagese[]>(supabase.from("pagesat").select(KOLONAT).order("regjistruar_at", { ascending: false })),
    ]);
    if (gj !== gjenerata.current) return;
    if (rv.tipi === "pa_lidhje" || rp.tipi === "pa_lidhje") {
      setBurimi((b) => (b === "supabase" ? b : "pa_lidhje")); // keep what is already on screen
      return;
    }
    if (rv.tipi === "mungon" || rp.tipi === "mungon") {
      const r = rv.tipi === "mungon" ? rv : rp.tipi === "mungon" ? rp : null;
      setGabim(mesazhi(r?.kodi, r?.mesazhi));
      setBurimi("mungon");
      return;
    }
    setVizitat(
      rv.data.map((r) => ({
        vizitaId: r.vizita_id,
        kontrataNr: r.kontrata_nr === null ? null : Number(r.kontrata_nr),
        krijuarAt: r.krijuar_at,
        lloji: r.lloji,
        dataVizites: r.data_vizites.slice(0, 10),
        statusi: r.statusi,
        vendimiAdminit: r.vendimi_adminit,
        shqyrtuarAt: r.shqyrtuar_at,
        klientiEmri: r.klienti_emri,
        mikuId: r.miku_id,
        mikuEmri: r.miku_emri,
        cmimi: r.cmimi == null ? CMIMI_EURO : Number(r.cmimi),
        urgjente: r.urgjente ?? false,
      })),
    );
    setPagesat(rp.data.map(ngaRreshti));
    setGabim(null);
    setBurimi("supabase");
  }, [aktiv]);

  useFocusEffect(
    useCallback(() => {
      void rifresko();
    }, [rifresko]),
  );

  // Records one payment. Returns an error message, or null when it worked.
  const shenoj = useCallback(
    async (p: PagesaERe): Promise<string | null> => {
      try {
        const { error } = await supabase.rpc("shenoj_pagesen", {
          vid: p.vizitaId,
          lloji: p.lloji,
          shuma: p.shuma,
          menyra: p.menyra,
          paguar_me: p.paguarMe,
          shenimi: p.shenimi,
        });
        if (error) return mesazhi(error.code, error.message);
        await rifresko();
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [rifresko],
  );

  // Cancels a wrong record; it stays in the history with the reason.
  const anulo = useCallback(
    async (id: number, arsyeja: string): Promise<string | null> => {
      try {
        const { error } = await supabase.rpc("anulo_pagesen", { pid: id, arsyeja });
        if (error) return mesazhi(error.code, error.message);
        await rifresko();
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [rifresko],
  );

  return { vizitat, pagesat, burimi, gabim, rifresko, shenoj, anulo };
}

// For a client or a Miku: the records of their own visits that the database shows them (the
// client: their payment and refund; the Miku: their pay). Nothing while pagesat.sql is not run.
export function usePagesatEMia(aktiv = true) {
  const [pagesat, setPagesat] = useState<Pagesa[]>([]);

  const rifresko = useCallback(async () => {
    if (!aktiv) return;
    const r = await lexo<RreshtPagese[]>(supabase.from("pagesat").select(KOLONAT).is("anuluar_at", null));
    if (r.tipi === "ok") setPagesat(r.data.map(ngaRreshti));
  }, [aktiv]);

  useFocusEffect(
    useCallback(() => {
      void rifresko();
    }, [rifresko]),
  );

  return { pagesat, rifresko };
}

// The Miku's received pay by visit, for permbledhjaEPunes() in src/lib/puna.ts.
export function marrjetEMikut(pagesat: Pagesa[]): Map<string, Marrje> {
  const m = new Map<string, Marrje>();
  for (const p of pagesat) {
    if (p.lloji === "miku_u_pagua" && p.anuluarAt === null && p.vizitaId) m.set(p.vizitaId, { shuma: p.shuma, paguarMe: p.paguarMe });
  }
  return m;
}
