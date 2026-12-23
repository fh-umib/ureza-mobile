import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { PA_LIDHJE, lexo, mesazhiIGabimit } from "./lexo";
import { supabase } from "./supabase";

// The client's rating of the Miku after approving a visit (supabase/vleresimi.sql): 1 to 5 stars
// and an optional short comment, given once. The Miku reads the ratings of their own visits.

export type Vleresimi = {
  vizitaId: string;
  yjet: number; // 1–5
  komenti: string | null;
  krijuarAt: string;
};

export type BurimiIVleresimeve = "duke_ngarkuar" | "supabase" | "mungon" | "pa_lidhje";

export const MUNGON_VLERESIMI_SQL = "Vlerësimet punojnë pasi të ekzekutohet supabase/vleresimi.sql në Supabase.";
export const KOMENTI_MAKS = 300;

export const FJALET_E_YJEVE = ["", "Dobët", "Mjaftueshëm", "Mirë", "Shumë mirë", "Shkëlqyeshëm"];

type Rresht = { vizita_id: string; yjet: number; komenti: string | null; krijuar_at: string };
const KOLONAT = "vizita_id, yjet, komenti, krijuar_at";

const ngaRreshti = (r: Rresht): Vleresimi => ({
  vizitaId: r.vizita_id,
  yjet: r.yjet,
  komenti: r.komenti,
  krijuarAt: r.krijuar_at,
});

// "4,7" (one decimal, Albanian comma), or null without ratings.
export function mesatarja(lista: Vleresimi[]): string | null {
  if (lista.length === 0) return null;
  const m = lista.reduce((s, v) => s + v.yjet, 0) / lista.length;
  return m.toFixed(1).replace(".", ",");
}

function burimiNga(tipi: "mungon" | "pa_lidhje", kodi?: string): BurimiIVleresimeve {
  if (tipi === "pa_lidhje") return "pa_lidhje";
  return kodi === "PGRST205" || kodi === "42P01" || kodi === "42501" || !kodi ? "mungon" : "pa_lidhje";
}

// The Miku's ratings (the database returns only the ones about this Miku), latest first.
export function useVleresimetEMia(aktiv: boolean) {
  const [lista, setLista] = useState<Vleresimi[]>([]);
  const [burimi, setBurimi] = useState<BurimiIVleresimeve>("duke_ngarkuar");
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    if (!aktiv) return;
    const gj = ++gjenerata.current;
    const r = await lexo<Rresht[]>(
      supabase.from("vleresimet").select(KOLONAT).order("krijuar_at", { ascending: false }),
    );
    if (gj !== gjenerata.current) return;
    if (r.tipi !== "ok") {
      setBurimi((b) => (r.tipi === "pa_lidhje" && b === "supabase" ? b : burimiNga(r.tipi, r.tipi === "mungon" ? r.kodi : undefined)));
      return;
    }
    setLista(r.data.map(ngaRreshti));
    setBurimi("supabase");
  }, [aktiv]);

  useFocusEffect(
    useCallback(() => {
      void rifresko();
    }, [rifresko]),
  );

  return { lista, burimi, rifresko };
}

// One visit's rating, for the client who approved it: null until they rate.
export function useVleresimiIVizites(vizitaId: string, aktiv: boolean) {
  const [vleresimi, setVleresimi] = useState<Vleresimi | null>(null);
  const [burimi, setBurimi] = useState<BurimiIVleresimeve>("duke_ngarkuar");

  useEffect(() => {
    if (!aktiv) return;
    let anuluar = false;
    void (async () => {
      const r = await lexo<Rresht[]>(supabase.from("vleresimet").select(KOLONAT).eq("vizita_id", vizitaId).limit(1));
      if (anuluar) return;
      if (r.tipi !== "ok") {
        setBurimi(burimiNga(r.tipi, r.tipi === "mungon" ? r.kodi : undefined));
        return;
      }
      setVleresimi(r.data[0] ? ngaRreshti(r.data[0]) : null);
      setBurimi("supabase");
    })();
    return () => {
      anuluar = true;
    };
  }, [vizitaId, aktiv]);

  // Sends the rating once. Returns an error message, or null when it worked.
  const vlereso = useCallback(
    async (yjet: number, komenti: string): Promise<string | null> => {
      const teksti = komenti.trim();
      try {
        const { data, error } = await supabase.rpc("vlereso_mikun", {
          vid: vizitaId,
          yjet,
          komenti: teksti === "" ? null : teksti,
        });
        if (error) {
          if (error.code === "PGRST202" || error.code === "42883") return MUNGON_VLERESIMI_SQL;
          return mesazhiIGabimit(error);
        }
        setVleresimi({ vizitaId, yjet, komenti: teksti === "" ? null : teksti, krijuarAt: String(data ?? new Date().toISOString()) });
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [vizitaId],
  );

  return { vleresimi, burimi, vlereso };
}
