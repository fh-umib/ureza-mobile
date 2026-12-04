import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { gjejQytetin, type Koordinata } from "./gjeo";
import { PA_LIDHJE, lexo } from "./lexo";
import { supabase } from "./supabase";
import { dataNeTekst, type LlojiVizites } from "./vizitat";

// The requests still waiting for a Miku, for the admin (supabase/pritja.sql): only what a
// verified Miku already sees before accepting (the kind, the town as the client wrote it, the day
// asked for, how long it waited), so the team can find a Miku in time. Never the client.

export type KerkesePaMik = {
  vizitaId: string;
  lloji: LlojiVizites;
  vendi: string;
  dataVizites: string; // "YYYY-MM-DD"
  krijuarAt: string;
  oreNePritje: number;
};

// A request is urgent after a day without a Miku, or when the day asked for is two days away
// (or already past).
export const ORE_PA_MIK = 24;
export const DITE_DERI_TE_VIZITA = 2;

export function eshteUrgjente(k: KerkesePaMik, sot: Date = new Date()): boolean {
  const kufiri = new Date(sot);
  kufiri.setDate(kufiri.getDate() + DITE_DERI_TE_VIZITA);
  return k.oreNePritje >= ORE_PA_MIK || k.dataVizites <= dataNeTekst(kufiri);
}

// "3 orë", "1 ditë e 4 orë", "2 ditë"
export function kohaNePritje(ore: number): string {
  const h = Math.floor(ore);
  if (h < 24) return h < 1 ? "më pak se 1 orë" : `${h} orë`;
  const d = Math.floor(h / 24);
  const mbetet = h % 24;
  return `${d} ditë${mbetet ? ` e ${mbetet} orë` : ""}`;
}

// The requests grouped by town for the admin's map: the town's centre (never a property's exact
// position), how many wait there and how many of them are urgent. A town the app does not know
// is listed under `panjohur`, so no request is lost.
export type QytetiMeKerkesa = { qyteti: string; k: Koordinata; kerkesat: KerkesePaMik[]; urgjente: number };

export function kerkesatSipasQytetit(
  lista: KerkesePaMik[],
  sot: Date = new Date(),
): { qytetet: QytetiMeKerkesa[]; panjohur: KerkesePaMik[] } {
  const qytetet = new Map<string, QytetiMeKerkesa>();
  const panjohur: KerkesePaMik[] = [];
  for (const k of lista) {
    const q = gjejQytetin(k.vendi);
    if (!q) {
      panjohur.push(k);
      continue;
    }
    const g = qytetet.get(q.emri) ?? { qyteti: q.emri, k: q.k, kerkesat: [], urgjente: 0 };
    g.kerkesat.push(k);
    if (eshteUrgjente(k, sot)) g.urgjente++;
    qytetet.set(q.emri, g);
  }
  return { qytetet: [...qytetet.values()].sort((a, b) => b.kerkesat.length - a.kerkesat.length), panjohur };
}

export const MUNGON_PRITJA_SQL = "Kërkesat pa Mik shfaqen pasi të ekzekutohet supabase/pritja.sql në Supabase.";

export type BurimiIPritjes = "duke_ngarkuar" | "supabase" | "mungon" | "pa_lidhje";

type Rresht = {
  vizita_id: string;
  lloji: LlojiVizites;
  vendi: string;
  data_vizites: string;
  krijuar_at: string;
  ore_ne_pritje: number | string;
};

export function useKerkesatPaMik(aktiv = true) {
  const [lista, setLista] = useState<KerkesePaMik[]>([]);
  const [burimi, setBurimi] = useState<BurimiIPritjes>("duke_ngarkuar");
  const [gabim, setGabim] = useState<string | null>(null);
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    if (!aktiv) return;
    const gj = ++gjenerata.current;
    const r = await lexo<Rresht[]>(supabase.rpc("kerkesat_pa_mik"));
    if (gj !== gjenerata.current) return;
    if (r.tipi === "pa_lidhje") {
      setBurimi((b) => (b === "supabase" ? b : "pa_lidhje"));
      return;
    }
    if (r.tipi === "mungon") {
      setGabim(
        r.kodi === "42501"
          ? "Vetëm admini i sheh kërkesat pa Mik."
          : r.kodi === "PGRST202" || r.kodi === "42883" || !r.kodi
            ? MUNGON_PRITJA_SQL
            : (r.mesazhi ?? PA_LIDHJE),
      );
      setBurimi("mungon");
      return;
    }
    setLista(
      r.data.map((x) => ({
        vizitaId: x.vizita_id,
        lloji: x.lloji,
        vendi: x.vendi,
        dataVizites: x.data_vizites.slice(0, 10),
        krijuarAt: x.krijuar_at,
        oreNePritje: Number(x.ore_ne_pritje),
      })),
    );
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
