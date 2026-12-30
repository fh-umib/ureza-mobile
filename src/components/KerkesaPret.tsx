import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, font, rrezja } from "@/constants/ureza";
import { dataEPlote, gabimi, useTekstet } from "@/i18n";
import { useDhenat } from "@/lib/dhenat";
import {
  hiqKerkesen,
  kaArritur,
  pengesaPerDergim,
  useFormaHapur,
  useKerkesatERuajtura,
  type KerkesaERuajtur,
} from "@/lib/kerkesaERuajtur";
import { PA_LIDHJE } from "@/lib/lexo";
import { kaLidhje } from "@/lib/lidhja";
import { kerkoLejen } from "@/lib/pajisja";
import { useProfili } from "@/lib/profili";
import { useSesioni } from "@/lib/sesioni";

import { UrezaIcon } from "./UrezaIcon";
import { Butoni } from "./ui/Butoni";
import { useToast } from "./ui/Toast";

const PRITJA_MES_PROVAVE_MS = 6000;
const FORMA = "/kerko-vizite";

// the requests being sent right now: one is never sent twice at the same time
const neDergim = new Set<string>();

// A request written without internet waits on the phone. As soon as the server answers again, a
// complete one (the client had already tapped "Dërgo") is sent by itself and the result is shown;
// one that is half-written, or that no longer holds (the day, the property, the price, the terms),
// is asked about: change or continue it, delete it, or later. Mounted once, in the root layout,
// above every screen. While nothing waits it does nothing (no timer, no request).
export function KerkesaPret() {
  const { perdoruesi } = useSesioni();
  const { profili } = useProfili();
  const { burimiPronat, burimiVizitat, rifresko } = useDhenat();
  const router = useRouter();
  const pathname = usePathname();
  const teForma = useRef(false); // the form's "saved on your phone" message is on screen
  useEffect(() => {
    teForma.current = pathname === FORMA;
  }, [pathname]);
  const teRuajtura = useKerkesatERuajtura(perdoruesi?.id ?? null);
  const formaHapur = useFormaHapur();
  const kerkesa = teRuajtura[0] ?? null;
  const celesi = teRuajtura.map((k) => `${k.id}:${k.ruajturAt}`).join("|");
  const aktiv = kerkesa !== null && profili?.roli === "klient";

  // the list for which the server has answered; a new or changed request is checked again
  const [lidhurPer, setLidhurPer] = useState<string | null>(null);
  const [shtyre, setShtyre] = useState(false); // "Later": not asked again until the connection drops
  const [prova, setProva] = useState(0);
  // the request that has just reached the server: said in a sheet that stays until it is closed
  const [uDergua, setUDergua] = useState<KerkesaERuajtur | null>(null);

  useEffect(() => {
    // the open form looks after its own request
    if (!aktiv || formaHapur) return;
    let mbaroi = false;
    let ora: ReturnType<typeof setTimeout> | undefined;
    const provo = async () => {
      clearTimeout(ora);
      const po = await kaLidhje();
      if (mbaroi || neDergim.size > 0) return; // the sheet that is sending says how it went
      if (!po) {
        setLidhurPer(null);
        setShtyre(false);
        clearTimeout(ora);
        ora = setTimeout(() => void provo(), PRITJA_MES_PROVAVE_MS);
        return;
      }
      // one that had reached the server before the connection dropped is not asked about at all
      for (const k of teRuajtura) {
        if (k.gati && (await kaArritur(k)) === "po") {
          if (mbaroi) return;
          setUDergua(k);
          hiqKerkesen(k.id); // the list changes, so this effect starts again for the others
          if (teForma.current) router.dismissTo("/oda"); // it no longer waits
          void rifresko();
          return;
        }
      }
      await rifresko(); // the properties and visits as they are now, for the checks before sending
      if (!mbaroi) setLidhurPer(celesi);
    };
    void provo();
    const kthimi = AppState.addEventListener("change", (s) => {
      if (s === "active") void provo();
    });
    return () => {
      mbaroi = true;
      clearTimeout(ora);
      kthimi.remove();
    };
  }, [aktiv, celesi, formaHapur, prova, rifresko, router, teRuajtura]);

  if (uDergua && uDergua.uid === perdoruesi?.id) return <UDergua kerkesa={uDergua} mbyll={() => setUDergua(null)} />;
  const ngarkuar = [burimiPronat, burimiVizitat].every((b) => b === "supabase" || b === "demo");
  if (!aktiv || shtyre || formaHapur || lidhurPer !== celesi || !ngarkuar) return null;
  return (
    <Pyetja
      key={`${kerkesa.id}:${kerkesa.ruajturAt}`}
      kerkesa={kerkesa}
      meVone={() => setShtyre(true)}
      uDergua={() => {
        setUDergua(kerkesa);
        hiqKerkesen(kerkesa.id);
        void rifresko(); // one that had already arrived is not in the list on the phone yet
      }}
      paLidhje={() => {
        // tried again by itself when the connection is back
        setLidhurPer(null);
        setProva((n) => n + 1);
      }}
    />
  );
}

// The answer after sending, when it worked.
function UDergua({ kerkesa: k, mbyll }: { kerkesa: KerkesaERuajtur; mbyll: () => void }) {
  const t = useTekstet();
  const router = useRouter();
  const pathname = usePathname();
  const mbylle = () => {
    mbyll();
    if (pathname === FORMA) router.dismissTo("/ballina"); // its "saved, not sent" message is no longer true
    // now the client sees why: the push says when a Miku accepts and when the report is ready
    void kerkoLejen(t.njoftimet.kanali);
  };
  useMbrapa(mbylle);
  return (
    <Fleta>
      <Rezultati mire titulli={t.ruajtja.sukses} />
      <KartaEKerkeses kerkesa={k} />
      <Text style={styles.teksti}>{t.ruajtja.suksesTeksti}</Text>
      <Butoni
        etiketa={t.kerko.shikoNeOde}
        ikona="arrow"
        onPress={() => {
          mbyll();
          router.dismissTo("/oda");
          void kerkoLejen(t.njoftimet.kanali);
        }}
      />
      <Butoni etiketa={t.kerko.mbyll} varianti="dytesor" onPress={mbylle} />
    </Fleta>
  );
}

function Pyetja({
  kerkesa: k,
  meVone,
  uDergua,
  paLidhje,
}: {
  kerkesa: KerkesaERuajtur;
  meVone: () => void;
  uDergua: () => void;
  paLidhje: () => void;
}) {
  const t = useTekstet();
  const r = t.ruajtja;
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const { pronat, vizitat, kerkoVizite } = useDhenat();
  const [teFshihet, setTeFshihet] = useState(false);
  // why it was not sent, after a try that failed
  const [deshtoi, setDeshtoi] = useState<string | null>(null);

  const pengesa = pengesaPerDergim(
    k,
    pronat.map((p) => p.id),
    vizitat.length === 0,
  );

  // complete and still valid: it is sent by itself
  const [vetvetiu] = useState(pengesa === null);
  const [duke, setDuke] = useState(vetvetiu);

  // after a failed try without internet, closing the sheet leaves it to be tried again by itself
  const lere = deshtoi === PA_LIDHJE ? paLidhje : meVone;
  // Android's back button means "later", never "delete"; while it is being sent it does nothing
  useMbrapa(() => {
    if (!duke) lere();
  });

  async function dergo() {
    if (neDergim.has(k.id) || pengesa || !k.pronaId || !k.pelqimiAt) return;
    neDergim.add(k.id);
    setDuke(true);
    const arriti = await kaArritur(k);
    const mesazh =
      arriti === "po"
        ? null
        : arriti === "pa_lidhje"
          ? PA_LIDHJE
          : await kerkoVizite({
              pronaId: k.pronaId,
              lloji: k.lloji,
              data: k.data,
              udhezime: k.udhezime,
              pelqimiAt: k.pelqimiAt,
              ...(k.shpeshtesia === "nje" ? {} : { paketa: k.shpeshtesia }),
              ...(k.urgjente ? { urgjente: true } : {}),
            });
    neDergim.delete(k.id);
    setDuke(false);
    if (mesazh) setDeshtoi(mesazh);
    else uDergua();
  }

  const dergoTani = useRef(dergo);
  useEffect(() => {
    dergoTani.current = dergo;
  });
  useEffect(() => {
    if (vetvetiu) void dergoTani.current();
  }, [vetvetiu]);
  // the connection dropped while sending: it is tried again as soon as it is back
  useEffect(() => {
    if (deshtoi !== PA_LIDHJE || duke) return;
    let mbaroi = false;
    const ora = setInterval(() => {
      void kaLidhje().then((po) => {
        if (po && !mbaroi) void dergoTani.current();
      });
    }, PRITJA_MES_PROVAVE_MS);
    return () => {
      mbaroi = true;
      clearInterval(ora);
    };
  }, [deshtoi, duke]);

  function hape() {
    meVone();
    const te = { pathname: FORMA, params: { ruajtur: k.id } } as const;
    if (pathname === FORMA) router.replace(te);
    else router.push(te);
  }

  if (duke) {
    return (
      <Fleta>
        <View style={styles.rezultati} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.petrol} size="large" />
          <Text style={[styles.titulli, styles.flex]}>{r.dukeDerguar}</Text>
        </View>
        <KartaEKerkeses kerkesa={k} />
      </Fleta>
    );
  }

  return (
    <Fleta>
      {deshtoi ? (
        <Rezultati titulli={r.deshtoi} />
      ) : (
        <>
          <Text style={styles.titulli} accessibilityRole="header">
            {r.pyetja}
          </Text>
          <Text style={styles.teksti}>{k.gati ? r.pyetjaGati : r.pyetjaNisur}</Text>
        </>
      )}

      <KartaEKerkeses kerkesa={k} />

      {pengesa && pengesa !== "e_paplotesuar" ? <Text style={styles.pengesa}>{r.pengesat[pengesa]}</Text> : null}
      {deshtoi ? (
        <Text style={styles.teksti}>{deshtoi === PA_LIDHJE ? r.deshtoiLidhja : `${gabimi(t, deshtoi)} ${r.mbetet}`}</Text>
      ) : null}

      {teFshihet ? (
        <>
          <Text style={styles.teksti}>{r.teFshihet}</Text>
          <Butoni
            etiketa={r.poFshij}
            varianti="rrezik"
            onPress={() => {
              hiqKerkesen(k.id);
              toast.info(r.uFshi);
              if (pathname === FORMA) router.dismissTo("/ballina");
            }}
          />
          <Butoni etiketa={r.joFshij} varianti="dytesor" onPress={() => setTeFshihet(false)} />
        </>
      ) : (
        <>
          {pengesa ? null : <Butoni etiketa={deshtoi ? r.provo : r.dergo} ikona="arrow" onPress={() => void dergo()} />}
          <Butoni
            etiketa={k.gati ? r.ndrysho : r.vazhdo}
            varianti={pengesa ? "kryesor" : "dytesor"}
            onPress={hape}
          />
          <View style={styles.fundi}>
            <Butoni etiketa={r.fshij} varianti="i_lehte" ikonaMajtas="trash" onPress={() => setTeFshihet(true)} />
            <Butoni etiketa={deshtoi === PA_LIDHJE ? t.kerko.mbyll : r.meVone} varianti="i_lehte" onPress={lere} />
          </View>
        </>
      )}
    </Fleta>
  );
}

function useMbrapa(veprimi: () => void) {
  useEffect(() => {
    const mbrapa = BackHandler.addEventListener("hardwareBackPress", () => {
      veprimi();
      return true;
    });
    return () => mbrapa.remove();
  }, [veprimi]);
}

// The sheet over the whole app.
function Fleta({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Animated.View style={styles.mbulesa} entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} accessibilityViewIsModal>
      <View style={[styles.fleta, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <ScrollView contentContainerStyle={styles.permbajtja} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </View>
    </Animated.View>
  );
}

// Sent or not sent, in words with an icon, never colour alone.
function Rezultati({ mire = false, titulli }: { mire?: boolean; titulli: string }) {
  return (
    <View style={styles.rezultati} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <View style={[styles.rezultatiIkona, { backgroundColor: mire ? colors.ok : colors.error }]}>
        <UrezaIcon name={mire ? "check" : "close"} size={26} color={colors.white} strokeWidth={2.8} />
      </View>
      <Text style={[styles.titulli, styles.flex, { color: mire ? colors.ok : colors.error }]}>{titulli}</Text>
    </View>
  );
}

function KartaEKerkeses({ kerkesa: k }: { kerkesa: KerkesaERuajtur }) {
  const t = useTekstet();
  return (
    <View style={styles.kerkesa}>
      <View style={styles.ikona}>
        <UrezaIcon name={k.lloji === "kujdes" ? "heart" : "home"} size={20} color={colors.petrol} strokeWidth={2.3} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.kerkesaTitulli}>
          {t.llojet[k.lloji]} · {k.pronaEmri}
        </Text>
        <Text style={styles.kerkesaTeksti}>
          {k.shpeshtesia === "nje" ? "" : `${t.kerko.paketat[k.shpeshtesia].emri} · `}
          {dataEPlote(t, k.data)}
          {k.cmimi === null ? "" : ` · ${t.kerko.vizitaKushton(k.cmimi)}`}
        </Text>
        {k.udhezime ? (
          <Text style={styles.kerkesaTeksti} numberOfLines={2}>
            {k.udhezime}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// On Ballina, for as long as a request waits: it says what happens with it, and opens it.
export function KartaEKerkesesQePret() {
  const { perdoruesi } = useSesioni();
  const teRuajtura = useKerkesatERuajtura(perdoruesi?.id ?? null);
  const r = useTekstet().ruajtja;
  const router = useRouter();
  if (teRuajtura.length === 0) return null;
  const teksti = teRuajtura[0].gati ? r.kartaTeksti : r.kartaNisur;
  return (
    <Pressable
      style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
      onPress={() => router.push({ pathname: FORMA, params: { ruajtur: teRuajtura[0].id } })}
      accessibilityRole="button"
      accessibilityLabel={`${r.karta(teRuajtura.length)}. ${teksti}`}
    >
      <View style={styles.kartaIkona}>
        <UrezaIcon name="clock" size={22} color={colors.kujdes} strokeWidth={2.2} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.kerkesaTitulli}>{r.karta(teRuajtura.length)}</Text>
        <Text style={styles.kerkesaTeksti}>{teksti}</Text>
      </View>
      <UrezaIcon name="chevron" size={20} color={colors.kujdes} strokeWidth={2.4} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: "flex-end", backgroundColor: "rgba(11,37,48,0.55)" },
  fleta: { maxHeight: "88%", backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  permbajtja: { paddingTop: 24, paddingHorizontal: 20, gap: 14 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  teksti: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  kerkesa: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  ikona: { width: 40, height: 40, borderRadius: rrezja.ikona, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  kerkesaTitulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  kerkesaTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  pengesa: {
    padding: 12,
    borderRadius: rrezja.chip,
    backgroundColor: colors.kujdesBg,
    color: colors.kujdes,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: font.w600,
  },
  rezultati: { flexDirection: "row", alignItems: "center", gap: 14 },
  rezultatiIkona: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  fundi: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 8 },
  karta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: rrezja.kartaVogel,
    borderWidth: 1,
    borderColor: "#F5D8A6",
    backgroundColor: colors.kujdesBg,
  },
  kartaIkona: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#FFE3B3", alignItems: "center", justifyContent: "center" },
  shtypur: { opacity: 0.85 },
});
