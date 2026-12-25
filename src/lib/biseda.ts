import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { lexo } from "./lexo";
import { useProfili } from "./profili";
import { supabase } from "./supabase";
import { duketSiKod } from "./udhezimet";
import type { Vizita } from "./vizitat";

// The chat of one visit, between its client and its Miku (supabase/biseda.sql). The server decides
// who reads it and when it is open: from the Miku's yes until 48 hours after the approval, or until
// the admin closes a disputed case. Only text; a message is never changed or deleted from the app.

export const MESAZHI_MAX = 500;

export type Ana = "klient" | "miku";
export type Mesazhi = { id: string; nga: Ana; teksti: string; krijuarAt: string; lexuarAt: string | null };

// Which visits have a chat for this reader: every accepted visit, and for an admin only a disputed one.
export function kaBisede(vizita: Vizita, eAdmin: boolean): boolean {
  if (!vizita.mikuId || vizita.statusi === "kerkuar") return false;
  return !eAdmin || vizita.statusi === "kundershtuar";
}

// Can a message still be sent? The same rule as biseda_e_hapur() in supabase/biseda.sql, so the card
// on the visit says it before the chat is opened. The server still decides.
export function bisedaEHapur(vizita: Vizita): boolean {
  if (vizita.statusi === "kundershtuar") return !vizita.shqyrtuarAt;
  if (vizita.statusi !== "miratuar" || !vizita.vendosurAt) return true;
  return Date.now() - new Date(vizita.vendosurAt).getTime() < 48 * 60 * 60 * 1000;
}

// A soft warning (never a block) when the text looks like a door code, a password or a phone number.
export function duketSekret(tekst: string): boolean {
  const telefon = /(?:\+|\b00|\b0)\d(?:[\s/-]?\d){6,}/.test(tekst);
  return telefon || /\b(kod\w*|fjalëkalim\w*)\b/i.test(tekst) || duketSiKod(tekst.replace(/\b20\d\d\b/g, ""));
}

type Rresht = { id: string; nga: Ana; teksti: string; krijuar_at: string; lexuar_at: string | null };
type RreshtGjendje = { hapur: boolean; mbyllet_at: string | null };

export type GjendjaEBisedes = {
  burimi: "duke_ngarkuar" | "ok" | "mungon" | "pa_lidhje"; // mungon: supabase/biseda.sql not run yet
  mesazhet: Mesazhi[]; // newest first
  hapur: boolean;
  mbylletAt: string | null; // after an approval: when it closes
};

export type GabimiIDergimit = "gjatesia" | "mbyllur" | "shume" | "pa_lidhje" | "tjeter";

const RIFRESKIMI_MS = 15_000; // only while Realtime is not connected

// The messages of one visit, live while the screen is open. Opening the chat marks the other side's
// messages as read (the server ignores this for an admin).
export function useBiseda(vizitaId: string | null) {
  const [gjendja, setGjendja] = useState<GjendjaEBisedes>({
    burimi: "duke_ngarkuar",
    mesazhet: [],
    hapur: false,
    mbylletAt: null,
  });
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    if (!vizitaId) return;
    const gj = ++gjenerata.current;
    const [m, g] = await Promise.all([
      lexo<Rresht[]>(
        supabase
          .from("mesazhet")
          .select("id, nga, teksti, krijuar_at, lexuar_at")
          .eq("vizita_id", vizitaId)
          .order("krijuar_at", { ascending: false })
          .limit(300),
      ),
      lexo<RreshtGjendje[]>(supabase.rpc("gjendja_e_bisedes", { vid: vizitaId })),
    ]);
    if (gj !== gjenerata.current) return;
    if (m.tipi === "pa_lidhje" || g.tipi === "pa_lidhje") {
      // keep the messages that are already on screen
      setGjendja((x) => (x.burimi === "ok" ? x : { ...x, burimi: "pa_lidhje" }));
      return;
    }
    if (m.tipi === "mungon" || g.tipi === "mungon") {
      setGjendja((x) => ({ ...x, burimi: "mungon" }));
      return;
    }
    setGjendja({
      burimi: "ok",
      mesazhet: m.data.map((r) => ({ id: r.id, nga: r.nga, teksti: r.teksti, krijuarAt: r.krijuar_at, lexuarAt: r.lexuar_at })),
      hapur: g.data[0]?.hapur ?? false,
      mbylletAt: g.data[0]?.mbyllet_at ?? null,
    });
    // only when somebody can see them: a chat left open on a locked phone must not say "read"
    if (AppState.currentState !== "background" && m.data.some((r) => r.lexuar_at === null)) {
      void lexo(supabase.rpc("sheno_mesazhet_e_lexuara", { vid: vizitaId }));
    }
  }, [vizitaId]);

  useFocusEffect(
    useCallback(() => {
      if (!vizitaId) return;
      let live = false;
      void rifresko();
      const kanali = supabase
        .channel(`biseda-${vizitaId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "mesazhet", filter: `vizita_id=eq.${vizitaId}` }, () => {
          void rifresko();
        })
        .subscribe((statusi) => {
          live = statusi === "SUBSCRIBED";
          if (live) void rifresko(); // whatever arrived while connecting
        });
      const ora = setInterval(() => {
        if (!live && AppState.currentState !== "background") void rifresko();
      }, RIFRESKIMI_MS);
      const kthimi = AppState.addEventListener("change", (s) => {
        if (s === "active") void rifresko();
      });
      return () => {
        clearInterval(ora);
        kthimi.remove();
        void supabase.removeChannel(kanali);
      };
    }, [vizitaId, rifresko]),
  );

  // Sends one message; returns what went wrong, or null.
  const dergo = useCallback(
    async (teksti: string): Promise<GabimiIDergimit | null> => {
      const t = teksti.trim();
      if (!vizitaId || t.length === 0 || t.length > MESAZHI_MAX) return "gjatesia";
      try {
        const { error } = await supabase.rpc("dergo_mesazhin", { vid: vizitaId, teksti: t });
        if (error) {
          if (!error.code) return "pa_lidhje";
          if (error.code === "55000") {
            void rifresko(); // the chat closed while the screen was open
            return "mbyllur";
          }
          return error.code === "54000" ? "shume" : error.code === "22023" ? "gjatesia" : "tjeter";
        }
      } catch {
        return "pa_lidhje";
      }
      await rifresko();
      return null;
    },
    [vizitaId, rifresko],
  );

  return { ...gjendja, dergo, rifresko };
}

const PALEXUARA_MS = 30_000;

export type MesazhiIFundit = { nga: Ana; teksti: string; krijuarAt: string };

// The last message of each visit, for the list on the Biseda tab. Read again on focus and every
// 30 seconds while the tab is open.
export function useMesazhetEFundit() {
  const [gjendja, setGjendja] = useState<{ burimi: GjendjaEBisedes["burimi"]; eFundit: Map<string, MesazhiIFundit> }>({
    burimi: "duke_ngarkuar",
    eFundit: new Map(),
  });
  const gjenerata = useRef(0);

  const rifresko = useCallback(async () => {
    const gj = ++gjenerata.current;
    const r = await lexo<{ vizita_id: string; nga: Ana; teksti: string; krijuar_at: string }[]>(
      supabase
        .from("mesazhet")
        .select("vizita_id, nga, teksti, krijuar_at")
        .order("krijuar_at", { ascending: false })
        .limit(500),
    );
    if (gj !== gjenerata.current) return;
    if (r.tipi !== "ok") {
      // without a connection, the list already on screen stays
      setGjendja((x) => (x.burimi === "ok" && r.tipi === "pa_lidhje" ? x : { ...x, burimi: r.tipi }));
      return;
    }
    const m = new Map<string, MesazhiIFundit>();
    for (const x of r.data) {
      if (!m.has(x.vizita_id)) m.set(x.vizita_id, { nga: x.nga, teksti: x.teksti, krijuarAt: x.krijuar_at });
    }
    setGjendja({ burimi: "ok", eFundit: m });
  }, []);

  useFocusEffect(
    useCallback(() => {
      void rifresko();
      const ora = setInterval(() => void rifresko(), PALEXUARA_MS);
      const kthimi = AppState.addEventListener("change", (s) => {
        if (s === "active") void rifresko();
      });
      return () => {
        clearInterval(ora);
        kthimi.remove();
      };
    }, [rifresko]),
  );

  return { ...gjendja, rifresko };
}

// How many unread messages wait on each visit, for the signed-in client or Miku (null while
// supabase/biseda.sql is not run, so the screens hide the chat). Counted again on focus.
export function useTePalexuara(): Map<string, number> | null {
  const { profili } = useProfili();
  const roli = profili?.roli ?? null;
  const [numrat, setNumrat] = useState<Map<string, number> | null>(null);
  const aktiv = useRef(true);

  useEffect(() => {
    aktiv.current = true;
    return () => {
      aktiv.current = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!roli) return;
      const numero = async () => {
        const r = await lexo<{ vizita_id: string }[]>(
          supabase
            .from("mesazhet")
            .select("vizita_id")
            .is("lexuar_at", null)
            .eq("nga", roli === "miku" ? "klient" : "miku")
            .limit(500),
        );
        if (!aktiv.current || r.tipi === "pa_lidhje") return;
        if (r.tipi === "mungon") {
          setNumrat(null);
          return;
        }
        const m = new Map<string, number>();
        if (roli !== "admin") for (const x of r.data) m.set(x.vizita_id, (m.get(x.vizita_id) ?? 0) + 1);
        setNumrat(m);
      };
      void numero();
      const ora = setInterval(() => void numero(), PALEXUARA_MS);
      const kthimi = AppState.addEventListener("change", (s) => {
        if (s === "active") void numero();
      });
      return () => {
        clearInterval(ora);
        kthimi.remove();
      };
    }, [roli]),
  );

  return numrat;
}
