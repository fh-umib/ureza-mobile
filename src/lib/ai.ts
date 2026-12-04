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

// The report's AI labels in the reader's language (the summary card sits above the Miku's report).
export const AI_ETIKETA: Record<
  Gjuha,
  {
    perkthyer: string;
    permbledhja: string;
    butoni: string;
    origjinali: string;
    shenim: string;
    pershkrimi: string;
    dukeShkruar: string;
    nukUNgarkua: string;
    provo: string;
    provoPerseri: string;
  }
> = {
  sq: {
    perkthyer: "Shkruar me AI",
    permbledhja: "Përmbledhja",
    butoni: "Përmbledhje me AI",
    origjinali: "Origjinali (shqip)",
    shenim: "Shkruar nga AI-ja vetëm nga raporti i Mikut. Raporti i Mikut më poshtë mbetet ai që vlen.",
    pershkrimi: "Një përmbledhje e shkurtër e raportit, e shkruar nga AI-ja.",
    dukeShkruar: "AI po shkruan…",
    nukUNgarkua: "Përmbledhja nuk u ngarkua.",
    provo: "Provo",
    provoPerseri: "Provo përsëri",
  },
  de: {
    perkthyer: "Mit KI übersetzt",
    permbledhja: "Zusammenfassung",
    butoni: "Mit KI zusammenfassen und übersetzen",
    origjinali: "Original (Albanisch)",
    shenim: "Von einer KI nur aus dem Bericht des Miku erstellt. Es gilt der Bericht des Miku unten.",
    pershkrimi: "Eine kurze Zusammenfassung und die Kommentare des Miku in deiner Sprache.",
    dukeShkruar: "Die KI schreibt…",
    nukUNgarkua: "Die Zusammenfassung wurde nicht geladen.",
    provo: "Erneut",
    provoPerseri: "Erneut versuchen",
  },
  en: {
    perkthyer: "Translated with AI",
    permbledhja: "Summary",
    butoni: "Summarise and translate with AI",
    origjinali: "Original (Albanian)",
    shenim: "Written by an AI from the Miku's report only. The Miku's report below is what counts.",
    pershkrimi: "A short summary and the Miku's comments in your language.",
    dukeShkruar: "The AI is writing…",
    nukUNgarkua: "The summary did not load.",
    provo: "Retry",
    provoPerseri: "Try again",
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

// The switch (ai_cilesimet.aktiv, changed only in SQL): off until demo day. While it is off every
// AI part is hidden, unless EXPO_PUBLIC_AI_SHEMBUJ=1 is in your own .env: then the AI parts show
// fixed sample answers, marked as samples, so the screens can be designed without spending money.
export const AI_SHEMBUJ = process.env.EXPO_PUBLIC_AI_SHEMBUJ === "1";

let celesi: { koha: number; aktive: Promise<boolean | null> } | null = null;

// true / false, or null when supabase/ai.sql is not run. Asked again after 5 minutes.
function aiEshteAktive(): Promise<boolean | null> {
  if (celesi && Date.now() - celesi.koha < 5 * 60_000) return celesi.aktive;
  const aktive = lexo<boolean>(supabase.rpc("ai_eshte_aktive")).then((r) => {
    if (r.tipi === "ok") return r.data === true;
    if (r.tipi === "pa_lidhje") celesi = null; // ask again next time
    return r.tipi === "mungon" ? null : false;
  });
  celesi = { koha: Date.now(), aktive };
  return aktive;
}

// The shared part of the three hooks: read the saved answer, ask for a new one on demand.
function useNdihmaAI<T>(
  kyci: string | null,
  eLokale: boolean,
  lexoRuajtur: () => PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>,
  kerko: () => Promise<{ data: T } | { gabim: string }>,
  shembulli: () => T,
) {
  const [gjendja, setGjendja] = useState<{ gjendja: GjendjaAI; vlera: T | null; shembull: boolean }>({
    gjendja: "duke_ngarkuar",
    vlera: null,
    shembull: false,
  });
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const gjenerata = useRef(0);
  const lexoRef = useRef(lexoRuajtur);
  const kerkoRef = useRef(kerko);
  const shembulliRef = useRef(shembulli);
  useEffect(() => {
    lexoRef.current = lexoRuajtur;
    kerkoRef.current = kerko;
    shembulliRef.current = shembulli;
  });

  const [kyciParaprak, setKyciParaprak] = useState(kyci);
  if (kyciParaprak !== kyci) {
    setKyciParaprak(kyci);
    setGjendja({ gjendja: "duke_ngarkuar", vlera: null, shembull: false });
    setGabim(null);
  }

  const rifresko = useCallback(async () => {
    const gj = ++gjenerata.current;
    const aktive = kyci && !eLokale ? await aiEshteAktive() : false;
    if (gj !== gjenerata.current) return;
    if (!kyci || !aktive) {
      // off, a phone-only visit, or ai.sql not run: samples if asked for, otherwise hidden
      setGjendja(kyci && AI_SHEMBUJ ? { gjendja: "bosh", vlera: null, shembull: true } : { gjendja: "mungon", vlera: null, shembull: false });
      return;
    }
    const r = await lexo<T[]>(lexoRef.current());
    if (gj !== gjenerata.current) return;
    if (r.tipi === "pa_lidhje") setGjendja((g) => (g.gjendja === "gati" ? g : { gjendja: "pa_lidhje", vlera: null, shembull: false }));
    else if (r.tipi === "mungon") setGjendja({ gjendja: "mungon", vlera: null, shembull: false });
    else setGjendja({ gjendja: r.data[0] ? "gati" : "bosh", vlera: r.data[0] ?? null, shembull: false });
  }, [kyci, eLokale]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a load: the saved answer arrives after an await
    void rifresko();
  }, [rifresko]);

  const pyet = useCallback(async () => {
    if (!kyci) return;
    setDuke(true);
    setGabim(null);
    if (gjendja.shembull) {
      // a sample: no server, no cost, just a short wait so the loading state can be seen
      await new Promise((r) => setTimeout(r, 800));
      setDuke(false);
      setGjendja({ gjendja: "gati", vlera: shembulliRef.current(), shembull: true });
      return;
    }
    const r = await kerkoRef.current();
    setDuke(false);
    if ("gabim" in r) setGabim(r.gabim);
    else setGjendja({ gjendja: "gati", vlera: r.data, shembull: false });
  }, [kyci, gjendja.shembull]);

  return { gjendja: gjendja.gjendja, vlera: gjendja.vlera, shembull: gjendja.shembull, duke, gabim, pyet, rifresko };
}

const kyciIVizites = (vizitaId: string | undefined, aktiv: boolean) => (aktiv && vizitaId ? vizitaId : null);
// Visits that live only on the phone (demo) never reach the AI.
const eshteLokale = (vizitaId: string | undefined) => vizitaId?.startsWith("lokal-") ?? false;

const PERMBLEDHJA_SHEMBULL: Record<Gjuha, string> = {
  sq: "Shembull: Miku e kontrolloi çdo pikë të listës dhe shënoi gjendjen e saj. Pikat me problem janë përshkruar në komente. Kjo nuk është AI e vërtetë, por si do të duket përmbledhja.",
  de: "Beispiel: Der Miku hat jeden Punkt der Liste geprüft und seinen Zustand notiert. Die Punkte mit Problemen sind in den Kommentaren beschrieben. Dies ist noch keine echte KI, nur eine Vorschau.",
  en: "Sample: the Miku checked every point on the list and noted its state. The points with a problem are described in the comments. This is not real AI yet, only a preview.",
};

// 1 · The report summarised and the Miku's comments translated, in the reader's language.
// pikat: the report's points, used only to build the sample.
export function useRaportiAI(
  vizitaId: string | undefined,
  gjuha: Gjuha,
  pikat: { id: string; koment: string }[] = [],
  aktiv = true,
) {
  const id = kyciIVizites(vizitaId, aktiv);
  return useNdihmaAI<RaportiAI>(
    id ? `${id}:${gjuha}` : null,
    eshteLokale(vizitaId),
    () =>
      supabase
        .from("raportet_ai")
        .select("permbledhja, komentet, shenimi, modeli, krijuar_at")
        .eq("vizita_id", id!)
        .eq("gjuha", gjuha)
        .limit(1),
    () => thirr<RaportiAI>("raporti-ai", { vizitaId: id, gjuha }),
    () => ({
      permbledhja: PERMBLEDHJA_SHEMBULL[gjuha],
      komentet:
        gjuha === "sq"
          ? []
          : pikat.filter((p) => p.koment.trim()).map((p) => ({ id: p.id, teksti: `[${gjuha.toUpperCase()}] ${p.koment.trim()}` })),
      shenimi: "",
      modeli: "shembull",
      krijuar_at: new Date().toISOString(),
    }),
  );
}

// 2 · The client's request as checklist points for the Miku (Albanian).
export function useListaAI(vizitaId: string | undefined, aktiv = true) {
  const id = kyciIVizites(vizitaId, aktiv);
  return useNdihmaAI<ListaAI>(
    id,
    eshteLokale(vizitaId),
    () => supabase.from("listat_ai").select("pikat, jashte, modeli, krijuar_at").eq("vizita_id", id!).limit(1),
    () => thirr<ListaAI>("lista-ai", { vizitaId: id }),
    () => ({
      pikat: ["Fotografo çatinë nga të katër anët", "Shiko bodrumin për lagështi", "Provo a ka rrymë në çdo dhomë"],
      jashte: ["Mos jep ilaçe dhe mos mat tensionin: vizita nuk është mjekësore"],
      modeli: "shembull",
      krijuar_at: new Date().toISOString(),
    }),
  );
}

// 3 · Advice on the Miku's photos before sending (property visits only; never a block).
// rruget: the photos of the visit now, used for the sample.
export function useFototAI(vizitaId: string | undefined, rruget: string[] = [], aktiv = true) {
  const id = kyciIVizites(vizitaId, aktiv);
  return useNdihmaAI<FototAI>(
    id,
    eshteLokale(vizitaId),
    () => supabase.from("fotot_ai").select("fotot, keshillat, krijuar_at").eq("vizita_id", id!).limit(1),
    () => thirr<FototAI>("fotot-ai", { vizitaId: id }),
    () => ({
      fotot: rruget,
      keshillat: {
        permbledhja: "Shembull: shumica e fotove janë të qarta. Nuk shoh ende foto të matësit të rrymës.",
        fotot: rruget.map((_, i) =>
          i % 2 === 0
            ? { nr: i + 1, gjendja: "mire" as const, keshilla: "E qartë, shihet mirë." }
            : { nr: i + 1, gjendja: "keshille" as const, keshilla: "Pak e errët: provo me dritë nga dritarja." },
        ),
        derguar: rruget,
      },
      krijuar_at: new Date().toISOString(),
    }),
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
