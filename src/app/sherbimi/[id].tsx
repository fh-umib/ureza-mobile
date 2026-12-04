import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FotoEPrones } from "@/components/FotoEPrones";
import { UrezaIcon } from "@/components/UrezaIcon";
import { GjendjaBosh } from "@/components/ui/GjendjaBosh";
import { colors, font, hija } from "@/constants/ureza";
import { AFATI_KUNDERSHTIMIT_ORE, PAKETAT, PJESA_E_MIKUT } from "@/lib/kushtet";
import { gjejSherbimin } from "@/lib/sherbimet";

// One service of the catalog on Ballina (src/lib/sherbimet.ts): what it is, what it includes and
// what not, its price, how it goes, and a sample report, before the client fills in the request.
// A plain first look; the design is Tringa's issue.
export default function FaqjaESherbimit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = gjejSherbimin(id);
  const mbrapa = { etiketa: "Mbrapa", onPress: () => router.back() };

  if (!s) {
    return (
      <EkraniMeHero kicker="SHËRBIMI" title="Nuk u gjet" kthehu={mbrapa}>
        <GjendjaBosh titulli="Ky shërbim nuk ekziston" teksti="Kthehu te Ballina dhe zgjidh një shërbim." />
      </EkraniMeHero>
    );
  }

  const kerko = () =>
    router.push({
      pathname: "/kerko-vizite",
      params: { lloji: s.lloji, sherbimi: s.id, ...(s.paketa ? { paketa: "dy" } : {}) },
    });

  return (
    <EkraniMeHero kicker="SHËRBIMI" title={s.titulli} subtitle={s.nentitulli} kthehu={mbrapa}>
      <View style={styles.foto}>
        <FotoEPrones lloji={s.prona} />
      </View>

      <View style={styles.karta}>
        <Text style={styles.cmimi}>
          {s.paketa ? `nga ${s.cmimiNga} € vizita` : `${s.cmimiNga} € për vizitë`}
        </Text>
        {s.paketa ? (
          (Object.keys(PAKETAT) as (keyof typeof PAKETAT)[]).map((k) => (
            <Text key={k} style={styles.nen}>
              {PAKETAT[k].emri} ({PAKETAT[k].shkurt.toLowerCase()}): {PAKETAT[k].cmimiGjithsej} €
            </Text>
          ))
        ) : (
          <Text style={styles.nen}>Paguhet vetëm vizita e kryer. Anulimi falas derisa ta pranojë një Miku.</Text>
        )}
        <Text style={styles.nen}>Miku merr {PJESA_E_MIKUT} € për çdo vizitë.</Text>
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli}>Çka përfshin</Text>
        {s.perfshin.map((p) => (
          <Rresht key={p} ikona="check" ngjyra={colors.ok} teksti={p} />
        ))}
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli}>Çka nuk përfshin</Text>
        {s.nukPerfshin.map((p) => (
          <Rresht key={p} ikona="close" ngjyra={colors.neutral} teksti={p} />
        ))}
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli}>Si shkon</Text>
        {[
          "Zgjedh pronën dhe ditën; udhëzimet janë të shkruara, mund t'i ndryshosh.",
          "Një Miku i verifikuar e pranon dhe shkon te prona.",
          "Miku dërgon foto të drejtpërdrejta, GPS, zë dhe listën e kontrollit.",
          `Ti e lexon raportin në gjuhën tënde dhe e miraton, ose e kundërshton brenda ${AFATI_KUNDERSHTIMIT_ORE} orëve.`,
        ].map((t, i) => (
          <View key={t} style={styles.hapi}>
            <View style={styles.numri}>
              <Text style={styles.numriTeksti}>{i + 1}</Text>
            </View>
            <Text style={[styles.tekst, styles.flex]}>{t}</Text>
          </View>
        ))}
      </View>

      <Pressable
        style={styles.dytesor}
        onPress={() => router.push({ pathname: "/raporti-shembull", params: { lloji: s.lloji, sherbimi: s.id } })}
        accessibilityRole="button"
      >
        <UrezaIcon name="doc" size={20} color={colors.petrol} />
        <Text style={styles.dytesorTeksti}>Shiko një raport shembull</Text>
      </Pressable>

      <Pressable style={styles.primary} onPress={kerko} accessibilityRole="button">
        <Text style={styles.primaryTeksti}>{s.paketa ? "Zgjidh paketën" : "Kërko këtë vizitë"}</Text>
        <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.3} />
      </Pressable>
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
  foto: { height: 180, borderRadius: 22, overflow: "hidden" },
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 8, ...hija.karta },
  cmimi: { color: colors.ink, fontSize: 26, fontFamily: font.w800 },
  titulli: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  tekst: { color: colors.ink, fontSize: 15, lineHeight: 21, fontFamily: font.w500 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  flex: { flex: 1 },
  rresht: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  hapi: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  numri: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  numriTeksti: { color: colors.petrol, fontSize: 13, fontFamily: font.w800 },
  dytesor: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: colors.petrol,
    backgroundColor: colors.white,
  },
  dytesorTeksti: { color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: colors.petrol,
  },
  primaryTeksti: { color: colors.white, fontSize: 17, fontFamily: font.w800 },
});
