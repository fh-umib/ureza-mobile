import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { GpsKrahasimi, krahasimiIGps } from "@/components/GpsKrahasimi";
import { HapCilesimet, lejaEMbyllur } from "@/components/HapCilesimet";
import { HartaEDeshmise } from "@/components/HartaEDeshmise";
import { ListaEKontrollit } from "@/components/ListaEKontrollit";
import { LojtariZanor } from "@/components/LojtariZanor";
import { KontrolliIFotoveAI, ListaEKerkesesAI } from "@/components/NdihmaAI";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { SkeletiIFaqes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { dataMeOre, gabimi, useTekstet } from "@/i18n";
import { useDhenat } from "@/lib/dhenat";
import { useDeshmite, type Deshmi, type PerdorimiIDeshmive } from "@/lib/deshmite";
import { bejFoto, merrVendndodhjen } from "@/lib/kapja";
import type { Prona } from "@/lib/pronat";
import {
  draftIBosh,
  draftIRefuzimit,
  draftNgaRaporti,
  hiqDraftin,
  kontrolloDraftin,
  lexoDraftin,
  ruajDraftin,
  useRaporti,
  type DraftIRaportit,
} from "@/lib/raporti";
import { kohezgjatjaNeTekst, oraNeTekst, type Vizita } from "@/lib/vizitat";
import { kthehu } from "@/lib/kthehu";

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
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vizitat, pronat, burimiVizitat, dergoRaportin } = useDhenat();
  const d = useDeshmite(id);
  const raporti = useRaporti(id);
  const t = useTekstet();
  const x = t.deshmia;
  const [draft, setDraft] = useState<DraftIRaportit | null>(null);
  const [konfirmuar, setKonfirmuar] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  const vizita = vizitat.find((v) => v.id === id);
  const prona = vizita ? pronat.find((p) => p.id === vizita.pronaId) : undefined;
  const mbrapa = { etiketa: t.vizita.kthehu, onPress: kthehu };

  // the checklist starts from what was left on this phone, then the saved report, then empty; set
  // while rendering, once the visit and the report are known
  if (vizita && draft === null && raporti.burimi !== "duke_ngarkuar") {
    setDraft(
      lexoDraftin(vizita.id, vizita.lloji) ??
        (raporti.raporti ? draftNgaRaporti(raporti.raporti, vizita.lloji) : draftIBosh(vizita.lloji)),
    );
  }

  function ndryshoDraftin(iRi: DraftIRaportit) {
    setDraft(iRi);
    ruajDraftin(id, iRi);
  }

  if (!vizita) {
    return (
      <EkraniMeHero kicker={x.kicker} title={x.titulli} kthehu={mbrapa}>
        {burimiVizitat === "duke_ngarkuar" ? (
          <SkeletiIFaqes rreshta={2} />
        ) : (
          <GjendjaBosh
            toni="gabim"
            ikona="warning"
            titulli={t.vizita.paGjetur}
            teksti={x.paGjeturTeksti}
            veprimi={{ etiketa: t.vizita.kthehu, onPress: mbrapa.onPress }}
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
    ...(kerkonPelqim ? [{ id: "pelqimi" as const, emri: x.hapat.pelqimi, ikona: "user" as const, gati: pelqimi !== null }] : []),
    { id: "gps", emri: x.hapat.gps, ikona: "pin", gati: d.gps !== null },
    ...(pelqimi === "jo"
      ? []
      : [
          { id: "foto" as const, emri: x.hapat.foto, ikona: "camera" as const, gati: d.fotot.length > 0 },
          { id: "ze" as const, emri: x.hapat.ze, ikona: "mic" as const, gati: d.zeri !== null, opsional: true },
        ]),
    ...(meRaport ? [{ id: "raporti" as const, emri: x.hapat.raporti, ikona: "list" as const, gati: raportiPlote }] : []),
    { id: "dergo", emri: x.hapat.dergo, ikona: "arrow", gati: false },
  ];
  const tani = hapat.find((h) => !h.gati && !h.opsional)?.id ?? "dergo";
  const nr = (id: IdEHapit) => hapat.findIndex((h) => h.id === id) + 1;

  async function dergo() {
    if (!vizita || !mundetTeDergoje) return;
    setGabim(null);
    if (kontrolli && "gabim" in kontrolli) {
      setGabim(gabimi(t, kontrolli.gabim));
      return;
    }
    if (raporti.burimi === "pa_lidhje") {
      setGabim(x.raportiPaLidhje);
      void raporti.rifresko();
      return;
    }
    if (meRaport && !kontrolli) {
      setGabim(x.raportiNgarkohet);
      return;
    }
    setDuke(true);
    if (kontrolli) {
      const ruajtur = await raporti.ruaj(kontrolli.raporti);
      if (ruajtur) {
        setDuke(false);
        setGabim(gabimi(t, ruajtur));
        return;
      }
    }
    const mesazh = await dergoRaportin(vizita.id);
    setDuke(false);
    if (mesazh) {
      setGabim(gabimi(t, mesazh));
      return;
    }
    hiqDraftin(vizita.id);
    toast.sukses(x.uDergua);
    kthehu();
  }

  return (
    <EkraniMeHero
      kicker={x.kicker}
      title={x.titulli}
      subtitle={`${t.llojet[vizita.lloji]} · ${prona?.emri ?? t.vizita.prona}`}
      kthehu={mbrapa}
    >
      {vizita.statusi !== "vizita" ? (
        <View style={styles.karta}>
          <Text style={styles.titulli}>{x.joTani}</Text>
          <Text style={styles.tekst}>{vizita.statusi === "pranuar" ? x.filloNgaVizita : x.uDerguan}</Text>
        </View>
      ) : (
        <>
          <ProgresiIHapave hapat={hapat} tani={tani} />
          <ListaEKerkesesAI vizitaId={vizita.id} kerkesa={vizita.udhezime} />

          {raporti.burimi === "mungon" ? (
            <View style={styles.shenim}>
              <UrezaIcon name="warning" size={20} color={colors.petrol} />
              <Text style={styles.shenimText}>{x.mungonRaportet}</Text>
            </View>
          ) : null}

          {d.burimi === "mungon" ? (
            <View style={styles.shenim}>
              <UrezaIcon name="warning" size={20} color={colors.petrol} />
              <Text style={styles.shenimText}>{x.mungonDeshmia}</Text>
            </View>
          ) : null}
          {d.burimi === "pa_lidhje" ? (
            <View style={styles.karta}>
              <Text style={styles.titulli}>{t.deshmite.paLidhje}</Text>
              <Text style={styles.tekst}>{t.paLidhje.teksti}</Text>
              <Pressable style={styles.dytesor} onPress={() => void d.rifresko()} accessibilityRole="button">
                <Text style={styles.dytesorText}>{t.paLidhje.provo}</Text>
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
                  onPergjigje={(pajtohet) => {
                    if (!pajtohet) ndryshoDraftin(draftIRefuzimit(vizita.lloji));
                    // a no that became a yes: the text written for the refusal must not reach the client
                    else if (pelqimi === "jo") ndryshoDraftin(draftIBosh(vizita.lloji));
                  }}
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
              {meRaport && draft ? <ListaEKontrollit lloji={vizita.lloji} draft={draft} onNdrysho={ndryshoDraftin} /> : null}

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
                  {pelqimi === "jo" ? x.konfirmoRefuzimin : x.konfirmoSot}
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
                    <Text style={styles.primaryText}>{pelqimi === "jo" ? x.dergoRaportin : x.dergoDeshmite}</Text>
                    <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.4} />
                  </>
                )}
              </Pressable>
              {!gatshme ? (
                <Text style={styles.ndihme}>
                  {pelqimi === null
                    ? x.pyetSePari
                    : pelqimi === "jo"
                      ? x.duhenGpsRaport
                      : meRaport
                        ? x.duhenMeRaport
                        : x.duhenPaRaport}
                </Text>
              ) : meRaport && !raportiPlote ? (
                <Text style={styles.ndihme}>{x.plotesoRaportin}</Text>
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
  onPergjigje,
}: {
  nr: number;
  vizita: Vizita;
  kaFotoOseZe: boolean;
  onPergjigje: (pajtohet: boolean) => void;
}) {
  const { shenojPelqimin } = useDhenat();
  const t = useTekstet();
  const x = t.deshmia;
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
      setGabim(gabimi(t, mesazh));
      return;
    }
    setNdrysho(false);
    onPergjigje(pajtohet);
  }

  if (pelqimi && !ndrysho) {
    const po = pelqimi === "po";
    return (
      <View style={[styles.karta, po ? styles.pelqimiPo : styles.pelqimiJo]}>
        <KokaEKartes nr={nr} titulli={x.pelqimiTitulli} gati gjendja={po ? x.pajtohet : x.refuzoi} kujdes={!po} />
        <Text style={styles.tekst}>
          {po ? x.pelqimiPo : x.pelqimiJo}
          {vizita.pelqimiVizituaritAt ? x.shenuarMe(dataMeOre(t, vizita.pelqimiVizituaritAt)) : ""}
        </Text>
        {kaFotoOseZe ? null : (
          <Pressable style={styles.dytesor} onPress={() => setNdrysho(true)} accessibilityRole="button">
            <Text style={styles.dytesorText}>{x.ndryshoPergjigjen}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.karta, styles.kartaTani]}>
      <KokaEKartes nr={nr} titulli={x.pelqimiTitulli} gati={false} gjendja={x.paPyetur} />
      <Text style={styles.tekst}>{x.prezantohu}</Text>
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
            <Text style={styles.dytesorPlotText}>{x.poPajtohet}</Text>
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
            <Text style={styles.dytesorPlotText}>{x.joNukPajtohet}</Text>
          </>
        )}
      </Pressable>
      {ndrysho ? (
        <Pressable style={styles.dytesor} onPress={() => setNdrysho(false)} accessibilityRole="button">
          <Text style={styles.dytesorText}>{x.anulo}</Text>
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
  const x = useTekstet().deshmia;
  const bere = hapat.filter((h) => h.gati).length;
  const iTani = hapat.find((h) => h.id === tani);
  return (
    <View
      style={styles.progresi}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={x.hapatEtiketa}
      accessibilityValue={{
        min: 0,
        max: hapat.length,
        now: bere,
        text: x.progresi(bere, hapat.length, iTani?.emri ?? null),
      }}
    >
      <View style={styles.progresiKrye}>
        <Text style={styles.progresiTitulli}>
          {bere === hapat.length - 1 ? x.gatiPerDergim : x.tani(iTani?.emri ?? "")}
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
      <Text style={[styles.titulli, styles.kryeTitulli]} accessibilityRole="header">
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
  const t = useTekstet();
  const x = t.deshmia;
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [teCilesimet, setTeCilesimet] = useState(false); // refused for good: only Settings can allow it
  const gps = d.gps;

  async function merr() {
    setDuke(true);
    setGabim(null);
    setTeCilesimet(false);
    const k = await merrVendndodhjen();
    if (!k.ok) {
      setGabim(gabimi(t, k.mesazh));
      setDuke(false);
      setTeCilesimet(await lejaEMbyllur("vendndodhja"));
      return;
    }
    const mesazh = await d.ruajGps(k.vlera.gjeresia, k.vlera.gjatesia, k.vlera.saktesia);
    if (mesazh) setGabim(gabimi(t, mesazh));
    setDuke(false);
  }

  const dobet = gps?.saktesia != null && gps.saktesia > SAKTESIA_E_DOBET_M;
  const krahasimi = krahasimiIGps(gps, prona); // only once the property has an exact position

  return (
    <View style={[styles.karta, tani && styles.kartaTani]}>
      <KokaEKartes nr={nr} titulli={x.vendndodhja} gati={gps !== null} gjendja={gps ? x.gati : x.paMarre} />
      {gps ? (
        <Text style={styles.tekst}>
          GPS ±{Math.round(gps.saktesia ?? 0)} m · {oraNeTekst(gps.koha)}
        </Text>
      ) : (
        <Text style={styles.tekst}>{x.shtypeButonin}</Text>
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
        <Text style={styles.paralajmerim}>{x.larg}</Text>
      ) : null}
      {dobet ? (
        <Text style={styles.paralajmerim}>{x.dobet}</Text>
      ) : null}
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      {teCilesimet ? <HapCilesimet etiketa={t.lejet.vendndodhjaEtiketa} /> : null}
      <ButoniIHapit
        ikona="pin"
        etiketa={gps ? x.merrPerseri : x.merrVendndodhjen}
        kryesor={tani}
        duke={duke}
        onPress={merr}
      />
    </View>
  );
}

// 2 · Live photos (the camera only, never the gallery)
const HAPESIRA_E_FOTOVE = 10; // between the photo tiles

// Small examples of good photos, shown before the camera so the Miku knows what the client wants
// to see. Text and icons only: the photos still come from the camera alone, in the same order.
// The icons here; the words come from the dictionary (t.deshmia.shembujt), in the same order.
const IKONAT_E_SHEMBUJVE: Record<Vizita["lloji"], IconName[]> = {
  inspektim: ["home", "drop", "bolt", "key", "drop"],
  kujdes: ["home", "sun", "heart", "list"],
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
  const t = useTekstet();
  const x = t.deshmia;
  const SHEMBUJT = x.shembujt[lloji].map((teksti, i) => ({ teksti, ikona: IKONAT_E_SHEMBUJVE[lloji][i] }));
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [teCilesimet, setTeCilesimet] = useState(false); // refused for good: only Settings can allow it
  // Three in a row, in whole pixels: with a width in % and aspectRatio, Android cut the bottom of the tile.
  const [ana, setAna] = useState(88);

  async function shto() {
    setDuke(true);
    setGabim(null);
    setTeCilesimet(false);
    const k = await bejFoto();
    if (!k.ok) {
      if (!k.anuluar) setGabim(gabimi(t, k.mesazh));
      setDuke(false);
      setTeCilesimet(!k.anuluar && (await lejaEMbyllur("kamera")));
      return;
    }
    const mesazh = await d.shtoFoto(k.vlera.uri, k.vlera.mime);
    if (mesazh) setGabim(gabimi(t, mesazh));
    setDuke(false);
  }

  async function hiq(foto: Deshmi) {
    setGabim(null);
    const mesazh = await d.fshiFoton(foto.id);
    if (mesazh) setGabim(gabimi(t, mesazh));
  }

  return (
    <View style={[styles.karta, tani && styles.kartaTani]}>
      <KokaEKartes
        nr={nr}
        titulli={x.fotoLive}
        gati={d.fotot.length > 0}
        gjendja={d.fotot.length === 0 ? x.asnjeFoto : x.foto(d.fotot.length)}
      />
      <View
        style={styles.udhezuesi}
        accessible
        accessibilityLabel={`${x.caTeFotografosh}: ${SHEMBUJT.map((sh) => sh.teksti).join(", ")}${lloji === "kujdes" ? `. ${x.fotografoVendin}` : ""}`}
      >
        <Text style={styles.udhezuesiTitulli}>{x.caTeFotografosh}</Text>
        <View style={styles.udhezuesiLista}>
          {SHEMBUJT.map((sh) => (
            <View key={sh.teksti} style={styles.shembulli}>
              <UrezaIcon name={sh.ikona} size={14} color={colors.petrol} strokeWidth={2.3} />
              <Text style={styles.shembulliTeksti}>{sh.teksti}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.nen}>{x.ngaLarg}</Text>
        {/* at a parent's home: even with consent, the report needs the home, not a face */}
        {lloji === "kujdes" ? (
          <View style={styles.privatesia}>
            <UrezaIcon name="shield" size={15} color={colors.petrol} strokeWidth={2.4} />
            <Text style={styles.privatesiaTeksti}>{x.fotografoVendin}</Text>
          </View>
        ) : null}
      </View>
      <View
        style={styles.rrjeta}
        onLayout={(e) => setAna(Math.floor((e.nativeEvent.layout.width - 2 * HAPESIRA_E_FOTOVE) / 3))}
      >
        {d.fotot.map((foto) => (
          <View key={foto.id} style={[styles.miniatura, { width: ana, height: ana }]}>
            {foto.url ? <Image source={{ uri: foto.url }} style={styles.foto} contentFit="cover" /> : <View style={styles.foto} />}
            <Text style={styles.fotoOra}>{oraNeTekst(foto.koha)}</Text>
            <Pressable
              style={styles.hiq}
              onPress={() => void hiq(foto)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={x.hiqFoton(oraNeTekst(foto.koha))}
            >
              <UrezaIcon name="close" size={14} color={colors.white} strokeWidth={3} />
            </Pressable>
          </View>
        ))}
        {d.fotot.length < MAKS_FOTO ? (
          <Pressable
            style={[styles.shtoFoto, { width: ana, height: ana }, tani && styles.shtoFotoTani, duke && styles.disabled]}
            onPress={shto}
            disabled={duke}
            accessibilityRole="button"
            accessibilityLabel={x.shtoMeKamere}
          >
            {duke ? (
              <ActivityIndicator color={colors.petrol} />
            ) : (
              <>
                <UrezaIcon name="camera" size={26} color={colors.petrol} />
                <Text style={styles.shtoText}>{x.shto}</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>
      <View style={styles.rregulli}>
        <UrezaIcon name="camera" size={16} color={colors.petrol} strokeWidth={2.2} />
        <Text style={styles.nen}>{x.vetemKamera}</Text>
      </View>
      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      {teCilesimet ? <HapCilesimet etiketa={t.lejet.kameraEtiketa} /> : null}
    </View>
  );
}

// 3 · The voice note
function KartaZeri({ nr, tani, d }: { nr: number; tani: boolean; d: PerdorimiIDeshmive }) {
  const t = useTekstet();
  const x = t.deshmia;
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
        setGabim(leja.canAskAgain ? x.paLejeMikrofoni : x.mikrofoniIRefuzuar);
        setTeCilesimet(!leja.canAskAgain);
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await regjistruesi.prepareToRecordAsync();
      regjistruesi.record();
    } catch {
      setGabim(x.nukFilloi);
    }
  }

  async function ndalo() {
    const gjatesia = sekonda;
    setDuke(true);
    setGabim(null);
    try {
      await regjistruesi.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const uri = regjistruesi.uri;
      if (!uri) {
        setGabim(x.nukURuajt);
      } else if (gjatesia < MIN_ZE_SEKONDA) {
        setGabim(x.shumeIShkurter(MIN_ZE_SEKONDA));
      } else {
        const mesazh = await d.ruajZerin(uri, gjatesia, MIME_I_ZANIT);
        if (mesazh) setGabim(gabimi(t, mesazh));
      }
    } catch {
      setGabim(x.nukURuajt);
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
        titulli={x.zeriTitulli}
        gati={d.zeri !== null && !regjistron}
        gjendja={regjistron ? x.poRegjistron : d.zeri ? kohezgjatjaNeTekst(d.zeri.kohezgjatja ?? 0) : x.zeriOpsional}
      />
      {d.zeri && !regjistron ? <Text style={styles.nen}>{x.regjistruarNe(oraNeTekst(d.zeri.koha))}</Text> : null}

      {regjistron ? (
        <View style={styles.regjistron}>
          <View style={styles.pika} />
          <Text style={styles.regjistronKoha}>{kohezgjatjaNeTekst(sekonda)}</Text>
          <Text style={styles.nen}>{x.poRegjistronVogel}</Text>
        </View>
      ) : d.zeri?.url ? (
        <LojtariZanor key={d.zeri.id} url={d.zeri.url} kohezgjatja={d.zeri.kohezgjatja} />
      ) : (
        <Text style={styles.tekst}>{x.zeriNdihme}</Text>
      )}

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}
      {teCilesimet ? <HapCilesimet etiketa={x.hapCilesimetEtiketa} /> : null}

      {regjistron ? (
        <Pressable
          style={[styles.ndalo, duke && styles.disabled]}
          onPress={() => void ndalo()}
          disabled={duke}
          accessibilityRole="button"
          accessibilityLabel={x.ndaloEtiketa}
        >
          <UrezaIcon name="stop" size={20} color={colors.white} strokeWidth={2.4} />
          <Text style={styles.ndaloText}>{x.ndalo}</Text>
        </Pressable>
      ) : (
        <ButoniIHapit
          ikona="mic"
          etiketa={d.zeri ? x.regjistroPerseri : x.regjistro}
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
  krye: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  // a little smaller than the other titles: "Vendndodhja" and its chip fit on one line at 360 px
  kryeTitulli: { flex: 1, minWidth: 0, fontSize: 18 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  tekst: { color: colors.ink, fontSize: 16, lineHeight: 23, fontFamily: font.w500 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  chip: { flexDirection: "row", minHeight: 28, paddingVertical: 2, paddingHorizontal: 10, gap: 4, borderRadius: 14, alignItems: "center", justifyContent: "center" },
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
  rrjeta: { flexDirection: "row", flexWrap: "wrap", gap: HAPESIRA_E_FOTOVE },
  miniatura: { borderRadius: 14, overflow: "hidden", backgroundColor: "#E3EAF0" },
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
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  shtoFotoTani: { borderColor: colors.petrol, backgroundColor: colors.ikonaBg },
  shtoText: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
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
