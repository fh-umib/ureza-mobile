import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import type { IconName } from "@/components/UrezaIcon";

import {
  AFATI_KUNDERSHTIMIT_ORE,
  CMIMI_EURO,
  CMIMI_I_PARE,
  CMIMI_URGJENT,
  KOMISIONI_PERQIND,
  PAKETAT,
  PJESA_E_MIKUT,
  PJESA_E_MIKUT_E_PARE,
  PJESA_E_MIKUT_URGJENT,
  PJESA_E_UREZES,
  RUAJTJA_DITE,
  ndarjaECmimit,
  type LlojiIPaketes,
} from "./kushtet";
import { lexo } from "./lexo";
import { useSesioni } from "./sesioni";
import { supabase } from "./supabase";
import { dataEPlote, dataMeOre, titulliIVizites, type LlojiVizites } from "./vizitat";

// The three-party contract of one visit: Urëza (the platform, F&T Hyseni), the Miku (who does the
// work) and the client (who orders it). The text follows the lawyer's draft of November 27, 2026
// ("Kontratë trepalëshe ... përmes platformës Urëza"), filled in with the data of the visit
// (supabase/besimi.sql and supabase/kontrata.sql). The client agrees when sending the request, the
// Miku before accepting it. Both read the same text, so change KONTRATA_VERSIONI whenever it changes.
//
// The lawyer's draft is preliminary: the data of the legal entity, the payment model and the
// liability still need his final review before real use.

export const KONTRATA_VERSIONI = "2026-11-28";

// ---------------------------------------------------------------------------------------------
// Who the Miku is (profiles.miku_lloji)

export type LlojiIMikut = "kompani" | "individ" | "student" | "mjeshter";

export const LLOJET_E_MIKUT: { vlera: LlojiIMikut; emri: string; pershkrimi: string; ikona: IconName }[] = [
  { vlera: "kompani", emri: "Kompani", pershkrimi: "Shoqëri tregtare e regjistruar në ARBK", ikona: "houses" },
  { vlera: "individ", emri: "Individ", pershkrimi: "Person fizik, pa biznes", ikona: "user" },
  { vlera: "student", emri: "Student", pershkrimi: "Punë me kohë të pjesshme", ikona: "book" },
  { vlera: "mjeshter", emri: "Mjeshtër", pershkrimi: "Me zanat: biznes individual, ose pa biznes", ikona: "key" },
];

// The Miku's status as the contract names it (art. 1.2): "Individ", "Biznes individual" or
// "Shoqëri tregtare". A student, or a craftsman without a business number, is an individual.
export function statusiLigjor(lloji: LlojiIMikut | null | undefined, nrb: string | null | undefined): string {
  if (lloji === "kompani") return "Shoqëri tregtare";
  if (lloji === "mjeshter" && nrb) return "Biznes individual";
  if (lloji) return "Individ";
  return "Pa përcaktuar";
}

export function emriILlojit(lloji: LlojiIMikut | null | undefined): string {
  return LLOJET_E_MIKUT.find((l) => l.vlera === lloji)?.emri ?? "Pa përcaktuar";
}

export type ProfiliIPunes = { lloji: LlojiIMikut | null; biznesi: string | null; nrb: string | null };

// The signed-in Miku's own work profile. `gati` is false while it loads or when the columns do not
// exist yet (supabase/besimi.sql not run).
export function useProfiliIPunes(): {
  profili: ProfiliIPunes | null;
  gati: boolean;
  ruaj: (p: ProfiliIPunes) => Promise<string | null>;
} {
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id ?? null;
  const [gjendja, setGjendja] = useState<{ uid: string | null; profili: ProfiliIPunes | null; gati: boolean }>({
    uid: null,
    profili: null,
    gati: false,
  });

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      let aktiv = true;
      void lexo<{ miku_lloji: LlojiIMikut | null; miku_biznesi: string | null; miku_nrb: string | null }[]>(
        supabase.from("profiles").select("miku_lloji, miku_biznesi, miku_nrb").eq("id", uid),
      ).then((r) => {
        if (!aktiv) return;
        if (r.tipi !== "ok" || r.data.length === 0) {
          setGjendja({ uid, profili: null, gati: false });
          return;
        }
        const x = r.data[0];
        setGjendja({ uid, profili: { lloji: x.miku_lloji, biznesi: x.miku_biznesi, nrb: x.miku_nrb }, gati: true });
      });
      return () => {
        aktiv = false;
      };
    }, [uid]),
  );

  const ruaj = useCallback(
    async (p: ProfiliIPunes): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      try {
        const { error } = await supabase
          .from("profiles")
          .update({ miku_lloji: p.lloji, miku_biznesi: p.biznesi, miku_nrb: p.nrb })
          .eq("id", uid);
        if (error) {
          if (error.code === "42703" || error.code === "PGRST204") {
            return "Profili i punës kërkon supabase/besimi.sql në Supabase.";
          }
          if (error.code === "23514") return "Kontrollo emrin e biznesit (2–80 shkronja) dhe numrin e biznesit (6–12 shifra).";
          return error.code ? error.message : "Nuk u lidh me serverin. Provo përsëri.";
        }
        setGjendja({ uid, profili: p, gati: true });
        return null;
      } catch {
        return "Nuk u lidh me serverin. Provo përsëri.";
      }
    },
    [uid],
  );

  const eTanishme = gjendja.uid === uid;
  return { profili: eTanishme ? gjendja.profili : null, gati: eTanishme && gjendja.gati, ruaj };
}

// ---------------------------------------------------------------------------------------------
// The party's own optional data for the contract (art. 1.2 and 1.3 of the draft): country of
// residence, address and personal number (supabase/kontrata.sql). Optional in the prototype, which
// uses synthetic data only; when filled in, it appears in the contracts of this person's visits.

export type TeDhenatPersonale = { shteti: string | null; adresa: string | null; nrPersonal: string | null };

export function useTeDhenatPersonale(): {
  dhenat: TeDhenatPersonale | null;
  gati: boolean; // false while loading, or when supabase/kontrata.sql has not been run
  ruaj: (t: TeDhenatPersonale) => Promise<string | null>;
} {
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id ?? null;
  const [gjendja, setGjendja] = useState<{ uid: string | null; dhenat: TeDhenatPersonale | null; gati: boolean }>({
    uid: null,
    dhenat: null,
    gati: false,
  });

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      let aktiv = true;
      void lexo<{ shteti: string | null; adresa: string | null; nr_personal: string | null }[]>(
        supabase.from("profiles").select("shteti, adresa, nr_personal").eq("id", uid),
      ).then((r) => {
        if (!aktiv) return;
        if (r.tipi !== "ok" || r.data.length === 0) {
          setGjendja({ uid, dhenat: null, gati: false });
          return;
        }
        const x = r.data[0];
        setGjendja({ uid, dhenat: { shteti: x.shteti, adresa: x.adresa, nrPersonal: x.nr_personal }, gati: true });
      });
      return () => {
        aktiv = false;
      };
    }, [uid]),
  );

  const ruaj = useCallback(
    async (t: TeDhenatPersonale): Promise<string | null> => {
      if (!uid) return "Hyr përsëri në llogari.";
      try {
        const { error } = await supabase
          .from("profiles")
          .update({ shteti: t.shteti, adresa: t.adresa, nr_personal: t.nrPersonal })
          .eq("id", uid);
        if (error) {
          if (error.code === "42703" || error.code === "PGRST204") return "Kjo kërkon supabase/kontrata.sql në Supabase.";
          if (error.code === "23514") {
            return "Kontrollo të dhënat: shteti 2–60 shkronja, adresa 5–150, numri personal 10 shifra.";
          }
          return error.code ? error.message : "Nuk u lidh me serverin. Provo përsëri.";
        }
        setGjendja({ uid, dhenat: t, gati: true });
        return null;
      } catch {
        return "Nuk u lidh me serverin. Provo përsëri.";
      }
    },
    [uid],
  );

  const eTanishme = gjendja.uid === uid;
  return { dhenat: eTanishme ? gjendja.dhenat : null, gati: eTanishme && gjendja.gati, ruaj };
}

// ---------------------------------------------------------------------------------------------
// The data of one contract (kontrata_e_vizites in supabase/besimi.sql)

export type PelqimiIVizituarit = "po" | "jo";

export type DhenatEKontrates = {
  vizitaId: string;
  kontrataNr: number | null; // null until supabase/kontrata.sql is run
  krijuarAt: string | null; // when the client sent the request
  pelqimiVizituarit: PelqimiIVizituarit | null; // the visited person's own consent (art. 11)
  pelqimiVizituaritAt: string | null;
  // the parties' optional data; null when not filled in, or not shown to this reader
  klientiShteti: string | null;
  klientiAdresa: string | null;
  klientiNrPersonal: string | null;
  mikuShteti: string | null;
  mikuAdresa: string | null;
  mikuNrPersonal: string | null;
  lloji: LlojiVizites;
  data: string;
  udhezime: string;
  pronaEmri: string;
  pronaVendi: string;
  klientiEmri: string | null;
  pelqimiAt: string | null;
  mikuEmri: string | null;
  mikuLloji: LlojiIMikut | null;
  mikuBiznesi: string | null;
  mikuNrb: string | null;
  mikuVerifikuarAt: string | null;
  kontrataPranuarAt: string | null;
  // the price of this visit and its package (supabase/paketat.sql); the screens take them from
  // the visit, since the contract function does not return them. Missing: a single 15 € visit.
  cmimi?: number;
  paketa?: LlojiIPaketes | null;
};

// "15 € për vizitën e kryer (12 € për Mikun, …)", or the same for a visit of a package.
export function cmimiIKontrates(d: Pick<DhenatEKontrates, "cmimi" | "paketa">): {
  cmimi: number;
  tekst: string;
  ndarja: string;
} {
  const cmimi = d.cmimi ?? CMIMI_EURO;
  const paketa = d.paketa ? ` (paketa “${PAKETAT[d.paketa].emri}”)` : cmimi === CMIMI_URGJENT ? " (vizitë urgjente)" : "";
  return { cmimi, tekst: `${cmimi} €${paketa}`, ndarja: ndarjaECmimit(cmimi).tekst };
}

type NgaServeri = {
  vizita_id: string;
  kontrata_nr?: number | null;
  krijuar_at?: string | null;
  pelqimi_vizituarit?: PelqimiIVizituarit | null;
  pelqimi_vizituarit_at?: string | null;
  klienti_shteti?: string | null;
  klienti_adresa?: string | null;
  klienti_nr_personal?: string | null;
  miku_shteti?: string | null;
  miku_adresa?: string | null;
  miku_nr_personal?: string | null;
  lloji: LlojiVizites;
  data: string;
  udhezime: string;
  prona_emri: string;
  prona_vendi: string;
  klienti_emri: string | null;
  pelqimi_at: string | null;
  miku_emri: string | null;
  miku_lloji: LlojiIMikut | null;
  miku_biznesi: string | null;
  miku_nrb: string | null;
  miku_verifikuar_at: string | null;
  kontrata_pranuar_at: string | null;
};

export type Kontrata = { burimi: "duke_ngarkuar" | "supabase" | "mungon"; dhenat: DhenatEKontrates | null };

// Reads the contract of a visit. "mungon": the function does not exist yet (besimi.sql not run)
// or this user may not read it; the screens then build it from what they already know.
export function useKontrata(vizitaId: string | null): Kontrata {
  const [gjendja, setGjendja] = useState<{ id: string | null } & Kontrata>({
    id: null,
    burimi: "duke_ngarkuar",
    dhenat: null,
  });

  useFocusEffect(
    useCallback(() => {
      if (!vizitaId) return;
      let aktiv = true;
      void lexo<NgaServeri | null>(supabase.rpc("kontrata_e_vizites", { vid: vizitaId })).then((r) => {
        if (!aktiv) return;
        if (r.tipi !== "ok" || !r.data) {
          setGjendja({ id: vizitaId, burimi: "mungon", dhenat: null });
          return;
        }
        const x = r.data;
        setGjendja({
          id: vizitaId,
          burimi: "supabase",
          dhenat: {
            vizitaId: x.vizita_id,
            kontrataNr: x.kontrata_nr ?? null,
            krijuarAt: x.krijuar_at ?? null,
            pelqimiVizituarit: x.pelqimi_vizituarit ?? null,
            pelqimiVizituaritAt: x.pelqimi_vizituarit_at ?? null,
            klientiShteti: x.klienti_shteti ?? null,
            klientiAdresa: x.klienti_adresa ?? null,
            klientiNrPersonal: x.klienti_nr_personal ?? null,
            mikuShteti: x.miku_shteti ?? null,
            mikuAdresa: x.miku_adresa ?? null,
            mikuNrPersonal: x.miku_nr_personal ?? null,
            lloji: x.lloji,
            data: x.data,
            udhezime: x.udhezime,
            pronaEmri: x.prona_emri,
            pronaVendi: x.prona_vendi,
            klientiEmri: x.klienti_emri,
            pelqimiAt: x.pelqimi_at,
            mikuEmri: x.miku_emri,
            mikuLloji: x.miku_lloji,
            mikuBiznesi: x.miku_biznesi,
            mikuNrb: x.miku_nrb,
            mikuVerifikuarAt: x.miku_verifikuar_at,
            kontrataPranuarAt: x.kontrata_pranuar_at,
          },
        });
      });
      return () => {
        aktiv = false;
      };
    }, [vizitaId]),
  );

  return gjendja.id === vizitaId ? { burimi: gjendja.burimi, dhenat: gjendja.dhenat } : { burimi: "duke_ngarkuar", dhenat: null };
}

// ---------------------------------------------------------------------------------------------
// The text of the contract

export type NeniIKontrates = { titulli: string; pikat: string[] };

// Urëza as a party (art. 1.1). F&T Hyseni is not a registered entity yet: the lawyer still has to
// confirm the data of the legal entity.
export const PALA_UREZA = "URËZA, platformë mobile e administruar nga F&T Hyseni (Flutura Hyseni dhe Tringa Hyseni)";

// "Ref.: 0007/2026", from the number the database gives every request (supabase/kontrata.sql).
// Before that file is run there is no number yet, so the start of the visit id stands in for it.
export function numriIKontrates(d: Pick<DhenatEKontrates, "kontrataNr" | "krijuarAt" | "vizitaId">): string {
  if (d.kontrataNr === null) return `URZ-${d.vizitaId.slice(0, 8).toUpperCase()}`;
  const viti = (d.krijuarAt ? new Date(d.krijuarAt) : new Date()).getFullYear();
  return `${String(d.kontrataNr).padStart(4, "0")}/${viti}`;
}

// "Dren, individ" · "Ndërtimi Sh.p.k. (Nr. i biznesit 811234567), shoqëri tregtare, përfaqësuar nga Dren"
export function paleMiku(d: Pick<DhenatEKontrates, "mikuEmri" | "mikuLloji" | "mikuBiznesi" | "mikuNrb">): string {
  const emri = d.mikuEmri ?? "Miku";
  const statusi = statusiLigjor(d.mikuLloji, d.mikuNrb).toLowerCase();
  if (d.mikuLloji === "kompani" && d.mikuBiznesi) {
    return `${d.mikuBiznesi}${d.mikuNrb ? ` (Nr. i biznesit ${d.mikuNrb})` : ""}, ${statusi}, përfaqësuar nga ${emri}`;
  }
  if (d.mikuLloji === "mjeshter" && d.mikuBiznesi) {
    return `${emri}, ${statusi} (${d.mikuBiznesi}${d.mikuNrb ? `, Nr. i biznesit ${d.mikuNrb}` : ""})`;
  }
  if (d.mikuLloji) return `${emri}, ${statusi}${d.mikuLloji === "student" ? " (student)" : ""}`;
  return emri;
}

// The optional data of a party, in one line for the contract: "Shteti: Gjermani · Adresa: … ·
// Nr. personal: …". Empty when nothing was filled in.
export function teDhenatEPales(shteti: string | null, adresa: string | null, nrPersonal: string | null): string {
  return [
    shteti ? `Shteti i vendbanimit: ${shteti}` : null,
    adresa ? `Adresa: ${adresa}` : null,
    nrPersonal ? `Nr. personal: ${nrPersonal}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

// The declarations each party confirms (the end of the draft).
export const DEKLARATA_E_KLIENTIT =
  "Pranoj kushtet e kësaj kontrate, kërkoj realizimin e shërbimit të përshkruar dhe pajtohem me çmimin dhe mënyrën e pagesës.";
export const DEKLARATA_E_MIKUT =
  "Pranoj kushtet e kësaj kontrate dhe obligohem ta realizoj shërbimin sipas marrëveshjes.";

export const LIGJET =
  "Ligji Nr. 03/L-212 i Punës, Ligji Nr. 04/L-077 për Marrëdhëniet e Detyrimeve, Ligji Nr. 06/L-034 për Mbrojtjen e Konsumatorit, Ligji Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale, Ligji Nr. 08/L-022 për Identifikimin Elektronik dhe Shërbimet e Besuara në Transaksionet Elektronike dhe Ligji Nr. 10/L-026 për Shërbimet e Pagesave";

function pikePas(t: string): string {
  return t ? ` ${t}.` : "";
}

export function nenetEKontrates(d: DhenatEKontrates): NeniIKontrates[] {
  const kujdes = d.lloji === "kujdes";
  return [
    {
      titulli: "Neni 1 · Palët",
      pikat: [
        `1.1. Urëza – platforma: ${PALA_UREZA}, që ndërmjetëson, organizon dhe administron kërkesat për vizita dhe verifikime përmes aplikacionit.`,
        `1.2. Miku – punëkryesi: ${paleMiku(d)}.${pikePas(teDhenatEPales(d.mikuShteti, d.mikuAdresa, d.mikuNrPersonal))} Ofron dhe realizon shërbimin e kërkuar nga Klienti.`,
        `1.3. Klienti – përfituesi dhe urdhërdhënësi: ${d.klientiEmri ?? "Klienti i Urëzës"}.${pikePas(teDhenatEPales(d.klientiShteti, d.klientiAdresa, d.klientiNrPersonal))} E porosit shërbimin për vete ose në interes të personave të tjerë, me autorizimin e nevojshëm.`,
        "Të tria palët, kur përmenden së bashku, quhen Palët Kontraktuese. Kontaktet e plota të palëve ruhen në llogaritë e tyre në Urëza.",
      ],
    },
    {
      titulli: "Neni 2 · Objekti dhe qëllimi",
      pikat: [
        "2.1. Kontrata rregullon të drejtat dhe detyrimet e palëve për kërkimin, ndërmjetësimin, organizimin, realizimin, dokumentimin dhe pagesën e shërbimit të porositur përmes Urëzës.",
        "2.2. Urëza e mundëson lidhjen ndërmjet Klientit dhe Mikut, administrimin e kërkesës, komunikimin, dokumentimin elektronik dhe procesin e pagesës.",
        "2.3. Miku obligohet ta realizojë shërbimin sipas përshkrimit, udhëzimeve dhe kushteve të kësaj kontrate.",
        "2.4. Klienti siguron informacionet, autorizimet dhe pagesën për realizimin e shërbimit.",
        "2.5. Kontrata vlen për këtë shërbim konkret. Çdo shërbim tjetër ose ndryshim thelbësor konfirmohet nga palët përmes aplikacionit.",
      ],
    },
    {
      titulli: "Neni 3 · Shërbimi",
      pikat: [
        `3.1. Lloji: ${titulliIVizites(d.lloji)}. Lokacioni: “${d.pronaEmri}”, ${d.pronaVendi}. Data: ${dataEPlote(d.data)}, ndërmjet orës 08:00 dhe 20:00. Udhëzimet e Klientit: “${d.udhezime}”. Dëshmitë: GPS, fotografi nga kamera dhe raport; shënim zanor kur Miku e regjistron. Çmimi: ${cmimiIKontrates(d).tekst}.`,
        "3.2. Miku e realizon shërbimin sipas kërkesës së pranuar dhe e dorëzon raportin përfundimtar përmes aplikacionit.",
        "3.3. Raporti përmban vendndodhjen GPS, fotografitë, gjendjen e konstatuar, shënimin zanor kur ka të tillë dhe informacione të tjera relevante.",
        "3.4. Miku nuk ndërmerr veprime jashtë kërkesës, nuk bën riparime, nuk merr sende nga prona dhe nuk e ndryshon atë pa autorizim të veçantë.",
        "3.5. Vizita dhe dokumentimi nuk janë ekspertizë teknike, vlerësim profesional i strukturës, shërbim mjekësor ose certifikim i gjendjes së pronës.",
      ],
    },
    {
      titulli: "Neni 4 · Detyrimet e Urëzës",
      pikat: [
        "4.1. Urëza përgjigjet për administrimin dhe funksionimin e platformës.",
        "4.2. Urëza mundëson regjistrimin dhe komunikimin e palëve; paraqitjen dhe administrimin e kërkesave; verifikimin e identitetit dhe dokumentacionit të Mikut; dokumentimin elektronik të kërkesës, pranimit dhe realizimit; shqyrtimin e kundërshtimeve; pagesën përmes ofruesit të autorizuar; mbrojtjen e të dhënave; dhe informimin e palëve për kushtet, çmimet dhe komisionet.",
        "4.3. Urëza nuk është ofruesi fizik i shërbimit dhe nuk e kryen vetë vizitën.",
        "4.4. Urëza nuk garanton gjendjen faktike të pronës ose saktësinë absolute të çdo deklarate të Mikut.",
        "4.5. Urëza nuk e përjashton përgjegjësinë për veprimet dhe mosveprimet e veta, përfshirë sigurinë e të dhënave dhe administrimin e pagesave.",
        "4.6. Verifikimi i Mikut kontrollon elementet e procedurës së verifikimit dhe nuk është garanci absolute për aftësitë, sjelljen ose korrektësinë e tij.",
      ],
    },
    {
      titulli: "Neni 5 · Të drejtat dhe detyrimet e Mikut",
      pikat: [
        "5.1. Miku e realizon shërbimin personalisht ose përmes personave të autorizuar; paraqitet në lokacion dhe kohë; vepron me profesionalizëm dhe kujdes; respekton udhëzimet dhe kufijtë e autorizimit; dokumenton vizitën me dëshmi reale; nuk manipulon dëshmitë; ruan konfidencialitetin; nuk i përdor të dhënat e Klientit për qëllime të tjera; raporton menjëherë çdo dëmtim, incident ose rrezik; dhe nuk merr asnjë send pa autorizim.",
        "5.2. Miku ka të drejtë t'i pranojë ose t'i refuzojë kërkesat.",
        "5.3. Miku ka të drejtë ta ndërpresë vizitën kur rrezikohet siguria, shëndeti ose integriteti i tij apo i të tjerëve.",
        d.mikuLloji === "kompani"
          ? "5.4. Si shoqëri tregtare, Miku përgjigjet për punonjësit ose personat që angazhon, sipas legjislacionit në fuqi."
          : "5.4. Si individ, Miku përgjigjet për obligimet e veta ligjore, profesionale dhe tatimore.",
      ],
    },
    {
      titulli: "Neni 6 · Të drejtat dhe detyrimet e Klientit",
      pikat: [
        "6.1. Klienti jep informacione të sakta; e përcakton qartë lokacionin, datën dhe natyrën e shërbimit; siguron autorizimin për hyrje; e informon Mikun për rreziqet e njohura; siguron pëlqimin e personave të tretë; e kryen pagesën; dhe e shqyrton raportin brenda afatit.",
        "6.2. Klienti ka të drejtë ta kërkojë shërbimin sipas specifikimeve të pranuara.",
        "6.3. Klienti ka të drejtë ta pranojë, ta kundërshtojë ose të kërkojë sqarime për raportin.",
        "6.4. Klienti ka të drejtë të kërkojë kompensim për dëmet, sipas kësaj kontrate dhe ligjit.",
      ],
    },
    {
      titulli: "Neni 7 · Çmimi, pagesa dhe komisioni",
      pikat: [
        "7.1. Çmimi caktohet paraprakisht dhe i tregohet Klientit para konfirmimit të porosisë.",
        "7.2. Pagesa bëhet përmes sistemit të pagesave të integruar në Urëza, nëpërmjet një ofruesi të autorizuar të shërbimeve të pagesave.",
        (d.cmimi ?? CMIMI_EURO) === CMIMI_EURO
          ? `7.3–7.4. Pagesa ndahet sipas komisionit: çmimi ${CMIMI_EURO} €, komisioni i Urëzës ${KOMISIONI_PERQIND}% (${PJESA_E_UREZES} €), shuma bruto për Mikun ${PJESA_E_MIKUT} €.`
          : d.cmimi === CMIMI_URGJENT
            ? `7.3–7.4. Pagesa ndahet sipas komisionit: çmimi i vizitës urgjente (sot ose nesër) ${CMIMI_URGJENT} €, komisioni i Urëzës ${KOMISIONI_PERQIND}% (${CMIMI_URGJENT - PJESA_E_MIKUT_URGJENT} €), shuma bruto për Mikun ${PJESA_E_MIKUT_URGJENT} €.`
            : d.cmimi === CMIMI_I_PARE
              ? `7.3–7.4. Pagesa ndahet sipas ofertës së vizitës së parë: çmimi ${CMIMI_I_PARE} €, shuma bruto për Mikun ${PJESA_E_MIKUT_E_PARE} €, pjesa e Urëzës ${CMIMI_I_PARE - PJESA_E_MIKUT_E_PARE} €.`
              : `7.3–7.4. Pagesa ndahet sipas komisionit: çmimi i kësaj vizite në paketë ${d.cmimi} €, shuma bruto për Mikun ${PJESA_E_MIKUT} €, komisioni i Urëzës ${ndarjaECmimit(d.cmimi ?? CMIMI_EURO).urezes} € (zbritja e paketës është nga komisioni i Urëzës).`,
        "7.5. Tarifat e procesimit dhe çdo kosto shtesë tregohen qartë para konfirmimit.",
        "7.6–7.7. Miku e autorizon transferimin e shumës së tij përmes mekanizmit të autorizuar, pas konfirmimit të përfundimit të shërbimit.",
        "7.8. Në rast kundërshtimi, rimbursimi ose kontesti, pagesa trajtohet sipas nenit 14 dhe kushteve të ofruesit të pagesave.",
        "7.9. Urëza nuk ushtron veprimtari të licencuar të pagesave pa autorizim ligjor. Deri në integrimin e ofruesit, në prototip pagesa bëhet jashtë aplikacionit.",
      ],
    },
    {
      titulli: "Neni 8 · Faturimi dhe tatimet",
      pikat: [
        "8.1. Miku, si kryerës i shërbimit, e faturon shërbimin ndaj Klientit sipas statusit të tij juridik.",
        "8.2. Urëza e faturon komisionin ndaj Mikut.",
        "8.3. Secila palë përgjigjet për detyrimet e veta tatimore.",
        "8.4. Dëshmia elektronike e pagesës nuk e zëvendëson faturën tatimore kur ligji e kërkon.",
      ],
    },
    {
      titulli: "Neni 9 · Përgjegjësia për dëmet",
      pikat: [
        "9.1. Miku përgjigjet për dëmet materiale dhe pasojat e tjera të kompensueshme që i shkakton Klientit ose personave të tretë, kur ato vijnë nga veprimet ose mosveprimet e tij të kundërligjshme dhe me faj.",
        "9.2. Përgjegjësia e Mikut për dëmin me dashje ose nga pakujdesia e rëndë nuk mund të përjashtohet paraprakisht.",
        "9.3. Për dëmin nga pakujdesia e rëndomtë, përgjegjësia dhe kompensimi caktohen sipas Ligjit Nr. 04/L-077 për Marrëdhëniet e Detyrimeve dhe rrethanave të rastit.",
        "9.4. Dëmi dokumentohet me fotografi, raporte, komunikime dhe prova të tjera.",
        "9.5. Miku nuk përgjigjet për dëmet që ekzistonin para vizitës, përveç nëse i ka shkaktuar ose përkeqësuar.",
        "9.6. Urëza përgjigjet për dëmet nga veprimet ose mosveprimet e saj të kundërligjshme.",
        "9.7. Asnjë palë nuk e përjashton përgjegjësinë që ligji nuk lejon të kufizohet.",
      ],
    },
    {
      titulli: "Neni 10 · Çelësat, kodet dhe hyrja",
      pikat: [
        "10.1. Kur hyrja bëhet me çelës, kod ose mënyrë tjetër, Klienti e autorizon Mikun ta përdorë vetëm për këtë shërbim.",
        "10.2. Miku nuk e kopjon, nuk e fotografon dhe nuk e shpërndan çelësin ose kodin; nuk ia jep askujt; e mbyll pronën pas vizitës; e kthen çelësin sipas marrëveshjes; dhe njofton menjëherë për humbje ose keqpërdorim.",
        "10.3. Miku përgjigjet për dëmet nga përdorimi i paautorizuar i mjeteve të hyrjes, kur ka faj dhe lidhje shkakësore.",
        "10.4. Klienti e ndërron kodin e hyrjes pas vizitës, kur kjo është e mundur dhe e nevojshme.",
      ],
    },
    {
      titulli: "Neni 11 · Vizitat te prindërit dhe personat e tretë",
      pikat: [
        "11.1. Kur kërkon vizitë te prindi, familjari ose personi tjetër, Klienti e informon paraprakisht personin për qëllimin e vizitës.",
        "11.2. Pëlqimi i Klientit nuk e zëvendëson pëlqimin e vetë personit për hyrjen në hapësirën e tij, fotografimin ose incizimin.",
        "11.3. Miku e merr dhe e shënon pëlqimin e personit veçmas në aplikacion, para fotove dhe zërit.",
        "11.4. Nëse personi e refuzon vizitën ose fotografimin, Miku e respekton dhe e njofton Klientin.",
        "11.5. Shërbimi nuk përfshin kujdes mjekësor, diagnostikim, trajtim ose përgjegjësi për shëndetin e personit.",
        ...(kujdes && d.pelqimiVizituarit
          ? [
              d.pelqimiVizituarit === "po"
                ? `Në këtë vizitë personi pajtua me vizitën, fotot dhe zërin${d.pelqimiVizituaritAt ? ` (${dataMeOre(d.pelqimiVizituaritAt)})` : ""}.`
                : `Në këtë vizitë personi e refuzoi vizitën${d.pelqimiVizituaritAt ? ` (${dataMeOre(d.pelqimiVizituaritAt)})` : ""}; Miku u ndal.`,
            ]
          : []),
      ],
    },
    {
      titulli: "Neni 12 · Siguria dhe kufijtë",
      pikat: [
        "12.1–12.2. Miku nuk detyrohet të rrezikojë veten ose të tjerët, të hyjë në hapësira të rrezikshme, të hipë në çati, të ndërhyjë në instalime elektrike ose të bëjë punë pa kualifikim.",
        "12.3. Pjesa që nuk realizohet për arsye sigurie shënohet në raport dhe i komunikohet Klientit.",
        "12.4. Kur shërbimi kërkon licencë, Miku e posedon dhe e mban në fuqi.",
      ],
    },
    {
      titulli: "Neni 13 · Të dhënat personale",
      pikat: [
        "13.1. Palët veprojnë sipas Ligjit Nr. 06/L-082 për Mbrojtjen e të Dhënave Personale.",
        "13.2–13.3. Përpunohen emri dhe kontaktet, adresa dhe lokacioni i pronës, GPS-i i vizitës, fotot dhe zëri, raportet dhe të dhënat e pagesës, vetëm për shërbimin, dokumentimin, pagesat, ankesat dhe detyrimet ligjore.",
        "13.4. GPS-i i Mikut regjistrohet vetëm gjatë vizitës, kurrë në sfond.",
        "13.5. Fotot dhe incizimet nuk publikohen dhe nuk u jepen personave të paautorizuar.",
        `13.6–13.7. Të dhënat e vizitës ruhen deri në ${RUAJTJA_DITE} ditë pas përfundimit, përveç kur ka kundërshtim, kontest ose detyrim ligjor; dokumentet financiare sipas ligjit.`,
        "13.8. Urëza e publikon Njoftimin për privatësi në aplikacion.",
        "13.9. Pëlqimi për fotografim dhe incizim jepet veçmas dhe qartë.",
      ],
    },
    {
      titulli: "Neni 14 · Raporti dhe kundërshtimi",
      pikat: [
        "14.1. Pas shërbimit, Miku e dorëzon raportin përmes aplikacionit.",
        `14.2–14.3. Klienti mund ta kundërshtojë raportin brenda ${AFATI_KUNDERSHTIMIT_ORE} orëve nga pranimi, me arsyet dhe dëshmitë, pa i humbur të drejtat ligjore për ankesa të mëvonshme.`,
        "14.4. Administratori i Urëzës e shqyrton kundërshtimin duke analizuar dokumentacionin dhe komunikimet.",
        "14.5. Urëza mund të propozojë: a) miratimin e raportit; b) përsëritjen e shërbimit pa pagesë shtesë; c) rimbursimin e plotë ose të pjesshëm; d) një zgjidhje tjetër me pajtimin e palëve.",
        "14.6–14.7. Ky shqyrtim nuk është vendim gjyqësor ose arbitrazh. Palët ruajnë të drejtën t'u drejtohen organeve kompetente.",
      ],
    },
    {
      titulli: "Neni 15 · Anulimi dhe rimbursimi",
      pikat: [
        "15.1. Klienti e anulon kërkesën falas para se ta pranojë Miku.",
        "15.2. Pas pranimit, anulimi trajtohet sipas kushteve në aplikacion dhe ligjit për mbrojtjen e konsumatorit.",
        "15.3. Nëse Miku nuk e realizon shërbimin pa arsye, Klienti rimbursohet.",
        "15.4. Për forcë madhore ose rrezik sigurie, palët mund ta shtyjnë ose ta anulojnë vizitën.",
        "15.5. Kur Klienti është konsumator dhe kontrata lidhet në distancë, vlejnë të drejtat e tërheqjes sipas Ligjit për Mbrojtjen e Konsumatorit.",
        "15.6. Rimbursimi bëhet në kanalin nga i cili u pagua.",
      ],
    },
    {
      titulli: "Neni 16 · Statusi i pavarur i Mikut",
      pikat: [
        "16.1–16.3. Miku vepron si ofrues i pavarur dhe jo si punonjës i Urëzës. Kontrata nuk krijon automatikisht marrëdhënie pune, partneritet ose përfaqësim.",
        "16.2. Miku i pranon ose i refuzon kërkesat dhe e cakton vetë disponueshmërinë.",
        "16.4. Nëse mënyra reale e punës krijon marrëdhënie pune, zbatohen dispozitat detyruese të Ligjit të Punës.",
        "16.5. Miku përgjigjet për regjistrimin, licencimin dhe deklarimin tatimor të aktivitetit të tij.",
      ],
    },
    {
      titulli: "Neni 17 · Konfidencialiteti",
      pikat: [
        "17.1–17.2. Palët i ruajnë si konfidenciale informacionet e kontratës dhe nuk i përdorin të dhënat, adresën ose fotot jashtë shërbimit.",
        "17.3. Miku nuk e kontakton Klientin për qëllime komerciale të palidhura me shërbimin.",
        "17.4. Konfidencialiteti vazhdon edhe pas përfundimit të kontratës.",
      ],
    },
    {
      titulli: "Neni 18 · Ligji dhe mosmarrëveshjet",
      pikat: [
        "18.1. Kontrata rregullohet nga legjislacioni i Republikës së Kosovës, për aq sa e lejojnë rregullat e konfliktit të ligjeve.",
        "18.2–18.3. Palët përpiqen t'i zgjidhin mosmarrëveshjet me marrëveshje; përndryshe i drejtohen gjykatës kompetente.",
        "18.4. Klienti konsumator me vendbanim jashtë Kosovës nuk e humb mbrojtjen detyruese të shtetit të vet.",
      ],
    },
    {
      titulli: "Neni 19 · Pranimi elektronik",
      pikat: [
        "19.1. Kontrata lidhet në mënyrë elektronike përmes Urëzës.",
        "19.2. Klienti e pranon kur e konfirmon kërkesën, pasi të jetë informuar për kushtet dhe çmimin.",
        "19.3. Miku e pranon para pranimit përfundimtar të vizitës.",
        "19.4–19.5. Urëza ruan identitetin e përdoruesit, datën dhe orën, versionin, përmbajtjen e pranuar, numrin unik të kontratës dhe hash-in e dokumentit, si dëshmi e lidhjes së marrëveshjes.",
        "19.6. Çdo ndryshim i kushteve pranohet nga palët përmes aplikacionit.",
      ],
    },
    {
      titulli: "Neni 20 · Dispozitat përfundimtare",
      pikat: [
        "20.1. Kontrata hyn në fuqi pasi ta pranojnë Klienti dhe Miku përmes Urëzës.",
        "20.2–20.3. Vlen vetëm për shërbimin e nenit 3. Ndryshimi i shërbimit, çmimit ose kushteve kërkon pajtimin e palëve.",
        "20.4. Nëse një dispozitë shpallet e pavlefshme, të tjerat mbeten në fuqi.",
        "20.5. Kontrata gjenerohet elektronikisht dhe secila palë e merr një kopje.",
      ],
    },
  ];
}
