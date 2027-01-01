import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { MesazheTeReja } from "@/components/Biseda";
import { EkraniMeHero } from "@/components/EkraniMeHero";
import { HapatEVizites } from "@/components/HapatEVizites";
import { Ikona, type EmriIIkones } from "@/components/Ikona";
import { FotoEPrones } from "@/components/FotoEPrones";
import { KartaEKerkesesQePret } from "@/components/KerkesaPret";
import { LejoNjoftimet } from "@/components/LejoNjoftimet";
import { Seksioni } from "@/components/Seksioni";
import { StatusiChip } from "@/components/StatusiChip";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { SkeletiIKartes } from "@/components/ui/Skeleti";
import { colors, font, hija } from "@/constants/ureza";
import { useDhenat } from "@/lib/dhenat";
import { dataEPlote, dataShkurt, useTekstet, type Tekstet } from "@/i18n";
import { CMIMI_EURO } from "@/lib/kushtet";
import { useProfili } from "@/lib/profili";
import { SHERBIMET, type Sherbimi } from "@/lib/sherbimet";
import type { Prona } from "@/lib/pronat";
import { dataNeTekst, type Vizita } from "@/lib/vizitat";

// The earliest visit that is still ahead (today or later): not one whose report is already here.
function vizitaERadhes(vizitat: Vizita[]): Vizita | null {
  const sot = dataNeTekst(new Date());
  const para = vizitat.filter((v) => v.data >= sot && ["kerkuar", "pranuar", "vizita"].includes(v.statusi));
  para.sort((a, b) => a.data.localeCompare(b.data));
  return para[0] ?? null;
}

// One sentence under the steps of the last visit: what is happening now.
function caNdodh(t: Tekstet, v: Vizita): string {
  if (v.statusi === "kundershtuar" && v.shqyrtuarAt && v.vendimiAdminit) return t.ballina.adminiVendosi(t.vendimet[v.vendimiAdminit]);
  return t.ballina.caNdodh[v.statusi](v.mikuEmri ?? null);
}

// Each block slides in a little after the one above it.
function Hyrje({ i, children }: { i: number; children: ReactNode }) {
  return <Animated.View entering={FadeInDown.delay(80 * i).duration(420)}>{children}</Animated.View>;
}

export default function Ballina() {
  const router = useRouter();
  const { profili } = useProfili();
  const { pronat, burimiPronat, vizitat, burimiVizitat } = useDhenat();

  const radhes = vizitaERadhes(vizitat);
  const eFundit = [...vizitat].sort((a, b) => b.krijuar.localeCompare(a.krijuar))[0] ?? null;
  const pronaEFundit = eFundit ? pronat.find((p) => p.id === eFundit.pronaId) : undefined;
  // a report waiting for the client's decision comes first
  const presin = vizitat.filter((v) => v.statusi === "raporti_gati");
  const aktive = vizitat.filter((v) => v.statusi !== "miratuar" && v.statusi !== "kundershtuar").length;
  const raporte = vizitat.filter((v) => ["raporti_gati", "miratuar", "kundershtuar"].includes(v.statusi)).length;
  const emri = profili?.emri?.trim().split(/\s+/)[0];
  const t = useTekstet();
  const pershendetja = t.ballina.pershendetja(new Date().getHours());

  const hapViziten = (id: string) => router.push({ pathname: "/vizita/[id]", params: { id } });

  return (
    <EkraniMeHero
      kicker={t.ballina.kicker}
      title={emri ? `${pershendetja}, ${emri}!` : `${pershendetja}!`}
      subtitle={radhes ? t.ballina.vizitaERadhes(dataEPlote(t, radhes.data)) : t.ballina.paVizite}
      veprimi={{
        ikona: "bell",
        etiketa: t.profili.njoftimet,
        // `kerkesa` changes on every tap, so Profili scrolls again even when it is already open there
        onPress: () => router.navigate({ pathname: "/profili", params: { te: "njoftimet", kerkesa: String(Date.now()) } }),
      }}
    >
      <Hyrje i={0}>
        <View style={styles.shifrat}>
          <Shifra
            ikona="pronat"
            toni={{ fg: colors.petrol, bg: colors.ikonaBg }}
            vlera={pronat.length}
            etiketa={t.ballina.shifraProna}
            onPress={() => router.navigate("/pronat")}
          />
          <Shifra
            ikona="koha"
            toni={{ fg: colors.kujdes, bg: colors.kujdesBg }}
            vlera={aktive}
            etiketa={t.ballina.shifraNeProces}
            onPress={() => router.navigate("/oda")}
          />
          <Shifra
            ikona="miratuar"
            toni={{ fg: colors.ok, bg: colors.okBg }}
            vlera={raporte}
            etiketa={t.ballina.shifraRaporte}
            onPress={() => router.navigate("/oda")}
          />
        </View>
      </Hyrje>

      <KartaEKerkesesQePret />
      <MesazheTeReja />
      <LejoNjoftimet />

      {presin[0] ? (
        <Hyrje i={1}>
          <Pressable
            style={({ pressed }) => [styles.njoftim, pressed && styles.shtypur]}
            onPress={() => hapViziten(presin[0].id)}
            accessibilityRole="button"
            accessibilityLabel={t.ballina.raportiGatiEtiketa}
          >
            <View style={styles.njoftimIkona}>
              <Ikona emri="vendim" madhesia={22} ngjyra={colors.kujdes} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.njoftimTitulli}>
                {presin.length > 1 ? t.ballina.raportePresin(presin.length) : t.ballina.raportiGati}
              </Text>
              <Text style={styles.njoftimTeksti}>{t.ballina.raportiGatiTeksti}</Text>
            </View>
            <ShigjetaRrethi ngjyra={colors.kujdes} sfondi="#FFE3B3" />
          </Pressable>
        </Hyrje>
      ) : null}

      <Hyrje i={2}>
        {eFundit ? (
          <Pressable
            style={({ pressed }) => [styles.kartaVizites, pressed && styles.shtypur]}
            onPress={() => hapViziten(eFundit.id)}
            accessibilityRole="button"
            accessibilityLabel={`${t.llojet[eFundit.lloji]}, ${pronaEFundit?.emri ?? t.ballina.prona}. ${t.ballina.hapDetajet}`}
          >
            <View style={styles.vizitaFoto}>
              <FotoEPrones
                lloji={eFundit.lloji === "inspektim" ? (pronaEFundit?.lloji ?? "shtepi") : "prindert"}
                pronaId={pronaEFundit?.id}
                uri={pronaEFundit?.foto ?? pronaEFundit?.fotoEVizites}
              />
              <View style={styles.vizitaEtiketa}>
                <Ikona emri="kalendar" madhesia={13} ngjyra={colors.white} />
                <Text style={styles.vizitaEtiketaTeksti}>
                  {t.ballina.vizitaEFundit} · {dataShkurt(t, eFundit.data)}
                </Text>
              </View>
            </View>
            <View style={styles.vizitaTrupi}>
              <View style={styles.vizitaTitujt}>
                <View style={styles.flex}>
                  <Text style={styles.titulli} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                    {t.llojet[eFundit.lloji]}
                  </Text>
                  <Text style={styles.nen} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                    {pronaEFundit?.emri ?? t.ballina.prona}
                  </Text>
                </View>
                <StatusiChip statusi={eFundit.statusi} />
              </View>
              <View style={styles.hapat}>
                <HapatEVizites statusi={eFundit.statusi} />
              </View>
              <Text style={styles.nen}>{caNdodh(t, eFundit)}</Text>
              <View style={styles.kartaFund}>
                <Text style={styles.kartaFundTeksti}>{t.ballina.shikoDetajet}</Text>
                <ShigjetaRrethi />
              </View>
            </View>
          </Pressable>
        ) : burimiVizitat === "duke_ngarkuar" ? (
          <SkeletiIKartes />
        ) : (
          <View style={styles.karta}>
            <Text style={styles.kicker}>{t.ballina.filloKetu}</Text>
            <Text style={styles.titulli}>{t.ballina.endeNukKeVizita}</Text>
            <Text style={styles.nen}>{t.ballina.zgjidhMePoshte}</Text>
          </View>
        )}
      </Hyrje>

      <Hyrje i={3}>
        <Seksioni ikona="vizitat" titulli={t.ballina.caTeKontrollojme} />
        <View style={styles.katalogu}>
          {SHERBIMET.map((s) => (
            <KartaESherbimit key={s.id} sherbimi={s} onPress={() => router.push({ pathname: "/sherbimi/[id]", params: { id: s.id } })} />
          ))}
        </View>
      </Hyrje>

      {vizitat.length < 3 ? (
        <Hyrje i={4}>
          <SiFunksionon />
        </Hyrje>
      ) : null}

      <Hyrje i={5}>
        <Seksioni
          ikona="pronat"
          titulli={t.ballina.pronatEMia}
          lidhja={{ etiketa: t.ballina.teGjitha, onPress: () => router.navigate("/pronat") }}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.rrjedha}
          contentContainerStyle={styles.rrjedhaBrenda}
        >
          {pronat.map((prona) => (
            <KartaEPrones
              key={prona.id}
              prona={prona}
              onPress={() => router.navigate({ pathname: "/pronat", params: { prona: prona.id } })}
            />
          ))}
          {burimiPronat === "supabase" ? (
            <Pressable
              style={({ pressed }) => [styles.shtoProne, pressed && styles.shtypur]}
              onPress={() => router.navigate("/pronat")}
              accessibilityRole="button"
              accessibilityLabel={t.ballina.shtoNjeProne}
            >
              <View style={styles.shtoRrethi}>
                <UrezaIcon name="plus" size={26} color={colors.petrol} strokeWidth={2.4} />
              </View>
              <Text style={styles.shtoTeksti}>{t.ballina.shtoProne}</Text>
              <Text style={styles.shtoNen}>{t.ballina.shtoNen}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </Hyrje>

      <Hyrje i={6}>
        <Pressable
          style={({ pressed }) => [styles.besimi, pressed && styles.shtypur]}
          onPress={() => router.push("/kushtet")}
          accessibilityRole="link"
          accessibilityLabel={t.ballina.besimiEtiketa}
        >
          <View style={styles.besimiIkona}>
            <Ikona emri="miratuar" madhesia={20} ngjyra={colors.ok} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.besimiTitulli}>
              {t.ballina.mikuIVerifikuar} · {vizitat.length === 0 ? t.cmimi.vizitaEPare : t.cmimi.perVizite}
            </Text>
            <Text style={styles.besimiTeksti}>{t.ballina.besimiTeksti}</Text>
          </View>
          <UrezaIcon name="chevron" size={20} color={colors.petrol} strokeWidth={2.4} />
        </Pressable>
      </Hyrje>
    </EkraniMeHero>
  );
}

// The round arrow that says "this opens something".
function ShigjetaRrethi({ ngjyra = colors.white, sfondi = colors.petrol }: { ngjyra?: string; sfondi?: string }) {
  return (
    <View style={[styles.shigjeta, { backgroundColor: sfondi }]}>
      <UrezaIcon name="arrow" size={18} color={ngjyra} strokeWidth={2.6} />
    </View>
  );
}

function Shifra({
  ikona,
  toni,
  vlera,
  etiketa,
  onPress,
}: {
  ikona: EmriIIkones;
  toni: { fg: string; bg: string };
  vlera: number;
  etiketa: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.shifra, pressed && styles.shtypur]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${etiketa}: ${vlera}`}
    >
      <View style={[styles.shifraIkona, { backgroundColor: toni.bg }]}>
        <Ikona emri={ikona} madhesia={18} ngjyra={toni.fg} />
      </View>
      <Text style={styles.shifraVlera}>{vlera}</Text>
      <Text style={styles.shifraEtiketa}>{etiketa}</Text>
    </Pressable>
  );
}

// One service of the catalog (src/lib/sherbimet.ts), as on TaskRabbit's "Popular Projects": a
// photo with the service's icon, the title, one line of what it covers and "nga X €". The monthly
// package carries a small "Kurseni" badge. It opens the service page, not the form, so the client
// first sees what is included and a sample report.
function KartaESherbimit({ sherbimi, onPress }: { sherbimi: Sherbimi; onPress: () => void }) {
  const t = useTekstet();
  const { titulli, nentitulli } = t.sherbimet[sherbimi.id];
  const ngjyra = sherbimi.lloji === "kujdes" ? colors.teal : colors.petrol;
  const kursen = sherbimi.paketa ? CMIMI_EURO - sherbimi.cmimiNga : 0;
  return (
    <Pressable
      style={({ pressed }) => [styles.sherbimi, pressed && styles.shtypur]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.ballina.sherbimiEtiketa(titulli, nentitulli, sherbimi.cmimiNga, kursen)}
    >
      <View style={styles.veprimiFoto}>
        {/* the service id picks the drawing, so the six cards do not all show the same house */}
        <FotoEPrones lloji={sherbimi.prona} sherbimi={sherbimi.id} />
        {kursen > 0 ? (
          <View style={styles.kursen}>
            <UrezaIcon name="sparkle" size={11} color={colors.ink} strokeWidth={2.6} />
            <Text style={styles.kursenTeksti}>{t.cmimi.kurseni}</Text>
          </View>
        ) : null}
        <View style={[styles.veprimiIkona, { backgroundColor: ngjyra }]}>
          <UrezaIcon name={sherbimi.ikona} size={18} color={colors.white} strokeWidth={2.3} />
        </View>
      </View>
      <View style={styles.veprimiTrupi}>
        <Text style={styles.veprimiTitulli} numberOfLines={2}>
          {titulli}
        </Text>
        <Text style={styles.sherbimiNen} numberOfLines={2}>
          {nentitulli}
        </Text>
        <View style={styles.sherbimiFund}>
          <Text style={styles.sherbimiCmimi}>
            {t.cmimi.nga} <Text style={styles.sherbimiCmimiVlera}>{sherbimi.cmimiNga} €</Text>
          </Text>
          <View style={[styles.sherbimiShigjeta, { backgroundColor: ngjyra }]}>
            <UrezaIcon name="arrow" size={13} color={colors.white} strokeWidth={2.8} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const IKONAT_E_URES: IconName[] = ["doc", "pin", "check"];

function SiFunksionon() {
  const t = useTekstet();
  const HAPAT_E_URES = t.ballina.hapatEUres.map((h, i) => ({ ...h, icon: IKONAT_E_URES[i] }));
  return (
    <View style={styles.siKarta}>
      <Text style={styles.kicker}>{t.ballina.siFunksionon}</Text>
      <View style={styles.siRreshti}>
        {HAPAT_E_URES.map((h, i) => (
          <View key={h.titulli} style={styles.siHapi}>
            <View style={styles.siIkonaRreshti}>
              <View style={[styles.siVija, i === 0 && styles.pa]} />
              <View style={styles.siIkona}>
                <UrezaIcon name={h.icon} size={22} color={colors.white} strokeWidth={2.3} />
                <View style={styles.siNumri}>
                  <Text maxFontSizeMultiplier={1.1} style={styles.siNumriTeksti}>{i + 1}</Text>
                </View>
              </View>
              <View style={[styles.siVija, i === HAPAT_E_URES.length - 1 && styles.pa]} />
            </View>
            <Text style={styles.siTitulli}>{h.titulli}</Text>
            <Text style={styles.siTeksti}>{h.teksti}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function KartaEPrones({ prona, onPress }: { prona: Prona; onPress: () => void }) {
  const t = useTekstet();
  return (
    <Pressable
      style={({ pressed }) => [styles.prona, pressed && styles.shtypur]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t.ballina.hapPronenEtiketa(prona.emri, prona.vendi)}
    >
      <View style={styles.pronaFoto}>
        <FotoEPrones lloji={prona.lloji} pronaId={prona.id} uri={prona.foto ?? prona.fotoEVizites} />
        <View style={styles.pronaVendi}>
          <UrezaIcon name="pin" size={13} color={colors.white} strokeWidth={2.4} />
          <Text style={styles.pronaVendiTeksti} numberOfLines={1}>
            {prona.vendi}
          </Text>
        </View>
      </View>
      <Text style={styles.pronaEmri} numberOfLines={2}>
        {prona.emri}
      </Text>
      <View style={styles.pronaFund}>
        <Text style={styles.pronaCta}>{t.ballina.hapPronen}</Text>
        <UrezaIcon name="arrow" size={16} color={colors.petrol} strokeWidth={2.6} />
      </View>
    </Pressable>
  );
}


const styles = StyleSheet.create({
  flex: { flex: 1 },
  shtypur: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  pa: { backgroundColor: "transparent" },

  shifrat: { flexDirection: "row", gap: 10 },
  shifra: { flex: 1, backgroundColor: colors.white, borderRadius: 18, padding: 12, gap: 2, ...hija.karta },
  shifraIkona: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  shifraVlera: { color: colors.ink, fontSize: 26, lineHeight: 34, fontFamily: font.w800 },
  shifraEtiketa: { color: colors.textSecondary, fontSize: 14, lineHeight: 17, fontFamily: font.w600 },

  njoftim: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.kujdesBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F5D8A6",
  },
  njoftimIkona: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFE3B3",
    alignItems: "center",
    justifyContent: "center",
  },
  njoftimTitulli: { color: "#6B3F0A", fontSize: 16, lineHeight: 21, fontFamily: font.w800 },
  njoftimTeksti: { color: colors.kujdes, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },

  karta: { backgroundColor: colors.white, borderRadius: 22, padding: 18, gap: 10, ...hija.karta },
  kartaVizites: { backgroundColor: colors.white, borderRadius: 22, overflow: "hidden", ...hija.karta },
  vizitaFoto: { height: 120 },
  vizitaEtiketa: {
    position: "absolute",
    left: 12,
    top: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(14,47,60,0.72)",
  },
  vizitaEtiketaTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w800, letterSpacing: 0.8 },
  vizitaTrupi: { padding: 16, gap: 10 },
  vizitaTitujt: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  kicker: { color: colors.teal, fontSize: 12, lineHeight: 16, fontFamily: font.w700, letterSpacing: 1.5 },
  titulli: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 16, lineHeight: 21, fontFamily: font.w500 },
  hapat: { marginVertical: 4 },
  kartaFund: {
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#E3EAF0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kartaFundTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  shigjeta: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },

  katalogu: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  sherbimi: { width: "48.5%", backgroundColor: colors.white, borderRadius: 22, overflow: "hidden", ...hija.karta },
  sherbimiNen: { color: colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: font.w500 },
  sherbimiFund: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 6 },
  sherbimiCmimi: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w700 },
  sherbimiCmimiVlera: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  sherbimiShigjeta: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  kursen: {
    position: "absolute",
    top: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.amber,
  },
  kursenTeksti: { color: colors.ink, fontSize: 12, fontFamily: font.w800 },
  veprimiFoto: { height: 104 },
  veprimiIkona: {
    position: "absolute",
    left: 12,
    bottom: -16,
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: colors.white,
  },
  veprimiTrupi: { paddingHorizontal: 12, paddingTop: 24, paddingBottom: 12, gap: 4, flex: 1 },
  veprimiTitulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800 },

  siKarta: { backgroundColor: colors.ikonaBg, borderRadius: 22, padding: 16, gap: 14 },
  siRreshti: { flexDirection: "row" },
  siHapi: { flex: 1, alignItems: "center", gap: 4 },
  siIkonaRreshti: { flexDirection: "row", alignItems: "center", width: "100%", marginBottom: 4 },
  siVija: { flex: 1, height: 2, backgroundColor: "#B8CCD4" },
  siIkona: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  siNumri: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.amber,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.ikonaBg,
  },
  siNumriTeksti: { color: colors.ink, fontSize: 12, fontFamily: font.w800 },
  siTitulli: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800, textAlign: "center" },
  siTeksti: { color: colors.textSecondary, fontSize: 14, lineHeight: 17, fontFamily: font.w500, textAlign: "center" },

  rrjedha: { marginHorizontal: -20 },
  rrjedhaBrenda: { paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  prona: { width: 170, backgroundColor: colors.white, borderRadius: 20, padding: 8, gap: 8, ...hija.karta },
  pronaFoto: { height: 110, borderRadius: 14, overflow: "hidden" },
  pronaVendi: {
    position: "absolute",
    left: 8,
    bottom: 8,
    maxWidth: 140,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(23,63,78,0.82)",
  },
  pronaVendiTeksti: { color: colors.white, fontSize: 12, fontFamily: font.w700, flexShrink: 1 },
  pronaEmri: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w800, paddingHorizontal: 4, minHeight: 42 },
  pronaFund: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 4, paddingBottom: 4 },
  pronaCta: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
  shtoProne: {
    width: 150,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#9FB6C0",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    gap: 6,
  },
  shtoRrethi: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  shtoTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  shtoNen: { color: colors.textSecondary, fontSize: 14, textAlign: "center", fontFamily: font.w400 },

  besimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#CFE5DF",
    backgroundColor: colors.white,
  },
  besimiIkona: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.okBg,
    alignItems: "center",
    justifyContent: "center",
  },
  besimiTitulli: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w800 },
  besimiTeksti: { flex: 1, color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
});
