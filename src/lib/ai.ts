import { FunctionsHttpError } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";

import { PA_LIDHJE, lexo } from "./lexo";
import type { Gjuha } from "./profili";
import { supabase } from "./supabase";

// AI help (supabase/ai.sql and supabase/functions/). The app never holds the Anthropic key: it asks
// an Edge Function, which checks who is asking, keeps to the daily budget (4 € for the whole app)
// and saves the answer. Saved answers are read straight from the tables, so reading costs nothing;
// only the button that asks for a new answer can spend money.
//
// gjendja: "mungon" when ai.sql is not run yet (the AI parts stay hidden), "bosh" when there is no
// answer yet, "gati" when there is one.

export type GjendjaAI = "duke_ngarkuar" | "mungon" | "pa_lidhje" | "bosh" | "gati";

export const AI_ETIKETA: Record<Gjuha, { perkthyer: string; permbledhja: string; butoni: string; origjinali: string; shenim: string }> = {
  sq: {
    perkthyer: "Shkruar me AI",
    permbledhja: "Përmbledhja",
    butoni: "Përmbledhje me AI",
    origjinali: "Origjinali (shqip)",
    shenim: "Shkruar nga AI-ja vetëm nga raporti i Mikut. Raporti i Mikut më lart mbetet ai që vlen.",
  },
  de: {
    perkthyer: "Mit KI übersetzt",
    permbledhja: "Zusammenfassung",
    butoni: "Mit KI zusammenfassen und übersetzen",
    origjinali: "Original (Albanisch)",
    shenim: "Von einer KI nur aus dem Bericht des Miku erstellt. Es gilt der Bericht des Miku oben.",
  },
  en: {
    perkthyer: "Translated with AI",
    permbledhja: "Summary",
    butoni: "Summarise and translate with AI",
    origjinali: "Original (Albanian)",
    shenim: "Written by an AI from the Miku's report only. The Miku's report above is what counts.",
  },
};

export type RaportiAI = {
  permbledhja: string;
  komentet: { id: string; teksti: string }[];
  shenimi: string;
  modeli: string;
  krijuar_at: string;
};

export type ListaAI = { pikat: string[]; jashte: string[]; modeli: string; krijuar_at: string };

export type KeshillaEFotos = { nr: number; gjendja: "mire" | "keshille"; keshilla: string };
export type FototAI = {
  fotot: string[]; // every photo of the visit when it was checked
  keshillat: { permbledhja: string; fotot: KeshillaEFotos[]; derguar: string[] };
  krijuar_at: string;
};

// Calls an Edge Function and returns its answer or a sentence in Albanian.
async function thirr<T>(emri: string, trupi: Record<string, unknown>): Promise<{ data: T } | { gabim: string }> {
  try {
    const { data, error } = await supabase.functions.invoke(emri, { body: trupi });
    if (!error) return { data: data as T };
    if (error instanceof FunctionsHttpError) {
      const pergjigja = error.context as Response;
      try {
        const j = (await pergjigja.json()) as { gabim?: string };
        if (j?.gabim) return { gabim: j.gabim };
      } catch {
        // not our JSON: the function is probably not deployed yet
      }
      if (pergjigja.status === 404) return { gabim: "Ndihma me AI nuk është vendosur ende në server." };
      return { gabim: "AI-ja nuk u përgjigj tani. Provo përsëri pas pak." };
    }
    return { gabim: PA_LIDHJE };
  } catch {
    return { gabim: PA_LIDHJE };
  }
}

// The shared part of the three hooks: read the saved answer, ask for a new one on demand.
function useNdihmaAI<T>(
  celesi: string | null,
  lexoRuajtur: () => PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>,
  kerko: () => Promise<{ data: T } | { gabim: string }>,
) {
  const [gjendja, setGjendja] = useState<{ gjendja: GjendjaAI; vlera: T | null }>({ gjendja: "duke_ngarkuar", vlera: null });
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const gjenerata = useRef(0);
  const lexoRef = useRef(lexoRuajtur);
  const kerkoRef = useRef(kerko);
  useEffect(() => {
    lexoRef.current = lexoRuajtur;
    kerkoRef.current = kerko;
  });

  const [celesiParaprak, setCelesiParaprak] = useState(celesi);
  if (celesiParaprak !== celesi) {
    setCelesiParaprak(celesi);
    setGjendja({ gjendja: "duke_ngarkuar", vlera: null });
    setGabim(null);
  }

  const rifresko = useCallback(async () => {
    if (!celesi) {
      setGjendja({ gjendja: "mungon", vlera: null });
      return;
    }
    const gj = ++gjenerata.current;
    const r = await lexo<T[]>(lexoRef.current());
    if (gj !== gjenerata.current) return;
    if (r.tipi === "pa_lidhje") setGjendja((g) => (g.gjendja === "gati" ? g : { gjendja: "pa_lidhje", vlera: null }));
    else if (r.tipi === "mungon") setGjendja({ gjendja: "mungon", vlera: null });
    else setGjendja(r.data[0] ? { gjendja: "gati", vlera: r.data[0] } : { gjendja: "bosh", vlera: null });
  }, [celesi]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a load: the saved answer arrives after an await
    void rifresko();
  }, [rifresko]);

  const pyet = useCallback(async () => {
    if (!celesi) return;
    setDuke(true);
    setGabim(null);
    const r = await kerkoRef.current();
    setDuke(false);
    if ("gabim" in r) setGabim(r.gabim);
    else setGjendja({ gjendja: "gati", vlera: r.data });
  }, [celesi]);

  return { gjendja: gjendja.gjendja, vlera: gjendja.vlera, duke, gabim, pyet, rifresko };
}

// Visits that live only on the phone (demo) have no AI.
const neServer = (vizitaId: string | undefined, aktiv: boolean) => (aktiv && vizitaId && !vizitaId.startsWith("lokal-") ? vizitaId : null);

// 1 · The report summarised and the Miku's comments translated, in the reader's language.
export function useRaportiAI(vizitaId: string | undefined, gjuha: Gjuha, aktiv = true) {
  const id = neServer(vizitaId, aktiv);
  return useNdihmaAI<RaportiAI>(
    id ? `${id}:${gjuha}` : null,
    () =>
      supabase
        .from("raportet_ai")
        .select("permbledhja, komentet, shenimi, modeli, krijuar_at")
        .eq("vizita_id", id!)
        .eq("gjuha", gjuha)
        .limit(1),
    () => thirr<RaportiAI>("raporti-ai", { vizitaId: id, gjuha }),
  );
}

// 2 · The client's request as checklist points for the Miku (Albanian).
export function useListaAI(vizitaId: string | undefined, aktiv = true) {
  const id = neServer(vizitaId, aktiv);
  return useNdihmaAI<ListaAI>(
    id,
    () => supabase.from("listat_ai").select("pikat, jashte, modeli, krijuar_at").eq("vizita_id", id!).limit(1),
    () => thirr<ListaAI>("lista-ai", { vizitaId: id }),
  );
}

// 3 · Advice on the Miku's photos before sending (property visits only; never a block).
export function useFototAI(vizitaId: string | undefined, aktiv = true) {
  const id = neServer(vizitaId, aktiv);
  return useNdihmaAI<FototAI>(
    id,
    () => supabase.from("fotot_ai").select("fotot, keshillat, krijuar_at").eq("vizita_id", id!).limit(1),
    () => thirr<FototAI>("fotot-ai", { vizitaId: id }),
  );
}

// The advice still fits only if the photos have not changed since.
export function keshillatJaneTeFreskta(f: FototAI, rrugetTani: string[]): boolean {
  if (f.fotot.length !== rrugetTani.length) return false;
  const a = [...f.fotot].sort();
  return [...rrugetTani].sort().every((r, i) => r === a[i]);
}

// For the Admin panel: today's AI spend against the daily limit (numbers only).
export type ShpenzimiAI = { shpenzuarEuro: number; limitiEuro: number; thirrje: number; aktiv: boolean };

export function useShpenzimiAI(aktiv: boolean) {
  const [gjendja, setGjendja] = useState<{ gjendja: GjendjaAI; vlera: ShpenzimiAI | null }>({ gjendja: "duke_ngarkuar", vlera: null });
  const rifresko = useCallback(async () => {
    if (!aktiv) {
      setGjendja({ gjendja: "mungon", vlera: null });
      return;
    }
    const r = await lexo<{ shpenzuar_euro: number | string; limiti_euro: number | string; thirrje: number; aktiv: boolean }[]>(
      supabase.rpc("ai_shpenzimi_sot"),
    );
    if (r.tipi === "pa_lidhje") setGjendja({ gjendja: "pa_lidhje", vlera: null });
    else if (r.tipi === "mungon" || !r.data[0]) setGjendja({ gjendja: "mungon", vlera: null });
    else {
      const x = r.data[0];
      setGjendja({
        gjendja: "gati",
        vlera: { shpenzuarEuro: Number(x.shpenzuar_euro), limitiEuro: Number(x.limiti_euro), thirrje: x.thirrje, aktiv: x.aktiv },
      });
    }
  }, [aktiv]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a load: the numbers arrive after an await
    void rifresko();
  }, [rifresko]);
  return { ...gjendja, rifresko };
}
