import { useEffect, useRef, useSyncExternalStore } from "react";

import { useProfili, type Gjuha } from "@/lib/profili";

// The language before signing in. The account keeps the language (cilesimet.gjuha), but the welcome,
// role and sign-in screens come before there is an account, so the choice made there is kept on the
// phone. `pret` is true while that choice still has to be saved in the account that signs in.
// After signing out, the phone keeps the language of the last account.

type GjuhaPara = { gjuha: Gjuha; pret: boolean };

const CELESI = "ureza-gjuha-para-hyrjes";
const BAZA: GjuhaPara = { gjuha: "sq", pret: false };

let gjendja: GjuhaPara | null = null; // read from the phone the first time it is needed
const degjuesit = new Set<() => void>();

function lexo(): GjuhaPara {
  if (gjendja) return gjendja;
  gjendja = BAZA;
  try {
    const p = JSON.parse(localStorage.getItem(CELESI) ?? "null") as Partial<GjuhaPara> | null;
    if (p && (p.gjuha === "sq" || p.gjuha === "de" || p.gjuha === "en")) gjendja = { gjuha: p.gjuha, pret: p.pret === true };
  } catch {
    // storage not available: the app starts in Albanian
  }
  return gjendja;
}

function vendos(e_re: GjuhaPara) {
  gjendja = e_re;
  try {
    localStorage.setItem(CELESI, JSON.stringify(e_re));
  } catch {
    // see above: the choice lasts until the app is closed
  }
  degjuesit.forEach((d) => d());
}

function abonohu(d: () => void) {
  degjuesit.add(d);
  return () => {
    degjuesit.delete(d);
  };
}

export function useGjuhaPara(): GjuhaPara {
  return useSyncExternalStore(abonohu, lexo, () => BAZA);
}

// The language tapped on the welcome screen.
export function zgjidhGjuhenPara(gjuha: Gjuha) {
  vendos({ gjuha, pret: true });
}

// Once, in the root layout: saves the language chosen before signing in to the account, and
// otherwise keeps the phone's copy equal to the account's. A save that fails is not repeated, so it
// can never undo a language chosen later on Profili.
export function useGjuhaNeLlogari() {
  const { profili, dukePergatitur, cilesimet, ruajTeDhenat } = useProfili();
  const para = useGjuhaPara();
  const duke = useRef(false);

  useEffect(() => {
    if (!profili || dukePergatitur || duke.current) return;
    if (para.gjuha === cilesimet.gjuha) {
      if (para.pret) vendos({ gjuha: para.gjuha, pret: false });
      return;
    }
    if (!para.pret) {
      vendos({ gjuha: cilesimet.gjuha, pret: false });
      return;
    }
    duke.current = true;
    void ruajTeDhenat({ gjuha: para.gjuha }).finally(() => {
      duke.current = false;
      vendos({ gjuha: lexo().gjuha, pret: false });
    });
  }, [profili, dukePergatitur, cilesimet.gjuha, para, ruajTeDhenat]);
}
