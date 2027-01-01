import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero, useRevealOnFocus } from "@/components/EkraniMeHero";
import { Kalendari } from "@/components/Kalendari";
import { Kutia } from "@/components/Kutia";
import { FotoEPrones } from "@/components/FotoEPrones";
import { UrezaIcon } from "@/components/UrezaIcon";
import { Fusha } from "@/components/ui/Fusha";
import { SkeletiIListes } from "@/components/ui/Skeleti";
import { useToast } from "@/components/ui/Toast";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { dataEPlote, dataShkurt, gabimi, useTekstet } from "@/i18n";
import { useDhenat } from "@/lib/dhenat";
import {
  gjejKerkesenERuajtur,
  hiqKerkesen,
  idERe,
  kaArritur,
  pengesaPerDergim,
  ruajKerkesen,
  vendosFormenHapur,
  type KerkesaERuajtur,
  type Shpeshtesia,
} from "@/lib/kerkesaERuajtur";
import {
  CMIMI_EURO,
  CMIMI_I_PARE,
  CMIMI_URGJENT,
  KUSHTET_VERSIONI,
  PAKETAT,
  PJESA_E_MIKUT_URGJENT,
  cmimiIVizites,
  ndarjaECmimit,
  type LlojiIPaketes,
} from "@/lib/kushtet";
import { PA_LIDHJE } from "@/lib/lexo";
import { kaLidhje } from "@/lib/lidhja";
import { kerkoLejen } from "@/lib/pajisja";
import { useSesioni } from "@/lib/sesioni";
import { datatEPaketes, gjejSherbimin } from "@/lib/sherbimet";
import { LLOJET_E_VIZITES, dataNeTekst, type LlojiVizites } from "@/lib/vizitat";
import { kthehu } from "@/lib/kthehu";

// "Kërko një vizitë" (design: KrijoKerkese): choose the property, the kind of visit, how often
// (one visit, or a monthly package), the day and what the Miku should look at, then send the
// request. A service of the catalog (src/lib/sherbimet.ts) opens it with the kind and the
// instructions already written. Without internet the request is kept on the phone
// (src/lib/kerkesaERuajtur.ts); `ruajtur` opens one that waits there.
export default function KerkoVizite() {
  const t = useTekstet();
  const { ruajtur } = useLocalSearchParams<{ ruajtur?: string }>();

  return (
    <EkraniMeHero
      kicker={t.kerko.kicker}
      title={t.kerko.titulli}
      subtitle={t.kerko.nentitulli}
      kthehu={{ etiketa: t.vizita.mbrapa, onPress: kthehu }}
    >
      <Forma key={ruajtur ?? "e-re"} />
    </EkraniMeHero>
  );
}

type Derguar = { prona: string; lloji: LlojiVizites; datat: string[]; paketa: LlojiIPaketes | null; urgjente: boolean };

// The three choices with their price and what a package saves on each visit (from src/lib/kushtet.ts);
// their names come from the dictionary in the reader's language.
const SHPESHTESITE: {
  vlera: Shpeshtesia;
  cmimi: number; // what is paid: one visit, or the package for the month
  vizites: number;
  kursen: number; // per visit, against a single visit
}[] = [
  { vlera: "nje", cmimi: cmimiIVizites(null), vizites: cmimiIVizites(null), kursen: 0 },
  ...(Object.keys(PAKETAT) as LlojiIPaketes[]).map((k) => ({
    vlera: k,
    cmimi: PAKETAT[k].cmimiGjithsej,
    vizites: PAKETAT[k].cmimiVizites,
    kursen: CMIMI_EURO - PAKETAT[k].cmimiVizites,
  })),
];

// The days of a package as a small timeline: a dot per visit, joined by a line.
function VijaKohore({ datat, ngaEBardha = false }: { datat: string[]; ngaEBardha?: boolean }) {
  const t = useTekstet();
  return (
    <View style={styles.vija} accessible accessibilityLabel={datat.map((d, i) => `${t.kerko.vizitaNr(i + 1)}: ${dataEPlote(t, d)}`).join(". ")}>
      {datat.map((d, i) => (
        <View key={d} style={styles.vijaRresht}>
          <View style={styles.vijaMajtas}>
            <View style={[styles.vijaPika, i === 0 && styles.vijaPikaEPare]}>
              <Text maxFontSizeMultiplier={1.1} style={[styles.vijaNr, i === 0 && styles.vijaNrEPare]}>{i + 1}</Text>
            </View>
            {i < datat.length - 1 ? <View style={styles.vijaLinja} /> : null}
          </View>
          <View style={styles.vijaTrupi}>
            <Text style={[styles.vijaEtiketa, ngaEBardha && { color: colors.textSecondary }]}>{t.kerko.vizitaNr(i + 1)}</Text>
            <Text style={styles.vijaData}>{dataEPlote(t, d)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Forma() {
  const router = useRouter();
  const t = useTekstet();
  const k = t.kerko;
  const revealSoon = useRevealOnFocus();
  const { pronat, burimiPronat, vizitat, kerkoVizite, rifresko } = useDhenat();
  // Ballina and the service page open this form with the kind of visit (and the property, the
  // service, the package) already chosen.
  const params = useLocalSearchParams<{ lloji?: string; pronaId?: string; sherbimi?: string; paketa?: string; ruajtur?: string }>();
  const toast = useToast();
  const uid = useSesioni().perdoruesi?.id ?? null;
  // a request that waits on the phone, opened again to finish or change it
  const [eRuajtur] = useState(() => gjejKerkesenERuajtur(params.ruajtur, uid));
  const [idja] = useState(() => eRuajtur?.id ?? idERe());
  const sherbimi = gjejSherbimin(eRuajtur?.sherbimi ?? params.sherbimi);

  const [pronaId, setPronaId] = useState<string | null>(eRuajtur?.pronaId ?? params.pronaId ?? null);
  const [lloji, setLloji] = useState<LlojiVizites>(eRuajtur?.lloji ?? (params.lloji === "kujdes" ? "kujdes" : "inspektim"));
  const [data, setData] = useState(() => {
    const sot = new Date();
    if (eRuajtur && eRuajtur.data >= dataNeTekst(sot)) return eRuajtur.data;
    return dataNeTekst(new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() + 1)); // tomorrow
  });
  const [udhezime, setUdhezime] = useState(eRuajtur?.udhezime ?? sherbimi?.udhezime ?? "");
  const [shpeshtesia, setShpeshtesia] = useState<Shpeshtesia>(
    eRuajtur?.shpeshtesia ?? (params.paketa === "dy" || params.paketa === "kater" ? params.paketa : "nje"),
  );
  const paketa = shpeshtesia === "nje" ? null : shpeshtesia;
  // urgent: a single visit for today or tomorrow (on the phone's calendar; the server checks
  // Kosovo's), 20 € so that a Miku takes it at once
  const [urgjenteZgjedhur, setUrgjenteZgjedhur] = useState(eRuajtur?.urgjente ?? false);
  const sot = new Date();
  const mundUrgjente =
    !paketa &&
    (data === dataNeTekst(sot) || data === dataNeTekst(new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() + 1)));
  const urgjente = mundUrgjente && urgjenteZgjedhur;
  // the client's first visit (no visit yet) costs 10 € when single and not urgent; the server
  // decides it again on sending
  const ePara = vizitat.length === 0;
  const cmimi = cmimiIVizites(paketa, urgjente, ePara);
  const datat = paketa ? datatEPaketes(data, paketa) : [data];
  // written consent (supabase/besimi.sql refuses a request without it); the consent text depends
  // on the kind of visit, so it is asked again when the kind changes
  const pranuar = eRuajtur?.pelqimiAt && eRuajtur.kushtetVersioni === KUSHTET_VERSIONI ? eRuajtur : null;
  const [pelqimi, setPelqimi] = useState(pranuar !== null);
  // the terms box names the price, so it counts only for the price it was ticked at: a change of
  // the package, the urgency or the day that changes the price asks for it again
  const [kushtetPer, setKushtetPer] = useState<number | null>(pranuar?.cmimi ?? null);
  const kushtet = kushtetPer === cmimi;
  const zgjidhLlojin = (l: LlojiVizites) => {
    if (l !== lloji) setPelqimi(false);
    setLloji(l);
  };
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);
  const [derguar, setDerguar] = useState<Derguar | null>(null);
  const [uRuajt, setURuajt] = useState(false); // no internet: kept on the phone, not sent

  // the first property is chosen until the user picks another one
  const zgjedhurId = pronat.find((p) => p.id === pronaId)?.id ?? pronat[0]?.id ?? null;

  // the request as it would be kept on the phone
  const perRuajtje = (gati: boolean): KerkesaERuajtur | null =>
    uid === null
      ? null
      : {
          id: idja,
          uid,
          ruajturAt: new Date().toISOString(),
          gati,
          pronaId: zgjedhurId,
          pronaEmri: pronat.find((p) => p.id === zgjedhurId)?.emri ?? eRuajtur?.pronaEmri ?? t.vizita.prona,
          lloji,
          data,
          shpeshtesia,
          urgjente,
          udhezime: gati ? udhezime.trim() : udhezime,
          pelqimiAt: gati ? new Date().toISOString() : null,
          cmimi: gati ? cmimi : null,
          kushtetVersioni: KUSHTET_VERSIONI,
          sherbimi: sherbimi?.id ?? null,
        };

  // Leaving the form half-written: without internet the work is kept on the phone. A request that
  // was already kept there keeps its changes in any case.
  const tani = JSON.stringify([pronaId, lloji, data, shpeshtesia, urgjenteZgjedhur, udhezime]);
  const [fillimi] = useState(tani);
  const nisur = useRef<KerkesaERuajtur | null>(null);
  const hapur = !derguar && !uRuajt;
  useEffect(() => {
    nisur.current = hapur && tani !== fillimi ? perRuajtje(false) : null;
  });
  const ngaTelefoni = eRuajtur !== null;
  const uRuajtDuke = t.ruajtja.uRuajtDuke;
  const dalja = useRef(() => {});
  const fshire = useRef(false);
  const [teFshihet, setTeFshihet] = useState(false);
  function fshije() {
    if (!eRuajtur) return;
    if (!teFshihet) {
      setTeFshihet(true);
      return;
    }
    fshire.current = true; // leaving must not keep it again
    hiqKerkesen(eRuajtur.id);
    toast.info(t.ruajtja.uFshi);
    if (router.canGoBack()) router.back();
    else router.replace("/ballina");
  }
  useEffect(() => {
    dalja.current = () => {
      const k = nisur.current;
      if (!k || fshire.current) return;
      if (ngaTelefoni) {
        ruajKerkesen(k);
        return;
      }
      void kaLidhje().then((po) => {
        if (!po && ruajKerkesen(k)) toast.info(uRuajtDuke);
      });
    };
  });
  useEffect(() => () => dalja.current(), []);
  // while the form is open, nothing asks about the requests that wait on the phone
  useEffect(() => {
    vendosFormenHapur(hapur);
    return () => vendosFormenHapur(false);
  }, [hapur]);

  // days that already have a visit (shown in red in the calendar)
  const meVizita: Record<string, number> = {};
  for (const v of vizitat) meVizita[v.data] = (meVizita[v.data] ?? 0) + 1;
  const vizitatEDites = vizitat.filter((v) => datat.includes(v.data));

  async function dergo() {
    if (duke || !zgjedhurId) return;
    const tekst = udhezime.trim();
    if (tekst.length < 10) {
      setGabim(k.gabimShkurt);
      return;
    }
    if (!pelqimi || !kushtet) {
      setGabim(k.gabimPelqimi);
      return;
    }
    setDuke(true);
    setGabim(null);
    // this request may have reached the server just before the connection dropped
    const arriti = eRuajtur?.gati ? await kaArritur(eRuajtur) : "jo";
    if (eRuajtur && arriti === "po") {
      setDuke(false);
      hiqKerkesen(eRuajtur.id);
      nisur.current = null;
      toast.info(t.ruajtja.kishteArritur);
      await rifresko();
      router.dismissTo("/oda");
      return;
    }
    const kerkesa = {
      pronaId: zgjedhurId,
      lloji,
      data,
      udhezime: tekst,
      pelqimiAt: new Date().toISOString(),
      ...(paketa ? { paketa } : {}),
      ...(urgjente ? { urgjente: true } : {}),
    };
    const mesazh = arriti === "pa_lidhje" ? PA_LIDHJE : await kerkoVizite(kerkesa);
    setDuke(false);
    if (mesazh === PA_LIDHJE) {
      const k = perRuajtje(true);
      if (k && ruajKerkesen(k)) {
        setURuajt(true);
        return;
      }
    }
    if (mesazh) {
      setGabim(gabimi(t, mesazh));
      return;
    }
    if (eRuajtur) hiqKerkesen(eRuajtur.id);
    // now the client sees why: the push says when a Miku accepts and when the report is ready
    void kerkoLejen(t.njoftimet.kanali);
    setDerguar({ prona: pronat.find((p) => p.id === zgjedhurId)?.emri ?? t.vizita.prona, lloji, datat, paketa, urgjente });
  }

  if (derguar) {
    return (
      <View style={styles.sukses}>
        <View style={styles.suksesIkona}>
          <UrezaIcon name="check" size={30} color={colors.white} strokeWidth={2.6} />
        </View>
        <Text style={styles.suksesTitulli}>
          {derguar.paketa ? k.uDerguaPaketa : derguar.urgjente ? k.uDerguaUrgjente : k.uDergua}
        </Text>
        <View style={styles.suksesChip}>
          <UrezaIcon name={derguar.lloji === "kujdes" ? "heart" : "home"} size={14} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.suksesChipTeksti}>
            {t.llojet[derguar.lloji]} · {derguar.prona}
            {derguar.paketa ? ` · ${k.paketat[derguar.paketa].emri}` : ""}
          </Text>
        </View>
        {derguar.paketa ? (
          <VijaKohore datat={derguar.datat} ngaEBardha />
        ) : (
          <Text style={styles.suksesData}>{dataEPlote(t, derguar.datat[0])}</Text>
        )}
        <Text style={styles.suksesTeksti}>
          {derguar.paketa ? k.derguarPaketa : k.derguarNje}
        </Text>
        <Pressable style={styles.primary} onPress={() => router.dismissTo("/oda")} accessibilityRole="button">
          <Text style={styles.primaryText}>{k.shikoNeOde}</Text>
        </Pressable>
        <Pressable style={styles.dytesor} onPress={kthehu} accessibilityRole="button">
          <Text style={styles.dytesorText}>{k.mbyll}</Text>
        </Pressable>
      </View>
    );
  }

  if (uRuajt) {
    return (
      <View style={styles.sukses}>
        <View style={[styles.suksesIkona, styles.ruajturIkona]}>
          <UrezaIcon name="clock" size={30} color={colors.ink} strokeWidth={2.4} />
        </View>
        <Text style={styles.suksesTitulli}>{t.ruajtja.titulli}</Text>
        <View style={styles.suksesChip}>
          <UrezaIcon name={lloji === "kujdes" ? "heart" : "home"} size={14} color={colors.petrol} strokeWidth={2.4} />
          <Text style={styles.suksesChipTeksti}>
            {t.llojet[lloji]} · {pronat.find((p) => p.id === zgjedhurId)?.emri ?? t.vizita.prona}
          </Text>
        </View>
        <Text style={styles.suksesData}>{dataEPlote(t, data)}</Text>
        <Text style={styles.suksesTeksti}>{t.ruajtja.teksti}</Text>
        <Pressable
          style={styles.primary}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/ballina"))}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>{t.ruajtja.dil}</Text>
        </Pressable>
      </View>
    );
  }

  if (burimiPronat === "duke_ngarkuar") return <SkeletiIListes rreshta={2} />;

  if (burimiPronat === "pa_lidhje") {
    return (
      <View style={styles.bosh}>
        <Text style={styles.boshTitle}>{t.paLidhje.titulli}</Text>
        <Text style={styles.boshText}>{t.paLidhje.teksti}</Text>
        <Pressable style={styles.dytesor} onPress={() => void rifresko()} accessibilityRole="button">
          <Text style={styles.dytesorText}>{t.paLidhje.provo}</Text>
        </Pressable>
      </View>
    );
  }

  if (pronat.length === 0) {
    return (
      <View style={styles.bosh}>
        <Text style={styles.boshTitle}>{k.shtoPronen}</Text>
        <Text style={styles.boshText}>{k.shtoPronenTeksti}</Text>
        <Pressable style={styles.primary} onPress={() => router.dismissTo("/pronat")} accessibilityRole="button">
          <Text style={styles.primaryText}>{k.shkoTePronat}</Text>
        </Pressable>
      </View>
    );
  }

  // why the saved request can no longer go as it was (the day passed, the price changed, …)
  const pengesa = eRuajtur ? pengesaPerDergim(eRuajtur, pronat.map((p) => p.id), vizitat.length === 0) : null;

  return (
    <>
      {ngaTelefoni ? (
        <View style={styles.ruajturBanneri}>
          <UrezaIcon name="clock" size={18} color={colors.kujdes} strokeWidth={2.3} />
          <Text style={styles.ruajturTeksti}>
            {teFshihet
              ? t.ruajtja.teFshihet
              : pengesa === null && tani === fillimi
                ? t.ruajtja.banneriGati
                : pengesa === null || pengesa === "e_paplotesuar"
                  ? t.ruajtja.banneri
                  : t.ruajtja.pengesat[pengesa]}
          </Text>
          <Pressable style={styles.ruajturFshij} onPress={fshije} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.ruajturFshijTeksti}>{teFshihet ? t.ruajtja.poFshij : t.ruajtja.fshij}</Text>
          </Pressable>
        </View>
      ) : null}
      {sherbimi ? (
        <View style={styles.sherbimi} accessible accessibilityLabel={`${t.sherbimet[sherbimi.id].titulli}: ${k.sherbimiTeksti}`}>
          <View style={[styles.sherbimiIkona, { backgroundColor: sherbimi.lloji === "kujdes" ? colors.teal : colors.petrol }]}>
            <UrezaIcon name={sherbimi.ikona} size={18} color={colors.white} strokeWidth={2.3} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.sherbimiTitulli}>{t.sherbimet[sherbimi.id].titulli}</Text>
            <Text style={styles.sherbimiTeksti}>{k.sherbimiTeksti}</Text>
          </View>
          <UrezaIcon name="sparkle" size={16} color={colors.petrol} strokeWidth={2.3} />
        </View>
      ) : null}

      <View style={styles.seksion}>
        <Text style={styles.kicker}>{k.seksioni.prona}</Text>
        {pronat.map((p) => {
          const zgjedhur = p.id === zgjedhurId;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPronaId(p.id)}
              style={[styles.opsion, zgjedhur && styles.opsionZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ selected: zgjedhur }}
              accessibilityLabel={`${p.emri}, ${p.vendi}`}
            >
              <View style={styles.foto}>
                <FotoEPrones lloji={p.lloji} pronaId={p.id} uri={p.foto ?? p.fotoEVizites} />
              </View>
              <View style={styles.opsionTekst}>
                <Text style={styles.opsionTitulli} numberOfLines={2}>
                  {p.emri}
                </Text>
                <Text style={styles.opsionNen}>{p.vendi}</Text>
              </View>
              <Radio zgjedhur={zgjedhur} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>{k.seksioni.lloji}</Text>
        {LLOJET_E_VIZITES.map((l) => {
          const zgjedhur = l.vlera === lloji;
          return (
            <Pressable
              key={l.vlera}
              onPress={() => zgjidhLlojin(l.vlera)}
              style={[styles.opsion, zgjedhur && styles.opsionZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ selected: zgjedhur }}
              accessibilityLabel={`${t.llojet[l.vlera]}, ${k.llojiNen[l.vlera]}`}
            >
              <View style={styles.ikonaPlote}>
                <UrezaIcon name={l.icon} size={26} color={colors.petrol} />
              </View>
              <View style={styles.opsionTekst}>
                <Text style={styles.opsionTitulli}>{t.llojet[l.vlera]}</Text>
                <Text style={styles.opsionNen}>{k.llojiNen[l.vlera]}</Text>
              </View>
              <Radio zgjedhur={zgjedhur} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>{k.seksioni.shpesh}</Text>
        {SHPESHTESITE.map((sh0) => {
          const emrat =
            sh0.vlera === "nje"
              ? { titulli: k.njeVizite, nentitulli: k.vetemKesajRadhe }
              : { titulli: k.paketat[sh0.vlera].emri, nentitulli: k.paketat[sh0.vlera].shkurt };
          // a client's first single visit costs 10 € (the server sets it; src/lib/kushtet.ts)
          const sh =
            sh0.vlera === "nje" && ePara
              ? { ...sh0, titulli: emrat.titulli, nentitulli: t.cmimi.vizitaEPare, cmimi: CMIMI_I_PARE, vizites: CMIMI_I_PARE }
              : { ...sh0, ...emrat };
          const zgjedhur = sh.vlera === shpeshtesia;
          return (
            <Pressable
              key={sh.vlera}
              onPress={() => setShpeshtesia(sh.vlera)}
              style={[styles.opsion, styles.opsionIUlet, zgjedhur && styles.opsionZgjedhur]}
              accessibilityRole="radio"
              accessibilityState={{ checked: zgjedhur }}
              accessibilityLabel={k.opsionEtiketa(sh.titulli, sh.nentitulli, sh.cmimi, sh.vizites, sh.kursen)}
            >
              <Radio zgjedhur={zgjedhur} />
              <View style={styles.opsionTekst}>
                <Text style={styles.opsionTitulli}>{sh.titulli}</Text>
                <Text style={styles.opsionNen}>{sh.nentitulli}</Text>
                {sh.kursen > 0 ? (
                  <View style={styles.kursen}>
                    <UrezaIcon name="sparkle" size={11} color={colors.ok} strokeWidth={2.6} />
                    <Text style={styles.kursenTeksti}>{k.kurseni(sh.kursen)}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.cmimiOpsionit}>
                <Text style={[styles.cmimiOpsionitVlera, zgjedhur && { color: colors.petrol }]}>{sh.cmimi} €</Text>
                <Text style={styles.opsionNen}>{sh.kursen > 0 ? k.vizitaKushton(sh.vizites) : k.perVizite}</Text>
              </View>
            </Pressable>
          );
        })}
        {paketa ? (
          <Text style={styles.dataTeksti}>{k.paRinovim}</Text>
        ) : null}
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>{k.seksioni.data}</Text>

        <Text style={styles.label}>{paketa ? k.ditaEPares : k.dataEVizites}</Text>
        <Kalendari zgjedhur={data} onZgjidh={setData} meVizita={meVizita} />
        {paketa ? (
          <View style={styles.datat}>
            <Text style={styles.label}>{k.datatEPaketes}</Text>
            <VijaKohore datat={datat} />
          </View>
        ) : (
          <Text style={styles.dataTeksti}>{dataEPlote(t, data)}</Text>
        )}
        {/* only for today or tomorrow: a calm amber choice with the bolt, never alarming red */}
        {mundUrgjente ? (
          <Pressable
            onPress={() => setUrgjenteZgjedhur((x) => !x)}
            style={({ pressed }) => [styles.urgjente, urgjenteZgjedhur && styles.urgjenteZgjedhur, pressed && styles.shtypur]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: urgjenteZgjedhur }}
            accessibilityLabel={k.urgjenteEtiketa(CMIMI_URGJENT, PJESA_E_MIKUT_URGJENT)}
          >
            <View style={[styles.urgjenteIkona, urgjenteZgjedhur && styles.urgjenteIkonaZgjedhur]}>
              <UrezaIcon name="bolt" size={20} color={urgjenteZgjedhur ? colors.ink : colors.kujdes} strokeWidth={2.4} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.urgjenteTitulli}>{k.urgjenteTitulli(CMIMI_URGJENT)}</Text>
              <Text style={styles.urgjenteTeksti}>{k.urgjenteTeksti(PJESA_E_MIKUT_URGJENT)}</Text>
            </View>
            <View style={[styles.urgjenteKutia, urgjenteZgjedhur && styles.urgjenteKutiaZgjedhur]}>
              {urgjenteZgjedhur ? <UrezaIcon name="check" size={15} color={colors.ink} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        ) : null}
        {vizitatEDites.length > 0 ? (
          <View style={styles.paralajmerim}>
            <UrezaIcon name="warning" size={20} color={colors.vizita} />
            <Text style={styles.paralajmerimText}>
              {k.keTashme(
                vizitatEDites.length,
                paketa ? null : dataShkurt(t, data),
                vizitatEDites
                  .map(
                    (v) =>
                      `${t.llojet[v.lloji]} (${pronat.find((p) => p.id === v.pronaId)?.emri ?? t.vizita.prona}${paketa ? `, ${dataShkurt(t, v.data)}` : ""})`,
                  )
                  .join(", "),
              )}
            </Text>
          </View>
        ) : null}

        <Fusha
          etiketa={k.udhezimeEtiketa}
          ikona="list"
          shumeRreshta
          value={udhezime}
          onChangeText={setUdhezime}
          onFocus={revealSoon}
          placeholder={k.udhezimePlaceholder}
          maxLength={500}
          ndihme={k.udhezimeNdihme(udhezime.length)}
        />
      </View>

      <View style={styles.seksion}>
        <Text style={styles.kicker}>{k.seksioni.cmimi}</Text>
        <View style={styles.cmimi}>
          <View style={styles.cmimiTekst}>
            <Text style={styles.cmimiVlera}>{paketa ? `${PAKETAT[paketa].cmimiGjithsej} €` : `${cmimi} €`}</Text>
            {urgjente ? (
              <View style={styles.urgjenteChip}>
                <UrezaIcon name="bolt" size={12} color={colors.ink} strokeWidth={2.6} />
                <Text style={styles.urgjenteChipTeksti}>{k.urgjenteChip(dataEPlote(t, data))}</Text>
              </View>
            ) : null}
            {paketa ? (
              <Text style={styles.cmimiNen}>{k.neMuaj(PAKETAT[paketa].vizita, cmimi)}</Text>
            ) : null}
            <Text style={styles.cmimiNen}>
              {k.ndarja(
                ndarjaECmimit(cmimi).miku,
                ndarjaECmimit(cmimi).urezes,
                cmimi === CMIMI_EURO ? "baze" : cmimi === CMIMI_URGJENT ? "urgjente" : cmimi === CMIMI_I_PARE ? "pare" : "paketa",
              )}
              . {k.paguhet}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/kushtet")}
            style={styles.kushtetLidhje}
            accessibilityRole="link"
            accessibilityLabel={k.kushtetEtiketa}
          >
            <Text style={styles.kushtetLidhjeTeksti}>{k.kushtet}</Text>
            <UrezaIcon name="arrow" size={16} color={colors.petrol} strokeWidth={2.6} />
          </Pressable>
        </View>

        <Kutia
          zgjedhur={pelqimi}
          onPress={() => setPelqimi((x) => !x)}
          teksti={lloji === "kujdes" ? k.pelqimiKujdes : k.pelqimiProne}
        />
        <Kutia
          zgjedhur={kushtet}
          onPress={() => setKushtetPer(kushtet ? null : cmimi)}
          teksti={
            paketa
              ? k.kushtetPaketa(PAKETAT[paketa].vizita, k.paketat[paketa].shkurt, cmimi, PAKETAT[paketa].cmimiGjithsej)
              : k.kushtetNje(urgjente, cmimi)
          }
        />
      </View>

      {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

      <Pressable
        style={[styles.primary, (duke || !pelqimi || !kushtet) && styles.disabled]}
        onPress={dergo}
        disabled={duke}
        accessibilityRole="button"
      >
        {duke ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Text style={styles.primaryText}>{paketa ? k.dergoPaketen(PAKETAT[paketa].vizita) : k.dergo}</Text>
            <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.3} />
          </>
        )}
      </Pressable>
    </>
  );
}

function Radio({ zgjedhur }: { zgjedhur: boolean }) {
  return (
    <View style={[styles.radio, zgjedhur && styles.radioZgjedhur]}>
      {zgjedhur ? <UrezaIcon name="check" size={16} color={colors.white} strokeWidth={3} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  seksion: { gap: 10 },
  kicker: { color: colors.teal, fontSize: 12, lineHeight: 16, fontFamily: font.w700, letterSpacing: 1.5 },
  opsion: {
    minHeight: 84,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: "#E3EAF0",
    borderRadius: 18,
  },
  opsionIUlet: { minHeight: 64, paddingLeft: 16 },
  opsionZgjedhur: { borderColor: colors.petrol },
  foto: { width: 64, height: 64, borderRadius: 14, overflow: "hidden" },
  ikonaPlote: { width: 56, height: 56, borderRadius: 17, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  opsionTekst: { flex: 1, gap: 2 },
  opsionTitulli: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  opsionNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  radioZgjedhur: { backgroundColor: colors.petrol, borderColor: colors.petrol },
  cmimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.ikonaBg,
  },
  cmimiTekst: { flex: 1, gap: 2 },
  cmimiVlera: { color: colors.ink, fontSize: 26, lineHeight: 32, fontFamily: font.w800 },
  shtypur: { opacity: 0.85 },
  urgjente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    padding: 12,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  urgjenteZgjedhur: { borderColor: colors.amber, backgroundColor: colors.kujdesBg },
  urgjenteIkona: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.kujdesBg, alignItems: "center", justifyContent: "center" },
  urgjenteIkonaZgjedhur: { backgroundColor: colors.amber },
  urgjenteTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  urgjenteTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  urgjenteKutia: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  urgjenteKutiaZgjedhur: { backgroundColor: colors.amber, borderColor: colors.amber },
  urgjenteChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    minHeight: 26,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 13,
    backgroundColor: colors.amber,
  },
  urgjenteChipTeksti: { flexShrink: 1, color: colors.ink, fontSize: 12, fontFamily: font.w800 },
  cmimiNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w500 },
  kushtetLidhje: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  kushtetLidhjeTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  label: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w700, marginTop: 4 },
  paralajmerim: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#FDECEA",
  },
  paralajmerimText: { flex: 1, color: "#7A1F1B", fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  datat: { gap: 8 },
  flex: { flex: 1, minWidth: 0 },
  sherbimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: rrezja.kartaVogel,
    backgroundColor: colors.zgjedhurBg,
    borderWidth: 1.5,
    borderColor: colors.ikonaBg,
  },
  sherbimiIkona: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sherbimiTitulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  sherbimiTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 18, fontFamily: font.w600 },
  kursen: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    minHeight: 22,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: colors.okBg,
    marginTop: 4,
  },
  kursenTeksti: { flexShrink: 1, color: colors.ok, fontSize: 12, fontFamily: font.w800 },
  cmimiOpsionit: { alignItems: "flex-end" },
  cmimiOpsionitVlera: { color: colors.ink, fontSize: 20, lineHeight: 24, fontFamily: font.w800 },
  vija: { paddingLeft: 2 },
  vijaRresht: { flexDirection: "row", gap: 12 },
  vijaMajtas: { alignItems: "center", width: 26 },
  vijaPika: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.petrol,
  },
  vijaPikaEPare: { backgroundColor: colors.petrol },
  vijaNr: { color: colors.petrol, fontSize: 12, fontFamily: font.w800 },
  vijaNrEPare: { color: colors.white },
  vijaLinja: { flex: 1, width: 2, minHeight: 14, backgroundColor: colors.line },
  vijaTrupi: { flex: 1, paddingBottom: 12 },
  vijaEtiketa: { color: colors.textSecondary, fontSize: 12, letterSpacing: 0.4, fontFamily: font.w800 },
  vijaData: { color: colors.ink, fontSize: 16, fontFamily: font.w700 },
  dataTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  input: {
    minHeight: 104,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    lineHeight: 23,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputFokus: { borderColor: colors.petrol },
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  primary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  dytesor: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  dytesorText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  bosh: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 8, borderWidth: 1, borderColor: "#E3EAF0" },
  boshTitle: { color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w800 },
  boshText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  sukses: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 24, gap: 14, ...hija.karta },
  suksesChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    minHeight: 30,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: colors.ikonaBg,
  },
  suksesChipTeksti: { flexShrink: 1, color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  suksesData: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  suksesIkona: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.teal, alignItems: "center", justifyContent: "center" },
  ruajturIkona: { backgroundColor: colors.amber },
  ruajturBanneri: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: rrezja.kartaVogel,
    backgroundColor: colors.kujdesBg,
  },
  ruajturFshij: { minHeight: 40, justifyContent: "center", paddingHorizontal: 8 },
  ruajturFshijTeksti: { color: colors.error, fontSize: 14, fontFamily: font.w800 },
  ruajturTeksti: { flex: 1, color: colors.kujdes, fontSize: 14, lineHeight: 19, fontFamily: font.w600 },
  suksesTitulli: { color: colors.ink, fontSize: 20, lineHeight: 28, fontFamily: font.w800 },
  suksesTeksti: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
});
