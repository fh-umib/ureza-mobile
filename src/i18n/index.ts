import { useProfili, type Gjuha } from "@/lib/profili";
import { dataNgaTekst } from "@/lib/vizitat";

import { de } from "./de";
import { en } from "./en";
import { useGjuhaPara } from "./para-hyrjes";
import { sq, type Tekstet } from "./sq";

// The app's language: the one chosen on Profili (the same setting as the reports' language,
// cilesimet.gjuha). Before signing in it is the one chosen on the welcome screen (para-hyrjes.ts),
// which then goes to the account; for anyone who chooses nothing it is Albanian.

const FJALORET: Record<Gjuha, Tekstet> = { sq, de, en };

export type { Tekstet };

export function tekstetPer(gjuha: Gjuha): Tekstet {
  return FJALORET[gjuha] ?? sq;
}

export function useGjuha(): Gjuha {
  const { profili, cilesimet } = useProfili();
  const para = useGjuhaPara();
  return !profili || para.pret ? para.gjuha : cilesimet.gjuha;
}

export function useTekstet(): Tekstet {
  return tekstetPer(useGjuha());
}

// A message of src/lib (written in Albanian) in the app's language, when the translation knows it.
export function gabimi(t: Tekstet, mesazhi: string): string {
  return t.gabimet[mesazhi] ?? mesazhi;
}

// A visit's date ("2026-11-20") in the app's language.
export function dataShkurt(t: Tekstet, tekst: string): string {
  return t.data.shkurt(dataNgaTekst(tekst));
}

export function dataEPlote(t: Tekstet, tekst: string): string {
  return t.data.plote(dataNgaTekst(tekst));
}

// A visit's date with the hour ("20 November, 14:05"), from a server time.
export function dataMeOre(t: Tekstet, iso: string): string {
  const d = new Date(iso);
  const ora = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${t.data.shkurt(d)}, ${ora}`;
}

// "Today", "Tomorrow", "In 3 days" for a visit's day (the same count as ditaRelative in src/lib/puna.ts).
export function ditaRelative(t: Tekstet, data: string, sot: Date = new Date()): string {
  const [v, m, d] = data.split("-").map(Number);
  const diff = Math.round((Date.UTC(v, m - 1, d) - Date.UTC(sot.getFullYear(), sot.getMonth(), sot.getDate())) / 86_400_000);
  if (diff === 0) return t.miku.dita.sot;
  if (diff === 1) return t.miku.dita.neser;
  if (diff === -1) return t.miku.dita.dje;
  return diff > 1 ? t.miku.dita.pas(diff) : t.miku.dita.para(-diff);
}

// The Miku's pay for one visit, in words ("12 € earned", "By the admin's decision").
export function emriIPageses(
  t: Tekstet,
  pagesa: "fituar" | "ne_pritje" | "sipas_vendimit" | "pa_pagese",
  euro: number,
): string {
  return pagesa === "fituar" || pagesa === "ne_pritje" ? t.miku.pagesat[pagesa](euro) : t.miku.pagesat[pagesa];
}
