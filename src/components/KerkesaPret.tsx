import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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

// A request written without internet waits on the phone. This asks what to do with it as soon as the
// server answers again: send it, continue writing it, delete it, or later. Mounted once, in the root
// layout, above every screen. While nothing waits it does nothing (no timer, no request).
export function KerkesaPret() {
  const { perdoruesi } = useSesioni();
  const { profili } = useProfili();
  const { burimiPronat, burimiVizitat, rifresko } = useDhenat();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const teForma = useRef(false); // the form's "saved on your phone" message is on screen
  useEffect(() => {
    teForma.current = pathname === FORMA;
  }, [pathname]);
  const r = useTekstet().ruajtja;
  const teRuajtura = useKerkesatERuajtura(perdoruesi?.id ?? null);
  const formaHapur = useFormaHapur();
  const kerkesa = teRuajtura[0] ?? null;
  const celesi = teRuajtura.map((k) => `${k.id}:${k.ruajturAt}`).join("|");
  const aktiv = kerkesa !== null && profili?.roli === "klient";

  // the list for which the server has answered; a new or changed request is checked again
  const [lidhurPer, setLidhurPer] = useState<string | null>(null);
  const [shtyre, setShtyre] = useState(false); // "Later": not asked again until the connection drops
  const [prova, setProva] = useState(0);

  useEffect(() => {
    // the open form looks after its own request
    if (!aktiv || formaHapur) return;
    let mbaroi = false;
    let ora: ReturnType<typeof setTimeout> | undefined;
    const provo = async () => {
      clearTimeout(ora);
      const po = await kaLidhje();
      if (mbaroi) return;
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
          toast.info(r.kishteArritur);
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
  }, [aktiv, celesi, formaHapur, prova, r, rifresko, router, teRuajtura, toast]);

  const ngarkuar = [burimiPronat, burimiVizitat].every((b) => b === "supabase" || b === "demo");
  if (!aktiv || shtyre || formaHapur || lidhurPer !== celesi || !ngarkuar) return null;
  return (
    <Pyetja
      key={`${kerkesa.id}:${kerkesa.ruajturAt}`}
      kerkesa={kerkesa}
      meVone={() => setShtyre(true)}
      raPrape={() => {
        setLidhurPer(null);
        setProva((n) => n + 1);
      }}
    />
  );
}

function Pyetja({ kerkesa: k, meVone, raPrape }: { kerkesa: KerkesaERuajtur; meVone: () => void; raPrape: () => void }) {
  const t = useTekstet();
  const r = t.ruajtja;
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { pronat, vizitat, kerkoVizite } = useDhenat();
  const [duke, setDuke] = useState(false);
  const [teFshihet, setTeFshihet] = useState(false);
  const [gabim, setGabim] = useState<string | null>(null);

  const pengesa = pengesaPerDergim(
    k,
    pronat.map((p) => p.id),
    vizitat.length === 0,
  );

  // Android's back button means "later", never "delete"
  useEffect(() => {
    const mbrapa = BackHandler.addEventListener("hardwareBackPress", () => {
      meVone();
      return true;
    });
    return () => mbrapa.remove();
  }, [meVone]);

  function perfundoi(teksti: string) {
    hiqKerkesen(k.id);
    toast.sukses(teksti);
    router.dismissTo("/oda");
  }

  async function dergo() {
    if (duke || pengesa || !k.pronaId || !k.pelqimiAt) return;
    setDuke(true);
    setGabim(null);
    const arriti = await kaArritur(k);
    if (arriti === "po") {
      perfundoi(r.kishteArritur);
      return;
    }
    const mesazh =
      arriti === "pa_lidhje"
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
    setDuke(false);
    if (mesazh === PA_LIDHJE) {
      toast.gabim(r.prapePaLidhje);
      raPrape();
      return;
    }
    if (mesazh) {
      setGabim(gabimi(t, mesazh));
      return;
    }
    void kerkoLejen(t.njoftimet.kanali);
    perfundoi(r.uDergua);
  }

  function hape() {
    meVone();
    const te = { pathname: FORMA, params: { ruajtur: k.id } } as const;
    if (pathname === FORMA) router.replace(te);
    else router.push(te);
  }

  return (
    <Animated.View style={styles.mbulesa} entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} accessibilityViewIsModal>
      <View style={[styles.fleta, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <ScrollView contentContainerStyle={styles.permbajtja} showsVerticalScrollIndicator={false}>
          <Text style={styles.titulli} accessibilityRole="header">
            {r.pyetja}
          </Text>
          <Text style={styles.teksti}>{k.gati ? r.pyetjaGati : r.pyetjaNisur}</Text>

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

          {pengesa && pengesa !== "e_paplotesuar" ? <Text style={styles.pengesa}>{r.pengesat[pengesa]}</Text> : null}
          {gabim ? <Text style={styles.gabim}>{gabim}</Text> : null}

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
              {pengesa ? null : <Butoni etiketa={r.dergo} ikona="arrow" onPress={() => void dergo()} duke={duke} />}
              <Butoni
                etiketa={k.gati ? r.ndrysho : r.vazhdo}
                varianti={pengesa ? "kryesor" : "dytesor"}
                onPress={hape}
                joAktiv={duke}
              />
              <View style={styles.fundi}>
                <Butoni etiketa={r.fshij} varianti="i_lehte" ikonaMajtas="trash" onPress={() => setTeFshihet(true)} joAktiv={duke} />
                <Butoni etiketa={r.meVone} varianti="i_lehte" onPress={meVone} joAktiv={duke} />
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Animated.View>
  );
}

// On Ballina, for as long as a request waits: it says that it was not sent, and opens it.
export function KartaEKerkesesQePret() {
  const { perdoruesi } = useSesioni();
  const teRuajtura = useKerkesatERuajtura(perdoruesi?.id ?? null);
  const r = useTekstet().ruajtja;
  const router = useRouter();
  if (teRuajtura.length === 0) return null;
  return (
    <Pressable
      style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
      onPress={() => router.push({ pathname: FORMA, params: { ruajtur: teRuajtura[0].id } })}
      accessibilityRole="button"
      accessibilityLabel={`${r.karta(teRuajtura.length)}. ${r.kartaTeksti}`}
    >
      <View style={styles.kartaIkona}>
        <UrezaIcon name="clock" size={22} color={colors.kujdes} strokeWidth={2.2} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.kerkesaTitulli}>{r.karta(teRuajtura.length)}</Text>
        <Text style={styles.kerkesaTeksti}>{r.kartaTeksti}</Text>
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
  gabim: { color: colors.error, fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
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
