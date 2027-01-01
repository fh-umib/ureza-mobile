import { usePathname } from "expo-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import type { Koordinata } from "./gjeo";
import { PA_LIDHJE, lexo, mesazhiIGabimit } from "./lexo";
import { KONTRATA_VERSIONI } from "./kontrata";
import { CMIMI_EURO, KUSHTET_VERSIONI, cmimiIVizites, type LlojiIPaketes } from "./kushtet";
import { PRONAT_DEMO, type Lloji, type Prona } from "./pronat";
import { useProfili } from "./profili";
import { datatEPaketes } from "./sherbimet";
import { lexoSkedarin } from "./skedari";
import { useSesioni } from "./sesioni";
import { supabase } from "./supabase";
import type { LlojiVizites, Statusi, VendimiAdminit, Vizita } from "./vizitat";

// The signed-in user's properties and visits, shared by every screen.
// Row Level Security in Supabase returns only their own rows.
//
// While a table does not exist yet (supabase/pronat.sql, supabase/vizitat.sql have
// not been run) the screens still work: properties come from a demo list and the
// changes stay on the phone until the app is closed.

export type Burimi = "duke_ngarkuar" | "supabase" | "demo" | "pa_lidhje";

export type RezultatiShtimit = { gabim: string | null; ruajtur: boolean };

// `pelqimiAt`: when the client ticked the written consent and the terms (see src/lib/kushtet.ts).
// With `paketa`, `data` is the first day and the request becomes the visits of a monthly package
// (supabase/paketat.sql, kerko_paketen()).
export type KerkeseVizite = {
  pronaId: string;
  lloji: LlojiVizites;
  data: string;
  udhezime: string;
  pelqimiAt: string;
  paketa?: LlojiIPaketes;
  urgjente?: boolean; // a single visit for today or tomorrow (the server checks the day)
};

type Dhenat = {
  pronat: Prona[];
  burimiPronat: Burimi;
  vizitat: Vizita[];
  burimiVizitat: Burimi;
  // Saving a property also saves its exact position when one is given. When the property was saved
  // but the position was not, `ruajtur` is true and `gabim` says why.
  shtoPronen: (emri: string, vendi: string, lloji: Lloji, koordinatat?: Koordinata | null) => Promise<RezultatiShtimit>;
  // Sets the exact position of one of the client's properties (null removes it); returns an error
  // message, or null when it worked.
  vendosVendndodhjen: (pronaId: string, koordinatat: Koordinata | null) => Promise<string | null>;
  // The owner's own photo of a property (a local JPEG from zgjidhFotonEPrones()), or null to remove it.
  vendosFotonEPrones: (pronaId: string, uri: string | null) => Promise<string | null>;
  // The next ones return an error message, or null when it worked.
  kerkoVizite: (kerkesa: KerkeseVizite) => Promise<string | null>;
  anuloVizite: (id: string) => Promise<string | null>;
  // A Miku accepts an open request (the database allows this only for the Miku role).
  pranoVizite: (id: string) => Promise<string | null>;
  // The Miku starts an accepted visit (on site), and later sends the evidence.
  filloVizite: (id: string) => Promise<string | null>;
  dergoRaportin: (id: string) => Promise<string | null>;
  // The client approves the report, or objects to it with a reason (the database allows this
  // only for the client who owns the visit, and only while the report is ready).
  vendosRaportin: (id: string, miratuar: boolean, arsyeja?: string) => Promise<string | null>;
  // An admin closes a disputed case with one of the outcomes of the contract (art. 14.5) and a
  // note (the database allows this only for an admin, and only once per case).
  shqyrtoRastin: (id: string, zgjidhja: VendimiAdminit, shenimi: string) => Promise<string | null>;
  // On a visit to a parent, the Miku records whether the person agrees to the visit, the photos
  // and the voice note (art. 11). It can change until the first photo or voice note.
  shenojPelqimin: (id: string, pajtohet: boolean) => Promise<string | null>;
  rifresko: () => Promise<void>;
};

const SHTYLLAT_PRONA = "id, emri, vendi, lloji";
// The exact positions are a table of their own (supabase/harta.sql): the database shows a Miku
// only the ones of the visits they hold.
const SHTYLLAT_VENDI = "prona_id, gjeresia, gjatesia";
const MUNGON_VENDI = "Për ta ruajtur vendndodhjen e saktë duhet të ekzekutohet supabase/harta.sql në Supabase.";
// The owner's photo of a property: a table of its own and a private bucket (supabase/fotoja.sql),
// read by the same people who may see the exact position.
const BUCKET_PRONAT = "pronat";
const SKADENCA_E_FOTOS = 6 * 60 * 60; // a signed link lasts 6 hours; coming back to the app makes new ones
const MUNGON_FOTOJA = "Fotoja e pronës ruhet pasi të ekzekutohet supabase/fotoja.sql në Supabase.";
type RreshtFoto = { prona_id: string; rruga: string };

// Signed links for the photos (the bucket is private). A photo without a link is left out.
async function lidhjetEFotove(rreshta: RreshtFoto[]): Promise<Map<string, { foto: string; fotoRruga: string }>> {
  const fotot = new Map<string, { foto: string; fotoRruga: string }>();
  if (rreshta.length === 0) return fotot;
  try {
    const { data } = await supabase.storage.from(BUCKET_PRONAT).createSignedUrls(
      rreshta.map((r) => r.rruga),
      SKADENCA_E_FOTOS,
    );
    const sipasRruges = new Map((data ?? []).flatMap((l) => (l.path && l.signedUrl ? [[l.path, l.signedUrl] as const] : [])));
    for (const r of rreshta) {
      const foto = sipasRruges.get(r.rruga);
      if (foto) fotot.set(r.prona_id, { foto, fotoRruga: r.rruga });
    }
  } catch {
    // the properties are shown with stock photos; coming back to the app tries again
  }
  return fotot;
}

// The latest photo a Miku took at each of the client's properties, from a house or land visit
// whose report has been sent (raporti_gati, miratuar, kundershtuar). It replaces the drawing on the
// client's own screens (decided by Flutura on 11 Dec 2026): a client sees their real house as soon
// as they have one visit. Never from a visit to the parents ("kujdes"), never for a Miku (the
// evidence policy of supabase/deshmia.sql already limits the rows to the visit's client and Miku,
// and only the client's screens ask for this). Only the newest 60 photos are read.
type RreshtFotoVizite = { rruga: string | null; vizitat: { prona_id: string } | null };

async function fototEVizitave(uid: string): Promise<Map<string, string>> {
  const fotot = new Map<string, string>();
  const r = await lexo<RreshtFotoVizite[]>(
    supabase
      .from("deshmite")
      .select("rruga, vizitat!inner(prona_id)")
      .eq("lloji", "foto")
      .eq("vizitat.pronari_id", uid)
      .eq("vizitat.lloji", "inspektim")
      .in("vizitat.statusi", ["raporti_gati", "miratuar", "kundershtuar"])
      .order("regjistruar_at", { ascending: false })
      .limit(60),
  );
  if (r.tipi !== "ok") return fotot;
  const ePara = new Map<string, string>(); // property -> its newest photo's file
  for (const x of r.data) {
    if (x.rruga && x.vizitat && !ePara.has(x.vizitat.prona_id)) ePara.set(x.vizitat.prona_id, x.rruga);
  }
  if (ePara.size === 0) return fotot;
  try {
    const { data } = await supabase.storage.from("deshmite").createSignedUrls([...ePara.values()], SKADENCA_E_FOTOS);
    const sipasRruges = new Map((data ?? []).flatMap((l) => (l.path && l.signedUrl ? [[l.path, l.signedUrl] as const] : [])));
    for (const [pronaId, rruga] of ePara) {
      const url = sipasRruges.get(rruga);
      if (url) fotot.set(pronaId, url);
    }
  } catch {
    // the drawing stays; coming back to the app tries again
  }
  return fotot;
}

type RreshtProne = Omit<Prona, "koordinatat">;
type RreshtVendi = { prona_id: string; gjeresia: number; gjatesia: number };

// Positions set while the properties are demo ones (they only live until the app is closed).
function meVendetLokale(lista: Prona[], vendet: Map<string, Koordinata | null>): Prona[] {
  return lista.map((p) => (vendet.has(p.id) ? { ...p, koordinatat: vendet.get(p.id) ?? null } : p));
}
const SHTYLLAT_BAZE = "id, prona_id, lloji, data_vizites, udhezime, statusi, created_at";
// The Miku columns exist after supabase/roli.sql, the start/send times after supabase/deshmia.sql,
// the decision after supabase/raporti.sql, the admin's review after supabase/admini.sql; each
// level is tried in turn until the database knows all its columns.
const SHTYLLAT_ME_MIKUN = `${SHTYLLAT_BAZE}, miku_id, miku_emri, pranuar_at`;
const SHTYLLAT_ME_DESHMI = `${SHTYLLAT_ME_MIKUN}, filluar_at, derguar_at`;
const SHTYLLAT_ME_VENDIM = `${SHTYLLAT_ME_DESHMI}, vendosur_at, arsyeja`;
const SHTYLLAT_ME_ADMININ = `${SHTYLLAT_ME_VENDIM}, shqyrtuar_at, vendimi_adminit, shenimi_adminit`;
// the contract number and the visited person's consent, after supabase/kontrata.sql
const SHTYLLAT_ME_KONTRATE = `${SHTYLLAT_ME_ADMININ}, kontrata_nr, pelqimi_vizituarit, pelqimi_vizituarit_at`;
// the price and the package, after supabase/paketat.sql
const SHTYLLAT_PLOTE = `${SHTYLLAT_ME_KONTRATE}, cmimi, paketa_id, paketa_lloji, urgjente`;
const NIVELET_E_SHTYLLAVE = [
  SHTYLLAT_PLOTE,
  SHTYLLAT_ME_KONTRATE,
  SHTYLLAT_ME_ADMININ,
  SHTYLLAT_ME_VENDIM,
  SHTYLLAT_ME_DESHMI,
  SHTYLLAT_ME_MIKUN,
  SHTYLLAT_BAZE,
];
// The highest level (index above) at which each step's columns still exist.
const NIVELI_PAKETA = 0;
const NIVELI_KONTRATA = 1;
const NIVELI_ADMIN = 2;
const NIVELI_RAPORTI = 3;
const NIVELI_DESHMIA = 4;
const NIVELI_MIKU = 5;
const MUNGON_RAPORTI = "Për ta vendosur raportin duhet të ekzekutohet supabase/raporti.sql në Supabase.";
const MUNGON_ADMINI = "Për ta shqyrtuar rastin duhet të ekzekutohet supabase/admini.sql në Supabase.";
const MUNGON_KONTRATA = "Kjo kërkon supabase/kontrata.sql në Supabase (kontrata trepalëshe).";
const MUNGON_URGJENTE = "Vizita urgjente kërkon supabase/paketat.sql në Supabase. Deri atëherë kërko një vizitë të zakonshme.";
const MUNGON_PAKETA = "Paketa kërkon supabase/paketat.sql në Supabase. Deri atëherë kërko një vizitë të vetme.";

type RreshtVizite = {
  id: string;
  prona_id: string;
  lloji: LlojiVizites;
  data_vizites: string;
  udhezime: string;
  statusi: Statusi;
  created_at: string;
  miku_id?: string | null;
  miku_emri?: string | null;
  pranuar_at?: string | null;
  filluar_at?: string | null;
  derguar_at?: string | null;
  vendosur_at?: string | null;
  arsyeja?: string | null;
  shqyrtuar_at?: string | null;
  vendimi_adminit?: VendimiAdminit | null;
  shenimi_adminit?: string | null;
  kontrata_nr?: number | null;
  pelqimi_vizituarit?: "po" | "jo" | null;
  pelqimi_vizituarit_at?: string | null;
  cmimi?: number | string | null; // numeric comes back as a number or a string
  paketa_id?: string | null;
  paketa_lloji?: LlojiIPaketes | null;
  urgjente?: boolean | null;
};

// Typed as a plain string on purpose: which columns exist depends on which SQL files were run.
function shtyllatEVizitave(niveli: number): string {
  return NIVELET_E_SHTYLLAVE[Math.min(niveli, NIVELET_E_SHTYLLAVE.length - 1)];
}

function ngaRreshti(r: RreshtVizite): Vizita {
  return {
    id: r.id,
    pronaId: r.prona_id,
    lloji: r.lloji,
    data: r.data_vizites,
    udhezime: r.udhezime,
    statusi: r.statusi,
    krijuar: r.created_at,
    mikuId: r.miku_id ?? null,
    mikuEmri: r.miku_emri ?? null,
    pranuarAt: r.pranuar_at ?? null,
    filluarAt: r.filluar_at ?? null,
    derguarAt: r.derguar_at ?? null,
    vendosurAt: r.vendosur_at ?? null,
    arsyeja: r.arsyeja ?? null,
    shqyrtuarAt: r.shqyrtuar_at ?? null,
    vendimiAdminit: r.vendimi_adminit ?? null,
    shenimiAdminit: r.shenimi_adminit ?? null,
    kontrataNr: r.kontrata_nr ?? null,
    pelqimiVizituarit: r.pelqimi_vizituarit ?? null,
    pelqimiVizituaritAt: r.pelqimi_vizituarit_at ?? null,
    cmimi: r.cmimi == null ? CMIMI_EURO : Number(r.cmimi),
    paketaId: r.paketa_id ?? null,
    paketaLloji: r.paketa_lloji ?? null,
    urgjente: r.urgjente ?? false,
  };
}

// Latest visit day first; for the same day, the most recently requested first.
function rendit(vizitat: Vizita[]): Vizita[] {
  return [...vizitat].sort((a, b) => b.data.localeCompare(a.data) || b.krijuar.localeCompare(a.krijuar));
}

const RISHIKIMI_MS = 20_000; // how often the visits are read again while the app is open
const RISHIKIMI_MIN_MS = 4_000; // and never more often than this, however fast the screens change

const DhenatContext = createContext<Dhenat | null>(null);

export function DhenatProvider({ children }: { children: ReactNode }) {
  const { perdoruesi } = useSesioni();
  const { profili, burimi: burimiProfilit } = useProfili();
  const uid = perdoruesi?.id ?? null;
  const roli = profili?.roli ?? null;
  // read by rifresko() without making it change on every role change (the effect below reloads)
  const roliRef = useRef(roli);
  const emriIMikut = profili?.emri ?? "Miku";

  const [pronat, setPronat] = useState<Prona[]>([]);
  const [burimiPronat, setBurimiPronat] = useState<Burimi>("duke_ngarkuar");
  const [vizitat, setVizitat] = useState<Vizita[]>([]);
  const [burimiVizitat, setBurimiVizitat] = useState<Burimi>("duke_ngarkuar");

  const pronatLokale = useRef<Prona[]>([]); // added while the table is missing
  const vendetLokale = useRef(new Map<string, Koordinata | null>()); // positions set on demo properties
  const vizitatLokale = useRef<Vizita[]>([]);
  const gjenerata = useRef(0); // drops answers that arrive after the user changed
  // 0 = all columns, 1 = without the contract number and the visited person's consent (kontrata.sql
  // not run), then one more SQL file missing at each level: 2 = without the admin's review
  // (admini.sql not run), 3 = without the decision
  // too (raporti.sql not run), 3 = without the start/send times too (deshmia.sql not run),
  // 4 = without the Miku too (roli.sql not run)
  const niveliShtyllave = useRef(0);

  // Somebody signed in, signed out or another user signed in: clear the previous user's rows.
  // Done while rendering (not in an effect) so no screen draws a frame with the old user's data.
  const [uidParaprak, setUidParaprak] = useState(uid);
  if (uidParaprak !== uid) {
    setUidParaprak(uid);
    setPronat([]);
    setVizitat([]);
    setBurimiPronat("duke_ngarkuar");
    setBurimiVizitat("duke_ngarkuar");
  }

  const rifresko = useCallback(async () => {
    if (!uid) return;
    const gj = ++gjenerata.current;

    const p = await lexo<RreshtProne[]>(supabase.from("pronat").select(SHTYLLAT_PRONA).order("created_at", { ascending: true }));
    if (gj !== gjenerata.current) return;

    if (p.tipi === "pa_lidhje") {
      // keep what is already on screen
      setBurimiPronat((b) => (b === "supabase" ? b : "pa_lidhje"));
      setBurimiVizitat((b) => (b === "supabase" ? b : "pa_lidhje"));
      return;
    }
    if (p.tipi === "mungon") {
      // without properties there can be no real visits either
      setPronat(meVendetLokale([...PRONAT_DEMO, ...pronatLokale.current], vendetLokale.current));
      setBurimiPronat("demo");
      setVizitat(rendit(vizitatLokale.current));
      setBurimiVizitat("demo");
      return;
    }
    // the exact positions (nothing comes back before supabase/harta.sql has been run)
    const q = await lexo<RreshtVendi[]>(supabase.from("pronat_vendi").select(SHTYLLAT_VENDI));
    if (gj !== gjenerata.current) return;
    const vendet = new Map<string, Koordinata>();
    if (q.tipi === "ok") for (const r of q.data) vendet.set(r.prona_id, { lat: r.gjeresia, lng: r.gjatesia });
    // the owners' photos (nothing comes back before supabase/fotoja.sql has been run)
    const f = await lexo<RreshtFoto[]>(supabase.from("pronat_foto").select("prona_id, rruga"));
    const fotot = f.tipi === "ok" ? await lidhjetEFotove(f.data) : new Map<string, { foto: string; fotoRruga: string }>();
    // the client's own visits: the latest photo of each house or land
    const fototVizite = roliRef.current === "klient" ? await fototEVizitave(uid) : new Map<string, string>();
    if (gj !== gjenerata.current) return;
    setPronat((para) =>
      p.data.map((r) => {
        const pare = para.find((x) => x.id === r.id);
        return {
          ...r,
          // no answer from the server: keep the position and photo that are already on screen
          koordinatat: q.tipi === "pa_lidhje" ? (pare?.koordinatat ?? null) : (vendet.get(r.id) ?? null),
          fotoEVizites: r.lloji === "prindert" ? null : (fototVizite.get(r.id) ?? null),
          ...(f.tipi === "pa_lidhje"
            ? { foto: pare?.foto ?? null, fotoRruga: pare?.fotoRruga ?? null }
            : (fotot.get(r.id) ?? { foto: null, fotoRruga: null })),
        };
      }),
    );
    setBurimiPronat("supabase");

    const merrVizitat = () =>
      lexo<RreshtVizite[]>(
        supabase
          .from("vizitat")
          .select(shtyllatEVizitave(niveliShtyllave.current))
          .order("data_vizites", { ascending: false })
          .order("created_at", { ascending: false }),
      );
    let v = await merrVizitat();
    while (v.tipi === "mungon" && v.kodi === "42703" && niveliShtyllave.current < NIVELET_E_SHTYLLAVE.length - 1) {
      // "column does not exist": a SQL file has not been run yet, so read the older columns
      niveliShtyllave.current++;
      v = await merrVizitat();
    }
    if (gj !== gjenerata.current) return;

    if (v.tipi === "pa_lidhje") {
      setBurimiVizitat((b) => (b === "supabase" ? b : "pa_lidhje"));
      return;
    }
    if (v.tipi === "mungon") {
      setVizitat(rendit(vizitatLokale.current));
      setBurimiVizitat("demo");
      return;
    }
    setVizitat(v.data.map(ngaRreshti));
    setBurimiVizitat("supabase");
  }, [uid]);

  // Load when somebody signs in; forget what was added locally by the previous user
  // (the rows on screen were already cleared while rendering, above).
  useEffect(() => {
    gjenerata.current++;
    pronatLokale.current = [];
    vendetLokale.current = new Map();
    vizitatLokale.current = [];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- rifresko sets state only after its first await
    void rifresko();
  }, [uid, rifresko]);

  // Switching between Klient and Miku changes which rows the database shows, so load again
  // (without clearing what was added locally in demo mode).
  // The profile arrives after the first load, so a client's first load has no role yet: load again
  // once it is known to be a client, for the photos of their visits.
  // The app opened without internet and the profile is here now: the connection is back, so load too
  // (otherwise the lists stay on "not loaded" until a second "Provo përsëri").
  const roliParaprak = useRef(roli);
  const burimiParaprak = useRef(burimiProfilit);
  useEffect(() => {
    roliRef.current = roli;
    const roliPara = roliParaprak.current;
    const burimiPara = burimiParaprak.current;
    roliParaprak.current = roli;
    burimiParaprak.current = burimiProfilit;
    const roliNdryshoi = roliPara !== roli && (roliPara !== null || roli === "klient");
    const uRilidh = burimiPara === "pa_lidhje" && (burimiProfilit === "supabase" || burimiProfilit === "demo");
    if (roliNdryshoi || uRilidh) void rifresko();
  }, [roli, burimiProfilit, rifresko]);

  // Coming back to the app (e.g. after running a SQL file in Supabase) loads the data again.
  useEffect(() => {
    const abonimi = AppState.addEventListener("change", (gjendja) => {
      if (gjendja === "active") void rifresko();
    });
    return () => abonimi.remove();
  }, [rifresko]);

  // The other side moves the visit while this phone stays open (the Miku accepts, the report is
  // sent, the client approves), so the visits alone are read again now and then and when another
  // screen opens. Photos and positions are not: their links would change and the pictures blink.
  const vizitatRef = useRef(vizitat);
  const pronatRef = useRef(pronat);
  useEffect(() => {
    vizitatRef.current = vizitat;
    pronatRef.current = pronat;
  }, [vizitat, pronat]);
  const leximiIFundit = useRef(0);

  const rishikoVizitat = useCallback(async () => {
    if (!uid || burimiVizitat !== "supabase" || AppState.currentState === "background") return;
    if (Date.now() - leximiIFundit.current < RISHIKIMI_MIN_MS) return;
    leximiIFundit.current = Date.now();
    const gj = gjenerata.current;
    const para = vizitatRef.current;
    const v = await lexo<RreshtVizite[]>(
      supabase
        .from("vizitat")
        .select(shtyllatEVizitave(niveliShtyllave.current))
        .order("data_vizites", { ascending: false })
        .order("created_at", { ascending: false }),
    );
    // dropped when the user changed, a full load began or something was written meanwhile
    if (v.tipi !== "ok" || gj !== gjenerata.current || vizitatRef.current !== para) return;
    const teReja = v.data.map(ngaRreshti);
    if (JSON.stringify(teReja) === JSON.stringify(para)) return;
    const iPanjohur = teReja.some((x) => !pronatRef.current.some((q) => q.id === x.pronaId));
    setVizitat(teReja);
    if (iPanjohur) void rifresko(); // a request for a house this phone does not know yet
  }, [uid, burimiVizitat, rifresko]);

  const pathname = usePathname();
  useEffect(() => {
    void rishikoVizitat();
  }, [pathname, rishikoVizitat]);
  useEffect(() => {
    const ora = setInterval(() => void rishikoVizitat(), RISHIKIMI_MS);
    return () => clearInterval(ora);
  }, [rishikoVizitat]);

  // Saves the exact position of a property, or removes it with null. The database allows this only
  // for the owner, through one function (supabase/harta.sql); it also checks the numbers.
  const vendosVendndodhjen = useCallback(
    async (pronaId: string, koordinatat: Koordinata | null): Promise<string | null> => {
      const ndrysho = (p: Prona): Prona => (p.id === pronaId ? { ...p, koordinatat } : p);

      if (pronaId.startsWith("demo-") || pronaId.startsWith("lokal-")) {
        vendetLokale.current = new Map(vendetLokale.current).set(pronaId, koordinatat);
        setPronat((p) => p.map(ndrysho));
        return null;
      }
      try {
        const { error } = await supabase.rpc("vendos_vendndodhjen", {
          pid: pronaId,
          lat: koordinatat?.lat ?? null,
          lng: koordinatat?.lng ?? null,
        });
        if (error) {
          if (error.code === "PGRST202" || error.code === "42883") return MUNGON_VENDI;
          return mesazhiIGabimit(error);
        }
        setPronat((p) => p.map(ndrysho));
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [],
  );

  // Uploads the owner's photo (a new file each time, so no old copy is shown from a cache), points
  // the property to it, then removes the old file. With null it removes the photo.
  const vendosFotonEPrones = useCallback(
    async (pronaId: string, uri: string | null): Promise<string | null> => {
      if (pronaId.startsWith("demo-") || pronaId.startsWith("lokal-")) {
        // demo properties keep the photo on the phone until the app is closed
        const ndrysho = (p: Prona): Prona => (p.id === pronaId ? { ...p, foto: uri, fotoRruga: null } : p);
        pronatLokale.current = pronatLokale.current.map(ndrysho);
        setPronat((p) => p.map(ndrysho));
        return null;
      }
      const eVjetra = pronat.find((p) => p.id === pronaId)?.fotoRruga ?? null;
      const mungon = (kodi?: string, mesazhi?: string) =>
        kodi === "42P01" || kodi === "PGRST205" || /bucket not found|relation .* does not exist/i.test(mesazhi ?? "");
      try {
        if (uri === null) {
          const { error } = await supabase.from("pronat_foto").delete().eq("prona_id", pronaId);
          if (error) return mungon(error.code, error.message) ? MUNGON_FOTOJA : mesazhiIGabimit(error);
          if (eVjetra) await supabase.storage.from(BUCKET_PRONAT).remove([eVjetra]);
          setPronat((p) => p.map((x) => (x.id === pronaId ? { ...x, foto: null, fotoRruga: null } : x)));
          return null;
        }
        const rruga = `${pronaId}/${Date.now()}.jpg`;
        let bajtet: ArrayBuffer;
        try {
          bajtet = await lexoSkedarin(uri);
        } catch {
          return "Fotoja nuk u hap. Provo një tjetër.";
        }
        const ngarkimi = await supabase.storage.from(BUCKET_PRONAT).upload(rruga, bajtet, { contentType: "image/jpeg" });
        if (ngarkimi.error) {
          return mungon(undefined, ngarkimi.error.message) ? MUNGON_FOTOJA : "Fotoja nuk u ngarkua. Provo përsëri.";
        }
        // Not an upsert: that would also set prona_id, and the table lets the owner change only
        // rruga (supabase/fotoja.sql). So change the row if there is one, else add it.
        const ndryshimi = await supabase.from("pronat_foto").update({ rruga }).eq("prona_id", pronaId).select("prona_id");
        const error =
          ndryshimi.error ??
          (ndryshimi.data.length === 0 ? (await supabase.from("pronat_foto").insert({ prona_id: pronaId, rruga })).error : null);
        if (error) {
          await supabase.storage.from(BUCKET_PRONAT).remove([rruga]); // no orphan file
          return mungon(error.code, error.message) ? MUNGON_FOTOJA : mesazhiIGabimit(error);
        }
        if (eVjetra && eVjetra !== rruga) await supabase.storage.from(BUCKET_PRONAT).remove([eVjetra]);
        const lidhja = (await lidhjetEFotove([{ prona_id: pronaId, rruga }])).get(pronaId);
        // until the link arrives, the local file shows the same picture
        setPronat((p) => p.map((x) => (x.id === pronaId ? { ...x, foto: lidhja?.foto ?? uri, fotoRruga: rruga } : x)));
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [pronat],
  );

  const shtoPronen = useCallback(
    async (emri: string, vendi: string, lloji: Lloji, koordinatat: Koordinata | null = null): Promise<RezultatiShtimit> => {
      if (burimiPronat === "demo") {
        const prona: Prona = { id: `lokal-${Date.now()}`, emri, vendi, lloji, koordinatat };
        pronatLokale.current = [...pronatLokale.current, prona];
        setPronat((p) => [...p, prona]);
        return { gabim: null, ruajtur: true };
      }
      try {
        const { data, error } = await supabase
          .from("pronat")
          .insert({ emri, vendi, lloji })
          .select(SHTYLLAT_PRONA)
          .single();
        if (error) return { gabim: mesazhiIGabimit(error), ruajtur: false };
        if (!data) return { gabim: "Nuk u ruajt prona.", ruajtur: false };
        const prona: Prona = { ...(data as RreshtProne), koordinatat: null };
        setPronat((p) => [...p, prona]);
        setBurimiPronat("supabase");
        if (koordinatat) {
          const gabim = await vendosVendndodhjen(prona.id, koordinatat);
          if (gabim) return { gabim, ruajtur: true };
        }
        return { gabim: null, ruajtur: true };
      } catch {
        return { gabim: PA_LIDHJE, ruajtur: false };
      }
    },
    [burimiPronat, vendosVendndodhjen],
  );

  const kerkoVizite = useCallback(
    async (kerkesa: KerkeseVizite): Promise<string | null> => {
      if (burimiVizitat === "demo") {
        const krijuar = new Date().toISOString();
        const paketaId = kerkesa.paketa ? `lokal-paketa-${Date.now()}` : null;
        const datat = kerkesa.paketa ? datatEPaketes(kerkesa.data, kerkesa.paketa) : [kerkesa.data];
        const tePara: Vizita[] = datat.map((data, i) => ({
          id: `lokal-${Date.now()}-${i}`,
          pronaId: kerkesa.pronaId,
          lloji: kerkesa.lloji,
          data,
          udhezime: kerkesa.udhezime,
          statusi: "kerkuar",
          krijuar,
          mikuId: null,
          mikuEmri: null,
          pranuarAt: null,
          filluarAt: null,
          derguarAt: null,
          vendosurAt: null,
          arsyeja: null,
          shqyrtuarAt: null,
          vendimiAdminit: null,
          shenimiAdminit: null,
          kontrataNr: null,
          pelqimiVizituarit: null,
          pelqimiVizituaritAt: null,
          cmimi: cmimiIVizites(kerkesa.paketa ?? null, !kerkesa.paketa && !!kerkesa.urgjente, vizitat.length === 0),
          paketaId,
          paketaLloji: kerkesa.paketa ?? null,
          urgjente: !kerkesa.paketa && !!kerkesa.urgjente,
        }));
        vizitatLokale.current = [...vizitatLokale.current, ...tePara];
        setVizitat((v) => rendit([...v, ...tePara]));
        return null;
      }
      if (burimiVizitat === "duke_ngarkuar") return "Të dhënat po ngarkohen. Provo pas një çasti.";
      if (kerkesa.paketa) {
        if (niveliShtyllave.current > NIVELI_PAKETA) return MUNGON_PAKETA;
        // the server makes every visit of the package and sets their price (kerko_paketen())
        try {
          const { error } = await supabase.rpc("kerko_paketen", {
            pid: kerkesa.pronaId,
            lloji: kerkesa.lloji,
            data_e_pare: kerkesa.data,
            udhezime: kerkesa.udhezime,
            paketa: kerkesa.paketa,
            pelqimi_at: kerkesa.pelqimiAt,
            kushtet_versioni: KUSHTET_VERSIONI,
          });
          if (error) {
            if (error.code === "PGRST202" || error.code === "42883") return MUNGON_PAKETA;
            return mesazhiIGabimit(error);
          }
          await rifresko();
          return null;
        } catch {
          return PA_LIDHJE;
        }
      }
      if (kerkesa.urgjente && niveliShtyllave.current > NIVELI_PAKETA) return MUNGON_URGJENTE;
      try {
        const rreshti: Record<string, string | boolean> = {
          prona_id: kerkesa.pronaId,
          lloji: kerkesa.lloji,
          data_vizites: kerkesa.data,
          udhezime: kerkesa.udhezime,
          ...(kerkesa.urgjente ? { urgjente: true } : {}),
        };
        const dergo = (mePelqim: boolean) =>
          supabase
            .from("vizitat")
            .insert(
              mePelqim ? { ...rreshti, pelqimi_at: kerkesa.pelqimiAt, kushtet_versioni: KUSHTET_VERSIONI } : rreshti,
            )
            .select(shtyllatEVizitave(niveliShtyllave.current))
            .single();
        let pergjigja = await dergo(true);
        // "column does not exist": supabase/besimi.sql has not been run yet, so send the request
        // without the consent columns (the consent was still asked on screen)
        if (pergjigja.error?.code === "42703" || pergjigja.error?.code === "PGRST204") pergjigja = await dergo(false);
        const { data, error } = pergjigja;
        if (error) return mesazhiIGabimit(error);
        if (!data) return "Nuk u dërgua kërkesa.";
        setVizitat((v) => rendit([...v, ngaRreshti(data as unknown as RreshtVizite)]));
        setBurimiVizitat("supabase");
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [burimiVizitat, rifresko, vizitat.length],
  );

  // Cancels a request that no Miku has accepted yet (the database enforces this too).
  const anuloVizite = useCallback(
    async (id: string): Promise<string | null> => {
      if (id.startsWith("lokal-")) {
        vizitatLokale.current = vizitatLokale.current.filter((v) => v.id !== id);
        setVizitat((v) => v.filter((x) => x.id !== id));
        return null;
      }
      try {
        const { data, error } = await supabase.from("vizitat").delete().eq("id", id).select("id");
        if (error) return mesazhiIGabimit(error);
        if (!data || data.length === 0) return "Kërkesa nuk mund të anulohet më (ndoshta një Miku e ka pranuar).";
        setVizitat((v) => v.filter((x) => x.id !== id));
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [],
  );

  // A Miku accepts an open request. In the database only the Miku role may do this, and only
  // while the request is still 'kerkuar' (so two Mikus cannot take the same one).
  const pranoVizite = useCallback(
    async (id: string): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      const tani = new Date().toISOString();

      if (id.startsWith("lokal-")) {
        const pranuar = (v: Vizita): Vizita =>
          v.id === id ? { ...v, statusi: "pranuar", mikuId: uid, mikuEmri: emriIMikut, pranuarAt: tani } : v;
        vizitatLokale.current = vizitatLokale.current.map(pranuar);
        setVizitat((v) => v.map(pranuar));
        return null;
      }
      if (burimiProfilit !== "supabase" || niveliShtyllave.current > NIVELI_MIKU) {
        return "Për ta pranuar vizitën duhet të ekzekutohet supabase/roli.sql në Supabase.";
      }
      try {
        // the Miku accepted the contract on screen before this (supabase/besimi.sql requires it)
        const ndryshimi: Record<string, string> = { statusi: "pranuar", miku_id: uid, miku_emri: emriIMikut, pranuar_at: tani };
        const pranoje = (meKontrate: boolean) =>
          supabase
            .from("vizitat")
            .update(meKontrate ? { ...ndryshimi, kontrata_versioni: KONTRATA_VERSIONI, kontrata_pranuar_at: tani } : ndryshimi)
            .eq("id", id)
            .eq("statusi", "kerkuar")
            .select(shtyllatEVizitave(niveliShtyllave.current));
        let pergjigja = await pranoje(true);
        // "column does not exist": besimi.sql has not been run yet, so accept without the contract columns
        if (pergjigja.error?.code === "42703" || pergjigja.error?.code === "PGRST204") pergjigja = await pranoje(false);
        const { data, error } = pergjigja;
        if (error) return mesazhiIGabimit(error);
        const rreshti = (data as unknown as RreshtVizite[] | null)?.[0];
        if (!rreshti) {
          // somebody else took it, or the client cancelled it: show the list as it is now
          void rifresko();
          return "Kjo kërkesë nuk është më e lirë: u anulua ose e pranoi një Miku tjetër.";
        }
        setVizitat((v) => rendit(v.map((x) => (x.id === id ? ngaRreshti(rreshti) : x))));
        // from now on this Miku may see the exact position, the owner's photo and the instructions
        void rifresko();
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [uid, emriIMikut, burimiProfilit, rifresko],
  );

  // The Miku's next two steps change the status of a visit they accepted:
  //   pranuar -> vizita (they are on site) and vizita -> raporti_gati (the evidence is sent).
  // The database allows each only for that Miku, and the second only with complete evidence.
  const kaloStatusin = useCallback(
    async (
      id: string,
      nga: Statusi,
      ne: Statusi,
      kohaFusha: "filluar_at" | "derguar_at",
      kohaLokale: "filluarAt" | "derguarAt",
      refuzuar: string,
    ): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      const tani = new Date().toISOString();

      if (id.startsWith("lokal-")) {
        const ndrysho = (v: Vizita): Vizita => (v.id === id ? { ...v, statusi: ne, [kohaLokale]: tani } : v);
        vizitatLokale.current = vizitatLokale.current.map(ndrysho);
        setVizitat((v) => v.map(ndrysho));
        return null;
      }
      if (niveliShtyllave.current > NIVELI_DESHMIA) {
        return "Për ta vazhduar vizitën duhet të ekzekutohet supabase/deshmia.sql në Supabase.";
      }
      try {
        const { data, error } = await supabase
          .from("vizitat")
          .update({ statusi: ne, [kohaFusha]: tani })
          .eq("id", id)
          .eq("statusi", nga)
          .eq("miku_id", uid)
          .select(shtyllatEVizitave(niveliShtyllave.current));
        if (error) return error.code === "42501" ? refuzuar : mesazhiIGabimit(error);
        const rreshti = (data as unknown as RreshtVizite[] | null)?.[0];
        if (!rreshti) {
          void rifresko();
          return "Vizita nuk është më në gjendjen e pritur. Rifreskova listën.";
        }
        setVizitat((v) => rendit(v.map((x) => (x.id === id ? ngaRreshti(rreshti) : x))));
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [uid, rifresko],
  );

  const filloVizite = useCallback(
    (id: string) =>
      kaloStatusin(id, "pranuar", "vizita", "filluar_at", "filluarAt", "Kjo vizitë nuk mund të fillohet tani."),
    [kaloStatusin],
  );

  const dergoRaportin = useCallback(
    (id: string) =>
      kaloStatusin(
        id,
        "vizita",
        "raporti_gati",
        "derguar_at",
        "derguarAt",
        "Dëshmitë nuk janë të plota: duhet GPS dhe të paktën një foto.",
      ),
    [kaloStatusin],
  );

  // The client decides on a report that is ready. In the database this is one function
  // (vendos_raportin in supabase/raporti.sql) that checks who is calling and which status the
  // visit has, so the client can change nothing but the decision.
  const vendosRaportin = useCallback(
    async (id: string, miratuar: boolean, arsyeja = ""): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      const arsyejaEPastruar = arsyeja.trim();
      if (!miratuar && arsyejaEPastruar.length < 10) return "Shkruaj pse e kundërshton raportin (të paktën 10 shkronja).";
      if (!miratuar && arsyejaEPastruar.length > 500) return "Arsyeja është shumë e gjatë (më së shumti 500 shkronja).";
      const statusiIRi: Statusi = miratuar ? "miratuar" : "kundershtuar";
      const tani = new Date().toISOString();
      const ndrysho = (v: Vizita): Vizita =>
        v.id === id ? { ...v, statusi: statusiIRi, vendosurAt: tani, arsyeja: miratuar ? null : arsyejaEPastruar } : v;

      if (id.startsWith("lokal-")) {
        vizitatLokale.current = vizitatLokale.current.map(ndrysho);
        setVizitat((v) => v.map(ndrysho));
        return null;
      }
      if (niveliShtyllave.current > NIVELI_RAPORTI) return MUNGON_RAPORTI;
      try {
        const { error } = await supabase.rpc("vendos_raportin", {
          vid: id,
          miratuar,
          arsyeja: miratuar ? null : arsyejaEPastruar,
        });
        if (error) {
          if (error.code === "PGRST202" || error.code === "42883") return MUNGON_RAPORTI;
          if (error.code === "P0002") {
            void rifresko();
            return "Ky raport nuk është më gati për vendim. Rifreskova listën.";
          }
          return mesazhiIGabimit(error);
        }
        setVizitat((v) => v.map(ndrysho));
        void rifresko(); // takes the server's time of the decision
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [uid, rifresko],
  );

  // An admin closes a disputed case. In the database this is one function (shqyrto_rastin in
  // supabase/kontrata.sql) that checks the role and that the case is still open.
  const shqyrtoRastin = useCallback(
    async (id: string, zgjidhja: VendimiAdminit, shenimi: string): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      const shenimiIPastruar = shenimi.trim();
      if (shenimiIPastruar.length < 10) return "Shkruaj shënimin e vendimit (të paktën 10 shkronja).";
      if (shenimiIPastruar.length > 500) return "Shënimi është shumë i gjatë (më së shumti 500 shkronja).";
      if (id.startsWith("lokal-") || niveliShtyllave.current > NIVELI_ADMIN) return MUNGON_ADMINI;
      if (niveliShtyllave.current > NIVELI_KONTRATA) return MUNGON_KONTRATA;
      try {
        const { error } = await supabase.rpc("shqyrto_rastin", {
          vid: id,
          zgjidhja,
          shenimi: shenimiIPastruar,
        });
        if (error) {
          if (error.code === "PGRST202" || error.code === "42883") return MUNGON_KONTRATA;
          if (error.code === "P0002") {
            void rifresko();
            return "Ky rast nuk pret më shqyrtim: ndoshta u shqyrtua tashmë. Rifreskova listën.";
          }
          return mesazhiIGabimit(error);
        }
        const tani = new Date().toISOString();
        setVizitat((v) =>
          v.map((x) =>
            x.id === id ? { ...x, shqyrtuarAt: tani, vendimiAdminit: zgjidhja, shenimiAdminit: shenimiIPastruar } : x,
          ),
        );
        void rifresko(); // takes the server's time of the decision
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [uid, rifresko],
  );

  // The visited person's consent, through shenoj_pelqimin() in supabase/kontrata.sql (the Miku
  // has no update grant on these columns).
  const shenojPelqimin = useCallback(
    async (id: string, pajtohet: boolean): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      const tani = new Date().toISOString();
      const ndrysho = (v: Vizita): Vizita =>
        v.id === id ? { ...v, pelqimiVizituarit: pajtohet ? "po" : "jo", pelqimiVizituaritAt: tani } : v;
      if (id.startsWith("lokal-")) {
        vizitatLokale.current = vizitatLokale.current.map(ndrysho);
        setVizitat((v) => v.map(ndrysho));
        return null;
      }
      if (niveliShtyllave.current > NIVELI_KONTRATA) return MUNGON_KONTRATA;
      try {
        const { error } = await supabase.rpc("shenoj_pelqimin", { vid: id, pajtohet });
        if (error) {
          if (error.code === "PGRST202" || error.code === "42883") return MUNGON_KONTRATA;
          if (error.code === "55000") return "Pëlqimi nuk ndryshohet më: vizita ka foto ose zë.";
          if (error.code === "P0002") {
            void rifresko();
            return "Kjo vizitë nuk po bëhet më nga ti. Rifreskova listën.";
          }
          return mesazhiIGabimit(error);
        }
        setVizitat((v) => v.map(ndrysho));
        void rifresko(); // takes the server's time
        return null;
      } catch {
        return PA_LIDHJE;
      }
    },
    [uid, rifresko],
  );

  const vlera = useMemo<Dhenat>(
    () => ({
      pronat,
      burimiPronat,
      vizitat,
      burimiVizitat,
      shtoPronen,
      vendosVendndodhjen,
      vendosFotonEPrones,
      kerkoVizite,
      anuloVizite,
      pranoVizite,
      filloVizite,
      dergoRaportin,
      vendosRaportin,
      shqyrtoRastin,
      shenojPelqimin,
      rifresko,
    }),
    [
      pronat,
      burimiPronat,
      vizitat,
      burimiVizitat,
      shtoPronen,
      vendosVendndodhjen,
      vendosFotonEPrones,
      kerkoVizite,
      anuloVizite,
      pranoVizite,
      filloVizite,
      dergoRaportin,
      vendosRaportin,
      shqyrtoRastin,
      shenojPelqimin,
      rifresko,
    ],
  );

  return <DhenatContext.Provider value={vlera}>{children}</DhenatContext.Provider>;
}

export function useDhenat(): Dhenat {
  const vlera = useContext(DhenatContext);
  if (!vlera) throw new Error("useDhenat must be used inside DhenatProvider");
  return vlera;
}
