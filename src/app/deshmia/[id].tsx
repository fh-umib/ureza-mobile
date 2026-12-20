import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { GpsKrahasimi, krahasimiIGps } from "@/components/GpsKrahasimi";
import { HartaEDeshmise } from "@/components/HartaEDeshmise";
import { ListaEKontrollit } from "@/components/ListaEKontrollit";
import { LojtariZanor } from "@/components/LojtariZanor";
import { KontrolliIFotoveAI, ListaEKerkesesAI } from "@/components/NdihmaAI";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIFaqes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { useDeshmite, type Deshmi, type PerdorimiIDeshmive } from "@/lib/deshmite";
import { bejFoto, merrVendndodhjen } from "@/lib/kapja";
import type { Prona } from "@/lib/pronat";
import {
  draftIBosh,
  draftIRefuzimit,
  draftNgaRaporti,
  kontrolloDraftin,
  MUNGON_RAPORTET,
  useRaporti,
  type DraftIRaportit,
} from "@/lib/raporti";
import { dataMeOre, kohezgjatjaNeTekst, oraNeTekst, titulliIVizites, type Vizita } from "@/lib/vizitat";

// "Dëshmia e vizitës" (design: Dëshmia): the Miku, on site, collects a GPS position, live
// photos and a voice note, confirms they are from today's visit and sends them. On a visit to a
// parent the Miku first records whether the person agrees (art. 11 of the contract,
// supabase/kontrata.sql): photos and the voice note come only after a yes; after a no the Miku
// stops and sends the GPS and the report only.

const MAKS_FOTO = 6;
const MAKS_ZE_SEKONDA = 120;
const MIN_ZE_SEKONDA = 2;
const SAKTESIA_E_DOBET_M = 100; // above this the GPS position is called weak
const MIME_I_ZANIT = Platform.OS === "web" ? "audio/webm" : "audio/mp4";

export default function Deshmia() {
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vizitat, pronat, burimiVizitat, dergoRaportin } = useDhenat();
  const d = useDeshmite(id);
  const raporti = useRaporti(id);
  const [draft, setDraft] = useState<DraftIRaportit | null>(null);
  const [konfirmuar, setKonfirmuar] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  const vizita = vizitat.find((v) => v.id === id);
  const prona = vizita ? pronat.find((p) => p.id === vizita.pronaId) : undefined;
  const mbrapa = { etiketa: "Kthehu", onPress: () => router.back() };

  // the checklist starts from the saved report (when the Miku comes back) or empty; set while
  // rendering, once the visit and the report are known
  if (vizita && draft === null && raporti.burimi !== "duke_ngarkuar") {
    setDraft(raporti.raporti ? draftNgaRaporti(raporti.raporti, vizita.lloji) : draftIBosh(vizita.lloji));
  }

  if (!vizita) {
    return (
      <EkraniMeHero kicker="MIKU · NË TERREN" title="Dëshmia e vizitës" kthehu={mbrapa}>
        {burimiVizitat === "duke_ngarkuar" ? (
          <SkeletiIFaqes rreshta={2} />
        ) : (
          <GjendjaBosh
            toni="gabim"
            ikona="warning"
            titulli="Kjo vizitë nuk u gjet"
            teksti="Kthehu te Kërkesat dhe hape përsëri vizitën."
            veprimi={{ etiketa: "Kthehu", onPress: mbrapa.onPress }}
          />
        )}
      </EkraniMeHero>
    );
  }

  // the consent step exists once supabase/kontrata.sql is run (the visit then has a number)
  const kerkonPelqim = vizita.lloji === "kujdes" && (vizita.kontrataNr !== null || vizita.id.startsWith("lokal-"));
  const pelqimi = kerkonPelqim ? vizita.pelqimiVizituarit : "po";
  // the voice note is optional (decided on 11 Dec 2026): GPS and at least one photo are enough
  const gatshme = d.gps !== null && (pelqimi === "jo" || (pelqimi === "po" && d.fotot.length > 0));
  const mundetTeDergoje = gatshme && konfirmuar && !duke;
  // the report is required where it can be saved; before supabase/raportet.sql it is skipped
  const meRaport = raporti.burimi === "supabase" || raporti.burimi === "lokal";
  const kontrolli = meRaport && draft ? kontrolloDraftin(draft, vizita.lloji) : null;
  const raportiPlote = kontrolli !== null && "raporti" in kontrolli;

  // the steps in their fixed order (consent → GPS → photo → voice → checklist → send); the first
  // required one not done yet is "now", so on site the Miku always sees the one thing to do next.
  // The voice note is optional: it is shown in the row but never blocks the next step.
  const hapat: HapiIDeshmise[] = [
    ...(kerkonPelqim ? [{ id: "pelqimi" as const, emri: "Pëlqimi", ikona: "user" as const, gati: pelqimi !== null }] : []),
    { id: "gps", emri: "GPS", ikona: "pin", gati: d.gps !== null },
    ...(pelqimi === "jo"
      ? []
      : [
          { id: "foto" as const, emri: "Foto", ikona: "camera" as const, gati: d.fotot.length > 0 },
          { id: "ze" as const, emri: "Zë", ikona: "mic" as const, gati: d.zeri !== null, opsional: true },
        ]),
    ...(meRaport ? [{ id: "raporti" as const, emri: "Raporti", ikona: "list" as const, gati: raportiPlote }] : []),
    { id: "dergo", emri: "Dërgo", ikona: "arrow", gati: false },
  ];
  const tani = hapat.find((h) => !h.gati && !h.opsional)?.id ?? "dergo";
  const nr = (id: IdEHapit) => hapat.findIndex((h) => h.id === id) + 1;

  async function dergo() {
    if (!vizita || !mundetTeDergoje) return;
    setGabim(null);
    if (kontrolli && "gabim" in kontrolli) {
      setGabim(kontrolli.gabim);
      return;
    }
    if (raporti.burimi === "pa_lidhje") {
      setGabim("Raporti nuk u ngarkua. Kontrollo internetin dhe provo përsëri.");
      void raporti.rifresko();
      return;
    }
    if (meRaport && !kontrolli) {
      setGabim("Raporti po ngarkohet. Provo pas një çasti.");
      return;
    }
    setDuke(true);
    if (kontrolli) {
      const ruajtur = await raporti.ruaj(kontrolli.raporti);
      if (ruajtur) {
        setDuke(false);
        setGabim(ruajtur);
        return;
      }
    }
    const mesazh = await dergoRaportin(vizita.id);
    setDuke(false);
    if (mesazh) {
      setGabim(mesazh);
      return;
    }
    toast.sukses("Raporti u dërgua te klienti.");
    router.back();
  }

  return (
    <EkraniMeHero
      kicker="MIKU · NË TERREN"
      title="Dëshmia e vizitës"
      subtitle={`${titulliIVizites(vizita.lloji)} · ${prona?.emri ?? "Prona"}`}
      kthehu={mbrapa}
    >
      {vizita.statusi !== "vizita" ? (
        <View style={styles.karta}>
          <Text style={styles.titulli}>Dëshmitë nuk mblidhen tani</Text>
          <Text style={styles.tekst}>
            {vizita.statusi === "pranuar"
              ? "Fillo vizitën nga faqja e vizitës kur të jesh te prona."
              : "Dëshmitë e kësaj vizite janë dërguar."}
          </Text>
        </View>
      ) : (
        <>
          <ProgresiIHapave hapat={hapat} tani={tani} />
          <ListaEKerkesesAI vizitaId={vizita.id} kerkesa={vizita.udhezime} />

          {raporti.burimi === "mungon" ? (
            <View style={styles.shenim}>
              <UrezaIcon name="warning" size={20} color={colors.petrol} />
              <Text style={styles.shenimText}>{MUNGON_RAPORTET} Deri atëherë dërgohen vetëm dëshmitë.</Text>
            </View>
          ) : null}

          {d.burimi === "mungon" ? (
            <View style={styles.shenim}>
              <UrezaIcon name="warning" size={20} color={colors.petrol} />
              <Text style={styles.shenimText}>
                Dëshmitë nuk ruhen ende. Ekzekuto supabase/deshmia.sql në Supabase dhe kthehu këtu.
              </Text>
            </View>
          ) : null}
          {d.burimi === "pa_lidhje" ? (
            <View style={styles.karta}>
              <Text style={styles.titulli}>Dëshmitë nuk u ngarkuan</Text>
              <Text style={styles.tekst}>Nuk u lidh me serverin. Kontrollo internetin dhe provo përsëri.</Text>
              <Pressable style={styles.dytesor} onPress={() => void d.rifresko()} accessibilityRole="button">
                <Text style={styles.dytesorText}>Provo përsëri</Text>
              </Pressable>
            </View>
          ) : null}
          {d.burimi === "duke_ngarkuar" ? <ActivityIndicator color={colors.petrol} /> : null}

          {d.burimi === "supabase" || d.burimi === "lokal" ? (
            <>
              {kerkonPelqim ? (
                <KartaEPelqimit
                  nr={nr("pelqimi")}
                  vizita={vizita}
                  kaFotoOseZe={d.fotot.length > 0 || d.zeri !== null}
                  onRefuzim={() => setDraft(draftIRefuzimit(vizita.lloji))}
                />
              ) : null}
              <KartaGps nr={nr("gps")} tani={tani === "gps"} d={d} prona={prona} />
              {pelqimi === "po" ? (
                <>
                  <KartaFoto nr={nr("foto")} tani={tani === "foto"} d={d} lloji={vizita.lloji} />
                  {vizita.lloji === "inspektim" && d.burimi === "supabase" && d.fotot.length > 0 ? (
                    <KontrolliIFotoveAI
                      vizitaId={vizita.id}
                      fotot={d.fotot.flatMap((f) => (f.rruga ? [{ rruga: f.rruga, url: f.url }] : []))}
                    />
                  ) : null}
                  <KartaZeri nr={nr("ze")} tani={tani === "ze"} d={d} />
                </>
              ) : null}
              {meRaport && draft ? <ListaEKontrollit lloji={vizita.lloji} draft={draft} onNdrysho={setDraft} /> : null}

              <Pressable
                style={styles.konfirmim}
                onPress={() => setKonfirmuar((k) => !k)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: konfirmuar }}
              >
                <View style={[styles.kutia, konfirmuar && styles.kutiaBere]}>
                  {konfirmuar ? <UrezaIcon name="check" size={16} color={colors.white} strokeWidth={3} /> : null}
                </View>
                <Text style={styles.konfirmimText}>
                  {pelqimi === "jo"
                    ? "Konfirmoj që isha te personi sot dhe që ai nuk pajtua me vizitën."
                    : "Konfirmoj që dëshmitë janë nga vizita e sotme."}
                </Text>
              </Pressable>

              {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

              <Pressable
                style={({ pressed }) => [styles.primary, !mundetTeDergoje && styles.disabled, pressed && styles.shtypur]}
                onPress={dergo}
                disabled={!mundetTeDergoje}
                accessibilityRole="button"
                accessibilityState={{ disabled: !mundetTeDergoje, busy: duke }}
              >
                {duke ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <>
                    <Text style={styles.primaryText}>{pelqimi === "jo" ? "Dërgo raportin" : "Dërgo dëshmitë"}</Text>
                    <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.4} />
                  </>
                )}
              </Pressable>
              {!gatshme ? (
                <Text style={styles.ndihme}>
                  {pelqimi === null
                    ? "Së pari pyete personin a pajtohet me vizitën, dhe shëno përgjigjen."
                    : pelqimi === "jo"
                      ? "Merr vendndodhjen GPS dhe plotëso raportin para dërgimit."
                      : meRaport
                    ? "Duhen GPS, të paktën një foto dhe raporti para dërgimit. Shënimi zanor nuk është i detyrueshëm."
                    : "Duhen GPS dhe të paktën një foto para dërgimit. Shënimi zanor nuk është i detyrueshëm."}
                </Text>
              ) : meRaport && !raportiPlote ? (
                <Text style={styles.ndihme}>Plotëso raportin për klientin: gjendjen e çdo pike dhe përfundimin.</Text>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </EkraniMeHero>
  );
}

// 0 · The visited person's own consent (a visit to a parent). The client's consent does not
// replace it (art. 11.2); a refusal is respected and reported to the client (art. 11.4).
function KartaEPelqimit({
  nr,
  vizita,
  kaFotoOseZe,
  onRefuzim,
}: {
  nr: number;
  vizita: Vizita;
  kaFotoOseZe: boolean;
  onRefuzim: () => void;
}) {
  const { shenojPelqimin } = useDhenat();
  const [duke, setDuke] = useState<"po" | "jo" | null>(null);
  const [gabim, setGabim] = useState<string | null>(null);
  const [ndrysho, setNdrysho] = useState(false);
  const pelqimi = vizita.pelqimiVizituarit;

  async function shenoj(pajtohet: boolean) {
    if (duke) return;
    setDuke(pajtohet ? "po" : "jo");
    setGabim(null);
    const mesazh = await shenojPelqimin(vizita.id, pajtohet);
    setDuke(null);
    if (mesazh) {
      setGabim(mesazh);
      return;
    }
    setNdrysho(false);
    if (!pajtohet) onRefuzim();
  }

  if (pelqimi && !ndrysho) {
    const po = pelqimi === "po";
    return (
      <View style={[styles.karta, po ? styles.pelqimiPo : styles.pelqimiJo]}>
        <KokaEKartes nr={nr} titulli="Pëlqimi i personit" gati gjendja={po ? "Pajtohet" : "Refuzoi"} kujdes={!po} />
        <Text style={styles.tekst}>
          {po
            ? "Personi pajtohet me vizitën, fotot dhe shënimin zanor."
            : "Personi nuk pajtohet. Respektoje vendimin: mos bëj foto as zë. Merr vetëm GPS-in, plotëso raportin dhe dërgoje, që klienti të njoftohet."}
          {vizita.pelqimiVizituaritAt ? ` Shënuar më ${dataMeOre(vizita.pelqimiVizituaritAt)}.` : ""}
        </Text>
        {kaFotoOseZe ? null : (
          <Pressable style={styles.dytesor} onPress={() => setNdrysho(true)} accessibilityRole="button">
            <Text style={styles.dytesorText}>Ndrysho përgjigjen</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.karta, styles.kartaTani]}>
      <KokaEKartes nr={nr} titulli="Pëlqimi i personit" gati={false} gjendja="Pa u pyetur" />
      <Text style={styles.tekst}>
        Prezantohu dhe trego pse ke ardhur. Pastaj pyete vetë personin: a pajtohet me vizitën, me fotot dhe me shënimin
        zanor? Pëlqimi i klientit nuk mjafton.
      </Text>
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <Pressable
        style={[styles.dytesorPlote, duke !== null && styles.disabled]}
        onPress={() => void shenoj(true)}
        disabled={duke !== null}
        accessibilityRole="button"
      >
        {duke === "po" ? (
          <ActivityIndicator color={colors.petrol} />
        ) : (
          <>
            <UrezaIcon name="check" size={20} color={colors.petrol} />
            <Text style={styles.dytesorPlotText}>Po, pajtohet</Text>
          </>
        )}
      </Pressable>
      <Pressable
        style={[styles.dytesorPlote, duke !== null && styles.disabled]}
        onPress={() => void shenoj(false)}
        disabled={duke !== null}
        accessibilityRole="button"
      >
        {duke === "jo" ? (
          <ActivityIndicator color={colors.petrol} />
        ) : (
          <>
            <UrezaIcon name="close" size={20} color={colors.petrol} />
            <Text style={styles.dytesorPlotText}>Jo, nuk pajtohet</Text>
          </>
        )}
      </Pressable>
      {ndrysho ? (
        <Pressable style={styles.dytesor} onPress={() => setNdrysho(false)} accessibilityRole="button">
          <Text style={styles.dytesorText}>Anulo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type IdEHapit = "pelqimi" | "gps" | "foto" | "ze" | "raporti" | "dergo";
type HapiIDeshmise = { id: IdEHapit; emri: string; ikona: IconName; gati: boolean; opsional?: boolean };

// The steps as a visible progress at the top: a bar, then a circle per step (green ✓ when done,
// a petrol ring on the one to do now) with its name underneath.
function ProgresiIHapave({ hapat: teGjithe, tani }: { hapat: HapiIDeshmise[]; tani: IdEHapit }) {
  // the count and the bar follow the required steps only; the optional voice note keeps its circle
  const hapat = teGjithe.filter((h) => !h.opsional);
  const bere = hapat.filter((h) => h.gati).length;
  const iTani = hapat.find((h) => h.id === tani);
  return (
    <View
      style={styles.progresi}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Hapat e dëshmisë"
      accessibilityValue={{
        min: 0,
        max: hapat.length,
        now: bere,
        text: `${bere} nga ${hapat.length} hapa gati${iTani ? `. Tani: ${iTani.emri}` : ""}`,
      }}
    >
      <View style={styles.progresiKrye}>
        <Text style={styles.progresiTitulli}>
          {bere === hapat.length - 1 ? "Gati për dërgim" : `Tani: ${iTani?.emri ?? ""}`}
        </Text>
        <Text style={styles.progresiNumri}>
          {bere}/{hapat.length}
        </Text>
      </View>
      <View style={styles.progresiShiriti}>
        <View style={[styles.progresiMbushja, { width: `${(bere / hapat.length) * 100}%` }]} />
      </View>
      <View style={styles.progresiHapat}>
        {teGjithe.map((h) => {
          const iTaniKy = h.id === tani;
          return (
            <View key={h.id} style={styles.progresiHapi}>
              <View style={[styles.rrethi, h.gati && styles.rrethiGati, iTaniKy && styles.rrethiTani]}>
                <UrezaIcon
                  name={h.gati ? "check" : h.ikona}
                  size={h.gati ? 18 : 17}
                  color={h.gati ? colors.white : iTaniKy ? colors.white : colors.textSecondary}
                  strokeWidth={h.gati ? 3 : 2.2}
                />
              </View>
              <Text
                style={[styles.rrethiEmri, h.gati && styles.rrethiEmriGati, iTaniKy && styles.rrethiEmriTani]}
                numberOfLines={1}
              >
                {h.emri}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// A card's header: its step number (a green ✓ once done), the title, and the state as icon + word.
function KokaEKartes({
  nr,
  titulli,
  gati,
  gjendja,
  kujdes = false,
}: {
  nr: number;
  titulli: string;
  gati: boolean;
  gjendja: string;
  kujdes?: boolean;
}) {
  const ok = gati && !kujdes;
  return (
    <View style={styles.krye}>
      <View style={[styles.nr, ok && styles.nrGati, kujdes && styles.nrKujdes]}>
        {ok ? (
          <UrezaIcon name="check" size={16} color={colors.white} strokeWidth={3} />
        ) : (
          <Text style={[styles.nrTeksti, kujdes && styles.nrTekstiKujdes]}>{nr}</Text>
        )}
      </View>
      <Text style={[styles.titulli, styles.flex]} accessibilityRole="header">
        {titulli}
      </Text>
      <View style={[styles.chip, ok ? styles.chipGati : styles.chipPritje]}>
        <UrezaIcon name={ok ? "check" : kujdes ? "warning" : "clock"} size={13} color={ok ? colors.ok : colors.kujdes} strokeWidth={2.6} />
        <Text style={[styles.chipText, { color: ok ? colors.ok : colors.kujdes }]}>{gjendja}</Text>
      </View>
    </View>
  );
}

// 1 · The GPS position
function KartaGps({ nr, tani, d, prona }: { nr: number; tani: boolean; d: PerdorimiIDeshmive; prona?: Prona }) {
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const gps = d.gps;

  async function merr() {
    setDuke(true);
    setGabim(null);
    const k = await merrVendndodhjen();
    if (!k.ok) {
      setGabim(k.mesazh);
      setDuke(false);
      return;
    }
    const mesazh = await d.ruajGps(k.vlera.gjeresia, k.vlera.gjatesia, k.vlera.saktesia);
    if (mesazh) setGabim(mesazh);
    setDuke(false);
  }

  const dobet = gps?.saktesia != null && gps.saktesia > SAKTESIA_E_DOBET_M;
  const krahasimi = krahasimiIGps(gps, prona); // only once the property has an exact position

  return (
    <View style={[styles.karta, tani && styles.kartaTani]}>
      <KokaEKartes nr={nr} titulli="Vendndodhja" gati={gps !== null} gjendja={gps ? "Gati" : "Pa u marrë"} />
      {gps ? (
        <Text style={styles.tekst}>
          GPS ±{Math.round(gps.saktesia ?? 0)} m · {oraNeTekst(gps.koha)}
        </Text>
      ) : (
        <Text style={styles.tekst}>Shtype butonin kur të jesh te prona. Ora ruhet nga serveri, jo nga telefoni.</Text>
      )}
      {gps ? <GpsKrahasimi gps={gps} prona={prona} /> : null}
      {gps && gps.gjeresia !== null && gps.gjatesia !== null && prona?.koordinatat ? (
        <HartaEDeshmise
          prona={prona.koordinatat}
          gps={{ lat: gps.gjeresia, lng: gps.gjatesia }}
          saktesia={gps.saktesia}
        />
      ) : null}
      {krahasimi?.gjendja === "larg" ? (
        <Text style={styles.paralajmerim}>
          GPS-i duket larg pronës. Nëse nuk je ende te prona, shko aty dhe merre vendndodhjen përsëri.
        </Text>
      ) : null}
      {dobet ? (
        <Text style={styles.paralajmerim}>Sakësia është e ulët. Dil jashtë ose afrohu te dritarja dhe merre përsëri.</Text>
      ) : null}
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      <ButoniIHapit
        ikona="pin"
        etiketa={gps ? "Merr përsëri" : "Merr vendndodhjen"}
        kryesor={tani}
        duke={duke}
        onPress={merr}
      />
    </View>
  );
}

// 2 · Live photos (the camera only, never the gallery)
// Small examples of good photos, shown before the camera so the Miku knows what the client wants
// to see. Text and icons only: the photos still come from the camera alone, in the same order.
const SHEMBUJT_E_FOTOVE: Record<Vizita["lloji"], { ikona: IconName; teksti: string }[]> = {
  inspektim: [
    { ikona: "home", teksti: "Çatia nga larg" },
    { ikona: "drop", teksti: "Lagështia nga afër" },
    { ikona: "bolt", teksti: "Matësi i rrymës" },
    { ikona: "key", teksti: "Dyert dhe dritaret" },
    { ikona: "drop", teksti: "Uji dhe rubineti" },
  ],
  kujdes: [
    { ikona: "home", teksti: "Hyrja e shtëpisë" },
    { ikona: "sun", teksti: "Ngrohja dhe drita" },
    { ikona: "heart", teksti: "Dhoma ku jeton" },
    { ikona: "list", teksti: "Kuzhina dhe ushqimi" },
  ],
};

function KartaFoto({
  nr,
  tani,
  d,
  lloji,
}: {
  nr: number;
  tani: boolean;
  d: PerdorimiIDeshmive;
  lloji: Vizita["lloji"];
}) {
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  async function shto() {
    setDuke(true);
    setGabim(null);
    const k = await bejFoto();
    if (!k.ok) {
      if (!k.anuluar) setGabim(k.mesazh);
      setDuke(false);
      return;
    }
    const mesazh = await d.shtoFoto(k.vlera.uri, k.vlera.mime);
    if (mesazh) setGabim(mesazh);
    setDuke(false);
  }

  async function hiq(foto: Deshmi) {
    setGabim(null);
    const mesazh = await d.fshiFoton(foto.id);
    if (mesazh) setGabim(mesazh);
  }

  return (
    <View style={[styles.karta, tani && styles.kartaTani]}>
      <KokaEKartes
        nr={nr}
        titulli="Foto live"
        gati={d.fotot.length > 0}
        gjendja={d.fotot.length === 0 ? "Asnjë foto" : `${d.fotot.length} foto`}
      />
      <View
        style={styles.udhezuesi}
        accessible
        accessibilityLabel={`Çka të fotografosh: ${SHEMBUJT_E_FOTOVE[lloji].map((sh) => sh.teksti).join(", ")}${lloji === "kujdes" ? ". Fotografo vendin, jo personin." : ""}`}
      >
        <Text style={styles.udhezuesiTitulli}>Çka të fotografosh</Text>
        <View style={styles.udhezuesiLista}>
          {SHEMBUJT_E_FOTOVE[lloji].map((sh) => (
            <View key={sh.teksti} style={styles.shembulli}>
              <UrezaIcon name={sh.ikona} size={14} color={colors.petrol} strokeWidth={2.3} />
              <Text style={styles.shembulliTeksti}>{sh.teksti}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.nen}>Një foto nga larg për pamjen, pastaj nga afër për çdo problem.</Text>
        {/* at a parent's home: even with consent, the report needs the home, not a face */}
        {lloji === "kujdes" ? (
          <View style={styles.privatesia}>
            <UrezaIcon name="shield" size={15} color={colors.petrol} strokeWidth={2.4} />
            <Text style={styles.privatesiaTeksti}>Fotografo vendin, jo personin.</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.rrjeta}>
        {d.fotot.map((foto) => (
          <View key={foto.id} style={styles.miniatura}>
            {foto.url ? <Image source={{ uri: foto.url }} style={styles.foto} contentFit="cover" /> : <View style={styles.foto} />}
            <Text style={styles.fotoOra}>{oraNeTekst(foto.koha)}</Text>
            <Pressable
              style={styles.hiq}
              onPress={() => void hiq(foto)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={`Hiq foton e orës ${oraNeTekst(foto.koha)}`}
            >
              <UrezaIcon name="close" size={14} color={colors.white} strokeWidth={3} />
            </Pressable>
          </View>
        ))}
        {d.fotot.length < MAKS_FOTO ? (
          <Pressable
            style={[styles.shtoFoto, tani && styles.shtoFotoTani, duke && styles.disabled]}
            onPress={shto}
            disabled={duke}
            accessibilityRole="button"
            accessibilityLabel="Shto një foto me kamerën"
          >
            {duke ? (
              <ActivityIndicator color={colors.petrol} />
            ) : (
              <>
                <UrezaIcon name="camera" size={26} color={colors.petrol} />
                <Text style={styles.shtoText}>Shto</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>
      <View style={styles.rregulli}>
        <UrezaIcon name="camera" size={16} color={colors.petrol} strokeWidth={2.2} />
        <Text style={styles.nen}>Vetëm nga kamera. Galeria është e çaktivizuar.</Text>
      </View>
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
    </View>
  );
}

// 3 · The voice note
function KartaZeri({ nr, tani, d }: { nr: number; tani: boolean; d: PerdorimiIDeshmive }) {
  const regjistruesi = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const gjendja = useAudioRecorderState(regjistruesi, 250);
  const [duke, setDuke] = useState(false); // saving
  const [gabim, setGabim] = useState<string | null>(null);
  const [teCilesimet, setTeCilesimet] = useState(false); // the phone no longer asks: only Settings can allow it
  const sekonda = gjendja.durationMillis / 1000;

  async function fillo() {
    setGabim(null);
    setTeCilesimet(false);
    try {
      const leja = await requestRecordingPermissionsAsync();
      if (!leja.granted) {
        setGabim(
          leja.canAskAgain
            ? "Pa lejen e mikrofonit nuk regjistrohet zëri. Shënimi nuk është i detyrueshëm: vizita dërgohet edhe me foto dhe GPS."
            : "Urëza nuk e ka lejen për mikrofonin. Lejoje te Cilësimet, ose dërgoje vizitën vetëm me foto dhe GPS.",
        );
        setTeCilesimet(!leja.canAskAgain);
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await regjistruesi.prepareToRecordAsync();
      regjistruesi.record();
    } catch {
      setGabim("Regjistrimi nuk filloi. Provo përsëri.");
    }
  }

  async function ndalo() {
    const gjatesia = sekonda;
    setDuke(true);
    setGabim(null);
    try {
      await regjistruesi.stop();
      await setAudioModeAsync({ allowsRecording: false });
      const uri = regjistruesi.uri;
      if (!uri) {
        setGabim("Regjistrimi nuk u ruajt. Provo përsëri.");
      } else if (gjatesia < MIN_ZE_SEKONDA) {
        setGabim("Shënimi është shumë i shkurtër. Regjistro të paktën 2 sekonda.");
      } else {
        const mesazh = await d.ruajZerin(uri, gjatesia, MIME_I_ZANIT);
        if (mesazh) setGabim(mesazh);
      }
    } catch {
      setGabim("Regjistrimi nuk u ruajt. Provo përsëri.");
    }
    setDuke(false);
  }

  // a note never runs longer than two minutes: the recorder (an external system) reached the
  // limit, so it is stopped and saved, which also shows the saving spinner
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacts to the recorder's own state, not to React state
    if (gjendja.isRecording && sekonda >= MAKS_ZE_SEKONDA) void ndalo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gjendja.isRecording, sekonda]);

  const regjistron = gjendja.isRecording;

  return (
    <View style={[styles.karta, (tani || regjistron) && styles.kartaTani]}>
      <KokaEKartes
        nr={nr}
        titulli="Shënim zanor (jo i detyrueshëm)"
        gati={d.zeri !== null && !regjistron}
        gjendja={regjistron ? "Po regjistron" : d.zeri ? kohezgjatjaNeTekst(d.zeri.kohezgjatja ?? 0) : "Pa u regjistruar"}
      />
      {d.zeri && !regjistron ? <Text style={styles.nen}>Regjistruar në {oraNeTekst(d.zeri.koha)}</Text> : null}

      {regjistron ? (
        <View style={styles.regjistron}>
          <View style={styles.pika} />
          <Text style={styles.regjistronKoha}>{kohezgjatjaNeTekst(sekonda)}</Text>
          <Text style={styles.nen}>po regjistron</Text>
        </View>
      ) : d.zeri?.url ? (
        <LojtariZanor key={d.zeri.id} url={d.zeri.url} kohezgjatja={d.zeri.kohezgjatja} />
      ) : (
        <Text style={styles.tekst}>
          Nëse do, thuaj me fjalët e tua çka pe: çatia, uji, rryma, gjendja e shtëpisë. Vizita dërgohet edhe pa të.
        </Text>
      )}

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      {teCilesimet ? (
        <Pressable
          style={styles.cilesimet}
          onPress={() => void Linking.openSettings()}
          accessibilityRole="button"
          accessibilityLabel="Hap Cilësimet e telefonit për mikrofonin"
        >
          <Text style={styles.cilesimetText}>Hap Cilësimet</Text>
        </Pressable>
      ) : null}

      {regjistron ? (
        <Pressable
          style={[styles.ndalo, duke && styles.disabled]}
          onPress={() => void ndalo()}
          disabled={duke}
          accessibilityRole="button"
          accessibilityLabel="Ndalo regjistrimin"
        >
          <UrezaIcon name="stop" size={20} color={colors.white} strokeWidth={2.4} />
          <Text style={styles.ndaloText}>Ndalo</Text>
        </Pressable>
      ) : (
        <ButoniIHapit
          ikona="mic"
          etiketa={d.zeri ? "Regjistro përsëri" : "Regjistro shënimin"}
          kryesor={tani}
          duke={duke}
          onPress={() => void fillo()}
        />
      )}
    </View>
  );
}

// The action of a step: filled petrol when it is the step to do now, outlined otherwise, always
// 56 px high so it is easy to hit with a thumb, outdoors.
function ButoniIHapit({
  ikona,
  etiketa,
  kryesor,
  duke,
  onPress,
}: {
  ikona: IconName;
  etiketa: string;
  kryesor: boolean;
  duke: boolean;
  onPress: () => void;
}) {
  const fg = kryesor ? colors.white : colors.petrol;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.dytesorPlote,
        kryesor && styles.dytesorPloteKryesor,
        duke && styles.disabled,
        pressed && styles.shtypur,
      ]}
      onPress={onPress}
      disabled={duke}
      accessibilityRole="button"
      accessibilityLabel={etiketa}
      accessibilityState={{ disabled: duke, busy: duke }}
    >
      {duke ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          <UrezaIcon name={ikona} size={22} color={fg} strokeWidth={2.3} />
          <Text style={[styles.dytesorPlotText, { color: fg }]}>{etiketa}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shtypur: { opacity: 0.85 },
  progresi: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 12, ...hija.karta },
  progresiKrye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  progresiTitulli: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  progresiNumri: { color: colors.petrol, fontSize: 20, fontFamily: font.w800 },
  progresiShiriti: { height: 8, borderRadius: 4, backgroundColor: colors.neutralBg, overflow: "hidden" },
  progresiMbushja: { height: "100%", borderRadius: 4, backgroundColor: colors.ok },
  progresiHapat: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  progresiHapi: { flex: 1, alignItems: "center", gap: 4 },
  rrethi: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.neutralBg,
  },
  rrethiGati: { backgroundColor: colors.ok },
  rrethiTani: { backgroundColor: colors.petrol, borderWidth: 3, borderColor: colors.ikonaBg },
  rrethiEmri: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  rrethiEmriGati: { color: colors.ok },
  rrethiEmriTani: { color: colors.petrol, fontFamily: font.w800 },
  nr: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ikonaBg,
  },
  nrGati: { backgroundColor: colors.ok },
  nrKujdes: { backgroundColor: colors.kujdesBg },
  nrTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  nrTekstiKujdes: { color: colors.kujdes },
  kartaTani: { borderWidth: 2, borderColor: colors.petrol },
  rregulli: { flexDirection: "row", alignItems: "center", gap: 6 },
  udhezuesi: { gap: 8, padding: 12, borderRadius: rrezja.kartaVogel, backgroundColor: colors.background },
  privatesia: { flexDirection: "row", alignItems: "center", gap: 6 },
  privatesiaTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  udhezuesiTitulli: { color: colors.ink, fontSize: 14, fontFamily: font.w800 },
  udhezuesiLista: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  shembulli: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  shembulliTeksti: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 18, gap: 12, ...hija.karta },
  krye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  tekst: { color: colors.ink, fontSize: 16, lineHeight: 23, fontFamily: font.w500 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  chip: { flexDirection: "row", height: 28, paddingHorizontal: 10, gap: 4, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  chipGati: { backgroundColor: colors.okBg },
  chipPritje: { backgroundColor: colors.kujdesBg },
  pelqimiPo: { borderWidth: 1.5, borderColor: colors.okBg },
  pelqimiJo: { borderWidth: 1.5, borderColor: colors.kujdesBg },
  chipText: { fontSize: 14, fontFamily: font.w700 },
  paralajmerim: { color: colors.kujdes, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  ndihme: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500, textAlign: "center" },
  dytesor: { minHeight: 56, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  dytesorPlote: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.petrol,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dytesorPloteKryesor: { backgroundColor: colors.petrol },
  dytesorPlotText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  miniatura: { width: "31%", aspectRatio: 1, borderRadius: 14, overflow: "hidden", backgroundColor: "#E3EAF0" },
  foto: { width: "100%", height: "100%" },
  fotoOra: {
    position: "absolute",
    left: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "rgba(11,37,48,0.72)",
    color: colors.white,
    fontSize: 12,
    fontFamily: font.w700,
  },
  hiq: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(11,37,48,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  shtoFoto: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  shtoFotoTani: { borderColor: colors.petrol, backgroundColor: colors.ikonaBg },
  shtoText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  regjistron: { flexDirection: "row", alignItems: "center", gap: 12 },
  pika: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.vizita },
  regjistronKoha: { color: colors.ink, fontSize: 26, fontFamily: font.w800, fontVariant: ["tabular-nums"] },
  ndalo: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: colors.vizita,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ndaloText: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
  cilesimet: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  cilesimetText: { color: colors.petrol, fontSize: 16, fontFamily: font.w800, textDecorationLine: "underline" },
  konfirmim: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: "#E3EAF0",
  },
  kutia: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  kutiaBere: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  konfirmimText: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
  primary: {
    minHeight: 60,
    borderRadius: rrezja.butoni,
    backgroundColor: colors.teal,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  primaryText: { color: colors.white, fontSize: 20, fontFamily: font.w800 },
  disabled: { opacity: 0.5 },
  shenim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  shenimText: { flex: 1, color: colors.petrol, fontSize: 16, lineHeight: 22, fontFamily: font.w600 },
});
