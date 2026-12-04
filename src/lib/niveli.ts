import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { lexo } from "./lexo";
import { NIVELET, niveliIMikut, type NiveliIMikut } from "./puna";
import { supabase } from "./supabase";

// The Miku's level as the client sees it (supabase/niveli.sql): the same rules as the Miku's own
// work page (niveliIMikut()), from four numbers only.

export type NiveliPerKlientin = {
  niveli: NiveliIMikut;
  emri: string; // "Miku i besuar"
  miratuara: number;
  yjet: number | null;
  vleresime: number;
};

type Rresht = { miratuara: number; humbura: number; yjet: number | string | null; vleresime: number };

export function niveliNgaNumrat(r: Rresht): NiveliPerKlientin {
  const yjet = r.yjet === null ? null : Number(r.yjet);
  const { niveli } = niveliIMikut(r.miratuara, yjet, r.humbura);
  return { niveli, emri: NIVELET[niveli].emri, miratuara: r.miratuara, yjet, vleresime: r.vleresime };
}

// "Miku i besuar · 4,8 ★ (12) · 9 vizita"
export function niveliNeTekst(n: NiveliPerKlientin): string {
  const yjet = n.yjet !== null && n.vleresime > 0 ? ` · ${n.yjet.toFixed(1).replace(".", ",")} ★ (${n.vleresime})` : "";
  return `${n.emri}${yjet} · ${n.miratuara} ${n.miratuara === 1 ? "vizitë" : "vizita"}`;
}

// Null while loading, without a Miku, or when the SQL file was not run (the card then shows
// nothing more than before).
export function useNiveliIMikut(mikuId: string | null): NiveliPerKlientin | null {
  const [gjendja, setGjendja] = useState<{ mikuId: string | null; niveli: NiveliPerKlientin | null }>({
    mikuId: null,
    niveli: null,
  });

  useFocusEffect(
    useCallback(() => {
      if (!mikuId) return;
      let aktiv = true;
      void lexo<Rresht[]>(supabase.rpc("niveli_i_mikut", { mid: mikuId })).then((r) => {
        if (!aktiv || r.tipi !== "ok" || !r.data[0]) return;
        setGjendja({ mikuId, niveli: niveliNgaNumrat(r.data[0]) });
      });
      return () => {
        aktiv = false;
      };
    }, [mikuId]),
  );

  return gjendja.mikuId === mikuId ? gjendja.niveli : null;
}
