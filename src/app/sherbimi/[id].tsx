import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FotoEPrones } from "@/components/FotoEPrones";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { Butoni } from "@/components/ui/Butoni";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { AFATI_KUNDERSHTIMIT_ORE, CMIMI_EURO, PAKETAT, PJESA_E_MIKUT } from "@/lib/kushtet";
import { useTekstet } from "@/i18n";
import { gjejSherbimin } from "@/lib/sherbimet";
import { kthehu } from "@/lib/kthehu";

// One service of the catalog on Ballina (src/lib/sherbimet.ts): what it is, what it includes and
// what not, its price, how it goes, and a sample report, before the client fills in the request.
// The photo on top, the price clearly (both packages side by side for the monthly one), what is
// included and what is not as two cards that never look alike, the four steps as a short line,
// and the two buttons: a quiet sample report, a strong request.
export default function FaqjaESherbimit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = gjejSherbimin(id);
  const t = useTekstet();
  const f = t.sherbimiFaqja;
  const mbrapa = { etiketa: t.vizita.mbrapa, onPress: kthehu };

  if (!s) {
    return (
      <EkraniMeHero kicker={f.kicker} title={f.paGjetur} kthehu={mbrapa}>
        <GjendjaBosh titulli={f.paGjeturTitulli} teksti={f.paGjeturTeksti} />
      </EkraniMeHero>
    );
  }

  const kerko = (paketa: keyof typeof PAKETAT = "dy") =>
    router.push({
      pathname: "/kerko-vizite",
      params: { lloji: s.lloji, sherbimi: s.id, ...(s.paketa ? { paketa } : {}) },
    });

  const ngjyra = s.lloji === "kujdes" ? colors.teal : colors.petrol;
  const IKONAT: IconName[] = ["home", "shield", "camera", "check"];
  const hapat = f.hapat(AFATI_KUNDERSHTIMIT_ORE).map((teksti, i) => ({ ikona: IKONAT[i], teksti }));
  const emri = t.sherbimet[s.id];
  const lista = f.lista[s.id];

  return (
    <EkraniMeHero kicker={f.kicker} title={emri.titulli} subtitle={emri.nentitulli} kthehu={mbrapa}>
      <View style={styles.foto}>
        <FotoEPrones lloji={s.prona} sherbimi={s.id} />
        <View style={[styles.fotoIkona, { backgroundColor: ngjyra }]}>
          <UrezaIcon name={s.ikona} size={22} color={colors.white} strokeWidth={2.3} />
        </View>
      </View>

      {/* the price: one clear number, or the two packages side by side with what they save */}
      <View style={styles.karta}>
        {s.paketa ? (
          <>
            <Text style={styles.kicker}>{f.cmimiPaketa}</Text>
            <View style={styles.paketat}>
              {(Object.keys(PAKETAT) as (keyof typeof PAKETAT)[]).map((k) => {
                const p = PAKETAT[k];
                const pe = t.kerko.paketat[k];
                const kursen = (CMIMI_EURO - p.cmimiVizites) * p.vizita;
                return (
                  <Pressable
                    key={k}
                    style={({ pressed }) => [styles.paketa, pressed && styles.shtypur]}
                    onPress={() => kerko(k)}
                    accessibilityRole="button"
                    accessibilityLabel={f.paketaEtiketa(pe.emri, pe.shkurt, p.cmimiGjithsej, p.cmimiVizites, kursen)}
                  >
                    <Text style={styles.paketaEmri}>{pe.emri}</Text>
                    <Text style={styles.nen}>{pe.shkurt}</Text>
                    <Text style={styles.paketaCmimi}>{p.cmimiGjithsej} €</Text>
                    <Text style={styles.nen}>{f.vizitaKushton(p.cmimiVizites)}</Text>
                    <View style={styles.kursen}>
                      <UrezaIcon name="sparkle" size={11} color={colors.ok} strokeWidth={2.6} />
                      <Text style={styles.kursenTeksti}>{f.kurseni(kursen)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <Text style={styles.kicker}>{f.cmimi}</Text>
            <Text style={styles.cmimi}>
              {s.cmimiNga} €<Text style={styles.cmimiNen}>{f.perVizite}</Text>
            </Text>
            <Text style={styles.nen}>{f.paguhet}</Text>
          </>
        )}
        <View style={styles.mikuRresht}>
          <UrezaIcon name="compass" size={14} color={colors.teal} strokeWidth={2.4} />
          <Text style={styles.nen}>{f.mikuMerr(PJESA_E_MIKUT)}</Text>
        </View>
      </View>

      <View style={[styles.karta, styles.kartaPerfshin]}>
        <View style={styles.krye}>
          <View style={[styles.kryeIkona, { backgroundColor: colors.white }]}>
            <UrezaIcon name="check" size={16} color={colors.ok} strokeWidth={2.8} />
          </View>
          <Text style={[styles.titulli, { color: colors.ok }]} accessibilityRole="header">
            {f.perfshinTitulli}
          </Text>
        </View>
        {lista.perfshin.map((p) => (
          <Rresht key={p} ikona="check" ngjyra={colors.ok} teksti={p} />
        ))}
      </View>

      <View style={[styles.karta, styles.kartaNuk]}>
        <View style={styles.krye}>
          <View style={[styles.kryeIkona, { backgroundColor: colors.white }]}>
            <UrezaIcon name="close" size={16} color={colors.neutral} strokeWidth={2.8} />
          </View>
          <Text style={[styles.titulli, { color: colors.neutral }]} accessibilityRole="header">
            {f.nukPerfshinTitulli}
          </Text>
        </View>
        {lista.nukPerfshin.map((p) => (
          <Rresht key={p} ikona="close" ngjyra={colors.neutral} teksti={p} />
        ))}
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli} accessibilityRole="header">
          {f.siShkon}
        </Text>
        {hapat.map((h, i) => (
          <View key={h.teksti} style={styles.hapi}>
            <View style={styles.hapiMajtas}>
              <View style={[styles.numri, { backgroundColor: ngjyra }]}>
                <UrezaIcon name={h.ikona} size={15} color={colors.white} strokeWidth={2.4} />
              </View>
              {i < hapat.length - 1 ? <View style={styles.vija} /> : null}
            </View>
            <View style={styles.hapiTrupi}>
              <Text style={styles.hapiNr}>{f.hapi(i + 1)}</Text>
              <Text style={styles.tekst}>{h.teksti}</Text>
            </View>
          </View>
        ))}
      </View>

      <Butoni
        etiketa={f.raportiShembull}
        varianti="dytesor"
        ikonaMajtas="doc"
        onPress={() => router.push({ pathname: "/raporti-shembull", params: { lloji: s.lloji, sherbimi: s.id } })}
      />
      <Butoni etiketa={s.paketa ? f.zgjidhPaketen : f.kerkoKete} ikona="arrow" onPress={() => kerko()} />
    </EkraniMeHero>
  );
}

function Rresht({ ikona, ngjyra, teksti }: { ikona: "check" | "close"; ngjyra: string; teksti: string }) {
  return (
    <View style={styles.rresht}>
      <UrezaIcon name={ikona} size={18} color={ngjyra} strokeWidth={2.6} />
      <Text style={[styles.tekst, styles.flex]}>{teksti}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  foto: { height: 210, borderRadius: rrezja.karta, overflow: "hidden" },
  fotoIkona: {
    position: "absolute",
    left: 14,
    bottom: 14,
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 10, ...hija.karta },
  kartaPerfshin: { backgroundColor: colors.okBg, shadowOpacity: 0 },
  kartaNuk: { backgroundColor: colors.neutralBg, shadowOpacity: 0 },
  krye: { flexDirection: "row", alignItems: "center", gap: 10 },
  kryeIkona: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  kicker: { color: colors.textSecondary, fontSize: 12, letterSpacing: 1.2, fontFamily: font.w800 },
  cmimi: { color: colors.ink, fontSize: 34, lineHeight: 42, fontFamily: font.w800 },
  cmimiNen: { color: colors.textSecondary, fontSize: 16, fontFamily: font.w700 },
  paketat: { flexDirection: "row", gap: 10 },
  shtypur: { opacity: 0.7 },
  paketa: { flex: 1, gap: 2, padding: 12, borderRadius: rrezja.kartaVogel, borderWidth: 1.5, borderColor: colors.line },
  paketaEmri: { color: colors.ink, fontSize: 14, lineHeight: 19, fontFamily: font.w800 },
  paketaCmimi: { color: colors.ink, fontSize: 26, lineHeight: 32, fontFamily: font.w800, marginTop: 4 },
  kursen: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    minHeight: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.okBg,
    marginTop: 6,
  },
  kursenTeksti: { color: colors.ok, fontSize: 12, fontFamily: font.w800 },
  mikuRresht: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 4 },
  titulli: { color: colors.ink, fontSize: 16, fontFamily: font.w800 },
  tekst: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w500 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
  flex: { flex: 1 },
  rresht: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  hapi: { flexDirection: "row", gap: 12 },
  hapiMajtas: { alignItems: "center" },
  numri: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  vija: { flex: 1, width: 2, minHeight: 16, backgroundColor: colors.line, marginVertical: 2 },
  hapiTrupi: { flex: 1, gap: 2, paddingBottom: 12 },
  hapiNr: { color: colors.textSecondary, fontSize: 12, fontFamily: font.w800, letterSpacing: 0.4 },
});
