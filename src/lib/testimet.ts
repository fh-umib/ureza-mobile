import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import type { IconName } from "@/components/UrezaIcon";

import { PA_LIDHJE, lexo, mesazhiIGabimit as ngaServeri } from "./lexo";
import { supabase } from "./supabase";

// The feedback of the people who test the prototype (supabase/testimet.sql, TESTIMET.md), which
// only the admin sees. A tester is named only by a code, U1, U2, …; the feedback text stays as it
// was sent, and the admin follows it with a state and a team note.

export type RoliITestuesit = "klient" | "miku";
export type BurimiIFeedbackut = "email" | "takim" | "mesazh";
export type GjendjaEFeedbackut = "e_re" | "ne_pune" | "e_zgjidhur";

export type Feedbacku = {
  id: string;
  kodi: string; // "U1"
  roli: RoliITestuesit;
  burimi: BurimiIFeedbackut;
  pajisja: string | null;
  teksti: string;
  shenimiEkipit: string | null;
  gjendja: GjendjaEFeedbackut;
  testuarMe: string; // "YYYY-MM-DD"
  krijuarAt: string;
  perditesuarAt: string | null;
};

export type FeedbackIRi = {
  roli: RoliITestuesit;
  burimi: BurimiIFeedbackut;
  pajisja: string | null;
  teksti: string;
  shenimiEkipit: string | null;
};

export const ROLET_E_TESTUESIT: { vlera: RoliITestuesit; emri: string }[] = [
  { vlera: "klient", emri: "Klient" },
  { vlera: "miku", emri: "Miku" },
];

export const BURIMET: { vlera: BurimiIFeedbackut; emri: string }[] = [
  { vlera: "email", emri: "Email" },
  { vlera: "takim", emri: "Takim" },
  { vlera: "mesazh", emri: "Mesazh" },
];

export const GJENDJET: Record<GjendjaEFeedbackut, { emri: string; ikona: IconName; ngjyra: "kujdes" | "petrol" | "ok" }> = {
  e_re: { emri: "E re", ikona: "bell", ngjyra: "kujdes" },
  ne_pune: { emri: "Në punë", ikona: "clock", ngjyra: "petrol" },
  e_zgjidhur: { emri: "E zgjidhur", ikona: "check", ngjyra: "ok" },
};

export const RENDI_I_GJENDJEVE: GjendjaEFeedbackut[] = ["e_re", "ne_pune", "e_zgjidhur"];

export const MUNGON_TESTIMET_SQL = "Feedback-u punon pasi të ekzekutohet supabase/testimet.sql në Supabase.";

export type BurimiITestimeve = "duke_ngarkuar" | "supabase" | "mungon" | "pa_lidhje";

type Rresht = {
  id: string;
  kodi: string;
  roli: RoliITestuesit;
  burimi: BurimiIFeedbackut;
  pajisja: string | null;
  teksti: string;
  shenimi_ekipit: string | null;
  gjendja: GjendjaEFeedbackut;
  testuar_me: string;
  krijuar_at: string;
  perditesuar_at: string | null;
};

const KOLONAT = "id, kodi, roli, burimi, pajisja, teksti, shenimi_ekipit, gjendja, testuar_me, krijuar_at, perditesuar_at";

function ngaRreshti(r: Rresht): Feedbacku {
  return {
    id: r.id,
    kodi: r.kodi,
    roli: r.roli,
    burimi: r.burimi,
    pajisja: r.pajisja,
    teksti: r.teksti,
    shenimiEkipit: r.shenimi_ekipit,
    gjendja: r.gjendja,
    testuarMe: r.testuar_me,
    krijuarAt: r.krijuar_at,
    perditesuarAt: r.perditesuar_at,
  };
}

// "U7" -> 7
const numriIKodit = (kodi: string) => Number(kodi.slice(1)) || 0;

// The code the next tester gets: one more than the largest so far (U1 when there is none).
export function kodiIRadhes(lista: Feedbacku[]): string {
  return `U${lista.reduce((m, f) => Math.max(m, numriIKodit(f.kodi)), 0) + 1}`;
}

// Errors of a write, in words (null when it worked).
function mesazhiIGabimit(kodi: string | undefined, mesazhi: string): string {
  if (kodi === "PGRST205" || kodi === "42P01") return MUNGON_TESTIMET_SQL;
  if (kodi === "42501") return "Vetëm admini e shkruan dhe e ndjek feedback-un.";
  if (kodi === "23505") return "Ky kod u përdor ndërkohë. Rifresko listën dhe provo përsëri.";
  if (kodi === "23514") return "Kontrollo fushat: teksti ka të paktën 10 shkronja, pajisja 2 deri në 60.";
  return ngaServeri({ code: kodi, message: mesazhi });
}

export function useTestimet() {
  const [lista, setLista] = useState<Feedbacku[]>([]);
  const [burimi, setBurimi] = useState<BurimiITestimeve>("duke_ngarkuar");
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    const gj = ++gjenerata.current;
    const r = await lexo<Rresht[]>(supabase.from("testimet").select(KOLONAT).order("krijuar_at", { ascending: false }));
    if (gj !== gjenerata.current) return;
    if (r.tipi === "pa_lidhje") {
      setBurimi((b) => (b === "supabase" ? b : "pa_lidhje")); // keep what is already on screen
      return;
    }
    if (r.tipi === "mungon") {
      setMesazhi(
        r.kodi === "PGRST205" || r.kodi === "42P01" || !r.kodi
          ? MUNGON_TESTIMET_SQL
          : `${MUNGON_TESTIMET_SQL}\nServeri: ${r.mesazhi ?? "pa mesazh"} (${r.kodi})`,
      );
      setBurimi("mungon");
      return;
    }
    setLista(r.data.map(ngaRreshti));
    setMesazhi(null);
    setBurimi("supabase");
  }, []);

  // loads every time the screen is opened
  useFocusEffect(
    useCallback(() => {
      void rifresko();
    }, [rifresko]),
  );

  // Writes a new tester's feedback under the next code. Returns an error message, or null.
  const shto = useCallback(
    async (f: FeedbackIRi): Promise<string | null> => {
      try {
        const { data, error } = await supabase
          .from("testimet")
          .insert({
            kodi: kodiIRadhes(lista),
            roli: f.roli,
            burimi: f.burimi,
            pajisja: f.pajisja,
            teksti: f.teksti,
            shenimi_ekipit: f.shenimiEkipit,
          })
          .select(KOLONAT)
          .single();
        if (error) return mesazhiIGabimit(error.code, error.message);
        setLista((l) => [ngaRreshti(data as Rresht), ...l]);
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [lista],
  );

  // Changes the state and the team note of one feedback (the text itself never changes).
  const ndiq = useCallback(
    async (id: string, ndryshimi: { gjendja: GjendjaEFeedbackut; shenimiEkipit: string | null }): Promise<string | null> => {
      try {
        const { data, error } = await supabase
          .from("testimet")
          .update({ gjendja: ndryshimi.gjendja, shenimi_ekipit: ndryshimi.shenimiEkipit })
          .eq("id", id)
          .select(KOLONAT)
          .single();
        if (error) return mesazhiIGabimit(error.code, error.message);
        const iRi = ngaRreshti(data as Rresht);
        setLista((l) => l.map((x) => (x.id === id ? iRi : x)));
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [],
  );

  return { lista, burimi, mesazhi, rifresko, shto, ndiq };
}
