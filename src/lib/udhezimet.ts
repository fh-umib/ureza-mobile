import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { PA_LIDHJE, lexo, mesazhiIGabimit } from "./lexo";
import { supabase } from "./supabase";
import { gabimiITelefonit, pastroTelefonin } from "./telefoni";

// The owner's standing instructions for a property (supabase/udhezimet.sql; the idea from the US
// home-watch services): who has the key, whom to call in an emergency, how much the Miku may let
// a tradesperson spend. Written once, read on every visit. They are seen by the same people as the
// exact position: the owner, the Miku of an accepted open visit, the admin on a dispute.
// Never a door code or a password: the sheet says so and warns when it sees one.

export type UdhezimetEPrones = {
  celesi: string; // who has the key, or how the Miku gets in (no codes)
  kontaktiEmri: string; // an emergency contact in Kosovo
  kontaktiTelefoni: string;
  shpenzimiMax: number; // € the Miku may let a tradesperson spend, paid by the owner; 0: ask first
  shenime: string;
  perditesuarAt: string | null;
};

export const UDHEZIMET_BOSH: UdhezimetEPrones = {
  celesi: "",
  kontaktiEmri: "",
  kontaktiTelefoni: "",
  shpenzimiMax: 0,
  shenime: "",
  perditesuarAt: null,
};

// The limits the owner picks from (the server allows 0 to 100 €).
export const KUFIJTE_E_SHPENZIMIT = [0, 20, 50, 100] as const;

export function kaUdhezime(u: UdhezimetEPrones | null): boolean {
  return !!u && (!!u.celesi || !!u.kontaktiEmri || !!u.shenime || u.shpenzimiMax > 0);
}

export function tekstiIShpenzimit(max: number): string {
  return max === 0
    ? "Për çdo shpenzim më pyet mua së pari"
    : `Në urgjencë, Miku mund të thërrasë një mjeshtër deri në ${max} €, që e paguan pronari`;
}

// A soft warning (never a block) when the text looks like a door code, a PIN or a password.
export function duketSiKod(tekst: string): boolean {
  return /\b\d{4,}\b/.test(tekst) || /\b(kodi?|pin|fjalëkalim\w*|password|passwort|code)\b/i.test(tekst);
}

const MUNGON_SQL = "Udhëzimet e pronës kërkojnë supabase/udhezimet.sql në Supabase.";
const KOLONAT = "celesi, kontakti_emri, kontakti_telefoni, shpenzimi_max, shenime, perditesuar_at";

type Rresht = {
  celesi: string | null;
  kontakti_emri: string | null;
  kontakti_telefoni: string | null;
  shpenzimi_max: number;
  shenime: string | null;
  perditesuar_at: string;
};

// Demo properties keep their instructions on the phone, until the app is closed.
const lokale = new Map<string, UdhezimetEPrones>();
const eLokale = (pronaId: string) => pronaId.startsWith("demo-") || pronaId.startsWith("lokal-");

export type GjendjaEUdhezimeve =
  | { burimi: "duke_ngarkuar" }
  | { burimi: "ok"; udhezimet: UdhezimetEPrones | null } // null: none written yet, or not allowed to read
  | { burimi: "mungon" | "pa_lidhje"; mesazh: string };

// Reads the instructions of one property (again each time the screen comes into focus).
export function useUdhezimet(pronaId: string | null): GjendjaEUdhezimeve {
  const [gjendja, setGjendja] = useState<GjendjaEUdhezimeve>({ burimi: "duke_ngarkuar" });

  useFocusEffect(
    useCallback(() => {
      if (!pronaId) return;
      if (eLokale(pronaId)) {
        setGjendja({ burimi: "ok", udhezimet: lokale.get(pronaId) ?? null });
        return;
      }
      let aktiv = true;
      void lexo<Rresht[]>(supabase.from("pronat_udhezimet").select(KOLONAT).eq("prona_id", pronaId).limit(1)).then((r) => {
        if (!aktiv) return;
        if (r.tipi === "pa_lidhje") setGjendja({ burimi: "pa_lidhje", mesazh: PA_LIDHJE });
        else if (r.tipi === "mungon") setGjendja({ burimi: "mungon", mesazh: MUNGON_SQL });
        else setGjendja({ burimi: "ok", udhezimet: r.data[0] ? ngaRreshti(r.data[0]) : null });
      });
      return () => {
        aktiv = false;
      };
    }, [pronaId]),
  );

  return gjendja;
}

function ngaRreshti(r: Rresht): UdhezimetEPrones {
  return {
    celesi: r.celesi ?? "",
    kontaktiEmri: r.kontakti_emri ?? "",
    kontaktiTelefoni: r.kontakti_telefoni ?? "",
    shpenzimiMax: r.shpenzimi_max,
    shenime: r.shenime ?? "",
    perditesuarAt: r.perditesuar_at,
  };
}

// Checks on the phone what the server checks too (vendos_udhezimet()), to say it in words first.
export function gabimiIUdhezimeve(u: UdhezimetEPrones): string | null {
  const c = u.celesi.trim();
  const ke = u.kontaktiEmri.trim();
  const kt = u.kontaktiTelefoni.trim();
  const sh = u.shenime.trim();
  if (c && (c.length < 2 || c.length > 120)) return "Çelësi: 2 deri në 120 shkronja.";
  if (!!ke !== !!kt) return "Për kontaktin e urgjencës shkruaj edhe emrin, edhe telefonin.";
  if (ke && (ke.length < 2 || ke.length > 60)) return "Emri i kontaktit: 2 deri në 60 shkronja.";
  const gabimiNumrit = gabimiITelefonit(kt);
  if (gabimiNumrit) return gabimiNumrit;
  if (sh && (sh.length < 2 || sh.length > 300)) return "Shënimet: 2 deri në 300 shkronja.";
  return null;
}

// Saves (or, when everything is empty, removes) the instructions; returns an error, or null.
export async function vendosUdhezimet(pronaId: string, u: UdhezimetEPrones): Promise<string | null> {
  const gabim = gabimiIUdhezimeve(u);
  if (gabim) return gabim;
  const pastruar: UdhezimetEPrones = {
    celesi: u.celesi.trim(),
    kontaktiEmri: u.kontaktiEmri.trim(),
    kontaktiTelefoni: pastroTelefonin(u.kontaktiTelefoni),
    shpenzimiMax: u.shpenzimiMax,
    shenime: u.shenime.trim(),
    perditesuarAt: new Date().toISOString(),
  };
  if (eLokale(pronaId)) {
    if (kaUdhezime(pastruar)) lokale.set(pronaId, pastruar);
    else lokale.delete(pronaId);
    return null;
  }
  try {
    const { error } = await supabase.rpc("vendos_udhezimet", {
      pid: pronaId,
      celesi: pastruar.celesi,
      kontakti_emri: pastruar.kontaktiEmri,
      kontakti_telefoni: pastruar.kontaktiTelefoni,
      shpenzimi_max: pastruar.shpenzimiMax,
      shenime: pastruar.shenime,
    });
    if (!error) return null;
    if (error.code === "PGRST202" || error.code === "42883") return MUNGON_SQL;
    return mesazhiIGabimit(error);
  } catch {
    return PA_LIDHJE;
  }
}
