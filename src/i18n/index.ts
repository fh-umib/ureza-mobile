import { useProfili, type Gjuha } from "@/lib/profili";
import { dataNgaTekst } from "@/lib/vizitat";

import { de } from "./de";
import { en } from "./en";
import { sq, type Tekstet } from "./sq";

// The app's language: the one chosen on Profili (the same setting as the reports' language,
// cilesimet.gjuha). Before signing in, and for anyone who keeps it, it is Albanian.

const FJALORET: Record<Gjuha, Tekstet> = { sq, de, en };

export type { Tekstet };

export function tekstetPer(gjuha: Gjuha): Tekstet {
  return FJALORET[gjuha] ?? sq;
}

export function useGjuha(): Gjuha {
  return useProfili().cilesimet.gjuha;
}

export function useTekstet(): Tekstet {
  return tekstetPer(useGjuha());
}

// A visit's date ("2026-11-20") in the app's language.
export function dataShkurt(t: Tekstet, tekst: string): string {
  return t.data.shkurt(dataNgaTekst(tekst));
}

export function dataEPlote(t: Tekstet, tekst: string): string {
  return t.data.plote(dataNgaTekst(tekst));
}
