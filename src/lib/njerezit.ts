import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { PA_LIDHJE, lexo } from "./lexo";
import { supabase } from "./supabase";

// The people on the platform, for the admin ("Njerëzit", supabase/njerezit.sql): every client and
// Miku with numbers only (properties, visits, in work, approved, disputed, the Miku's stars, the
// last activity) and whether they asked for their account to be deleted. Never a property's place,
// a report, a photo, a comment, the contract data or a client's phone.

export type Roli = "klient" | "miku";

export type Personi = {
  id: string;
  emri: string;
  roli: Roli;
  krijuarAt: string;
  verifikuarAt: string | null; // a Miku's verification (null for a client)
  fshirjaKerkuarAt: string | null; // asked for the account to be deleted
  pronat: number;
  vizita: number; // a client's requests, or the visits a Miku accepted
  nePune: number; // of those, still open
  miratuar: number;
  kundershtuar: number;
  yjetMesatare: number | null;
  vleresime: number;
  aktivSeFundi: string | null; // the last request, acceptance or report sent
};

// Active: something open now, or something done in the last 30 days.
export const DITE_AKTIV = 30;

export type Gjendja = "ne_pune" | "aktiv" | "pa_filluar" | "joaktiv";

export const GJENDJET: Record<Gjendja, { emri: string; per: Record<Roli, string> }> = {
  ne_pune: { emri: "Në punë", per: { klient: "Ka një vizitë të hapur", miku: "Ka një vizitë për ta bërë" } },
  aktiv: { emri: "Aktiv", per: { klient: "Kërkoi një vizitë së fundi", miku: "Punoi së fundi" } },
  pa_filluar: { emri: "Ende pa filluar", per: { klient: "Ende asnjë kërkesë", miku: "Ende asnjë vizitë" } },
  joaktiv: { emri: "Joaktiv", per: { klient: `Asgjë në ${DITE_AKTIV} ditët e fundit`, miku: `Asgjë në ${DITE_AKTIV} ditët e fundit` } },
};

export function gjendjaEPersonit(p: Personi, sot: Date = new Date()): Gjendja {
  if (p.nePune > 0) return "ne_pune";
  if (!p.aktivSeFundi) return "pa_filluar";
  const ditet = (sot.getTime() - new Date(p.aktivSeFundi).getTime()) / 86_400_000;
  return ditet <= DITE_AKTIV ? "aktiv" : "joaktiv";
}

export function eshteAktiv(p: Personi, sot: Date = new Date()): boolean {
  const g = gjendjaEPersonit(p, sot);
  return g === "ne_pune" || g === "aktiv";
}

// A Miku the team should look at: low stars (at least 2 ratings, below 3.5), or more disputes than
// approvals once they have two. Only a hint for a talk, never an automatic step.
export const YJET_E_ULETA = 3.5;

export function arsyejaEVemendjes(p: Personi): string | null {
  if (p.roli !== "miku") return null;
  if (p.yjetMesatare !== null && p.vleresime >= 2 && p.yjetMesatare < YJET_E_ULETA) {
    return `Yjet mesatare ${p.yjetMesatare.toFixed(1).replace(".", ",")} nga ${p.vleresime} vlerësime`;
  }
  if (p.kundershtuar >= 2 && p.kundershtuar > p.miratuar) {
    return `${p.kundershtuar} raporte të kundërshtuara, ${p.miratuar} të miratuara`;
  }
  return null;
}

// Deletion requests first, then the people in work, the active (latest first), the ones who never
// started (newest first), and the inactive.
const RENDI: Record<Gjendja, number> = { ne_pune: 0, aktiv: 1, pa_filluar: 2, joaktiv: 3 };

export function renditNjerezit(lista: Personi[], sot: Date = new Date()): Personi[] {
  return [...lista].sort((a, b) => {
    if (!!a.fshirjaKerkuarAt !== !!b.fshirjaKerkuarAt) return a.fshirjaKerkuarAt ? -1 : 1;
    const g = RENDI[gjendjaEPersonit(a, sot)] - RENDI[gjendjaEPersonit(b, sot)];
    if (g !== 0) return g;
    return (b.aktivSeFundi ?? b.krijuarAt).localeCompare(a.aktivSeFundi ?? a.krijuarAt);
  });
}

export type PermbledhjaENjerezve = {
  mikut: number;
  mikutAktive: number;
  mikutNePune: number;
  mikutPaVerifikuar: number;
  mikutPerVemendje: number;
  klientet: number;
  klientetAktive: number;
  klientetPaKerkese: number;
  klientetQeKthehen: number; // clients with two requests or more
  fshirje: number; // accounts that asked to be deleted
};

export function permbledhjaENjerezve(lista: Personi[], sot: Date = new Date()): PermbledhjaENjerezve {
  const mikut = lista.filter((p) => p.roli === "miku");
  const klientet = lista.filter((p) => p.roli === "klient");
  return {
    mikut: mikut.length,
    mikutAktive: mikut.filter((p) => eshteAktiv(p, sot)).length,
    mikutNePune: mikut.filter((p) => p.nePune > 0).length,
    mikutPaVerifikuar: mikut.filter((p) => !p.verifikuarAt).length,
    mikutPerVemendje: mikut.filter((p) => arsyejaEVemendjes(p) !== null).length,
    klientet: klientet.length,
    klientetAktive: klientet.filter((p) => eshteAktiv(p, sot)).length,
    klientetPaKerkese: klientet.filter((p) => p.vizita === 0).length,
    klientetQeKthehen: klientet.filter((p) => p.vizita >= 2).length,
    fshirje: lista.filter((p) => p.fshirjaKerkuarAt).length,
  };
}

export const MUNGON_NJEREZIT_SQL = "Lista e njerëzve shfaqet pasi të ekzekutohet supabase/njerezit.sql në Supabase.";

export type BurimiINjerezve = "duke_ngarkuar" | "supabase" | "mungon" | "pa_lidhje";

type Rresht = {
  id: string;
  emri: string;
  roli: Roli;
  krijuar_at: string;
  verifikuar_at: string | null;
  fshirja_kerkuar_at: string | null;
  pronat: number | string;
  vizita: number | string;
  ne_pune: number | string;
  miratuar: number | string;
  kundershtuar: number | string;
  yjet_mesatare: number | string | null;
  vleresime: number | string;
  aktiv_se_fundi: string | null;
};

export function ngaRreshti(r: Rresht): Personi {
  return {
    id: r.id,
    emri: r.emri,
    roli: r.roli,
    krijuarAt: r.krijuar_at,
    verifikuarAt: r.verifikuar_at,
    fshirjaKerkuarAt: r.fshirja_kerkuar_at,
    pronat: Number(r.pronat),
    vizita: Number(r.vizita),
    nePune: Number(r.ne_pune),
    miratuar: Number(r.miratuar),
    kundershtuar: Number(r.kundershtuar),
    yjetMesatare: r.yjet_mesatare === null ? null : Number(r.yjet_mesatare),
    vleresime: Number(r.vleresime),
    aktivSeFundi: r.aktiv_se_fundi,
  };
}

export function useNjerezit(aktiv = true) {
  const [lista, setLista] = useState<Personi[]>([]);
  const [burimi, setBurimi] = useState<BurimiINjerezve>("duke_ngarkuar");
  const [gabim, setGabim] = useState<string | null>(null);
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    if (!aktiv) return;
    const gj = ++gjenerata.current;
    const r = await lexo<Rresht[]>(supabase.rpc("njerezit_per_adminin"));
    if (gj !== gjenerata.current) return;
    if (r.tipi === "pa_lidhje") {
      setBurimi((b) => (b === "supabase" ? b : "pa_lidhje"));
      return;
    }
    if (r.tipi === "mungon") {
      setGabim(
        r.kodi === "42501"
          ? "Vetëm admini e sheh listën e njerëzve."
          : r.kodi === "PGRST202" || r.kodi === "42883" || !r.kodi
            ? MUNGON_NJEREZIT_SQL
            : (r.mesazhi ?? PA_LIDHJE),
      );
      setBurimi("mungon");
      return;
    }
    setLista(r.data.map(ngaRreshti));
    setGabim(null);
    setBurimi("supabase");
  }, [aktiv]);

  useFocusEffect(
    useCallback(() => {
      void rifresko();
    }, [rifresko]),
  );

  return { lista, burimi, gabim, rifresko };
}
