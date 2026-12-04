import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { FotoEPrones } from "@/components/FotoEPrones";
import { TrupiIRaportit } from "@/components/RaportiNeGjuhen";
import { UrezaIcon } from "@/components/UrezaIcon";
import { colors, font, hija } from "@/constants/ureza";
import { AFATI_KUNDERSHTIMIT_ORE } from "@/lib/kushtet";
import { useProfili, type Gjuha } from "@/lib/profili";
import { shkruajRaportin } from "@/lib/raporti";
import { RAPORTI_SHEMBULL, gjejSherbimin } from "@/lib/sherbimet";
import type { LlojiVizites } from "@/lib/vizitat";

// A sample report before the first payment (idea from the US home-watch services): what the client
// gets after a visit, written by the same code as a real report, from fictional data only.
// No photo of a real place, no real name, nothing saved. A plain first look; the design is
// Tringa's issue.
export default function RaportiShembull() {
  const router = useRouter();
  const { cilesimet } = useProfili();
  const params = useLocalSearchParams<{ lloji?: string; sherbimi?: string }>();
  const lloji: LlojiVizites = params.lloji === "kujdes" ? "kujdes" : "inspektim";
  const sherbimi = gjejSherbimin(params.sherbimi);
  const [gjuha, setGjuha] = useState<Gjuha>(cilesimet.gjuha);

  const { raporti, konteksti } = RAPORTI_SHEMBULL[lloji];
  const shkruar = shkruajRaportin(raporti, konteksti, gjuha);
  const fotot = lloji === "kujdes" ? (["prindert", "prindert"] as const) : (["shtepi", "shtepi", "shtepi"] as const);

  return (
    <EkraniMeHero
      kicker="RAPORT SHEMBULL"
      title="Çka merr pas vizitës"
      subtitle="Të dhëna fiktive, të shkruara si një raport i vërtetë."
      kthehu={{ etiketa: "Mbrapa", onPress: () => router.back() }}
    >
      <View style={styles.shenim}>
        <UrezaIcon name="eye" size={18} color={colors.kujdes} />
        <Text style={styles.shenimTeksti}>Shembull · asnjë vizitë e vërtetë, asnjë person i vërtetë</Text>
      </View>

      <View style={styles.karta}>
        <Text style={styles.titulli}>Dëshmitë</Text>
        <View style={styles.fotot}>
          {fotot.map((f, i) => (
            <View key={i} style={styles.foto}>
              <FotoEPrones lloji={f} />
            </View>
          ))}
        </View>
        <View style={styles.chipat}>
          <Chip ikona="pin" teksti="GPS te prona" />
          <Chip ikona="camera" teksti={`${konteksti.fotot} foto live`} />
          <Chip ikona="mic" teksti={`Zë ${Math.floor((konteksti.zeriSekonda ?? 0) / 60)}:${String((konteksti.zeriSekonda ?? 0) % 60).padStart(2, "0")}`} />
        </View>
        <Text style={styles.nen}>
          Fotot merren vetëm nga kamera gjatë vizitës, me kohën dhe vendin. Te prindërit vetëm me pëlqimin e tyre.
        </Text>
      </View>

      <TrupiIRaportit shkruar={shkruar} gjuha={gjuha} onGjuha={setGjuha} lloji={lloji} pelqimiVizituarit={lloji === "kujdes" ? "po" : null} />

      <View style={styles.karta}>
        <Text style={styles.titulli}>Pastaj vendos ti</Text>
        <Text style={styles.nen}>
          E miraton raportin, ose e kundërshton brenda {AFATI_KUNDERSHTIMIT_ORE} orëve me arsyen. Admini i Urëzës i shqyrton dëshmitë.
        </Text>
      </View>

      {sherbimi ? (
        <Pressable
          style={styles.primary}
          onPress={() =>
            router.push({
              pathname: "/kerko-vizite",
              params: { lloji: sherbimi.lloji, sherbimi: sherbimi.id, ...(sherbimi.paketa ? { paketa: "dy" } : {}) },
            })
          }
          accessibilityRole="button"
        >
          <Text style={styles.primaryTeksti}>{sherbimi.paketa ? "Zgjidh paketën" : "Kërko këtë vizitë"}</Text>
          <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.3} />
        </Pressable>
      ) : null}
    </EkraniMeHero>
  );
}

function Chip({ ikona, teksti }: { ikona: "pin" | "camera" | "mic"; teksti: string }) {
  return (
    <View style={styles.chip}>
      <UrezaIcon name={ikona} size={14} color={colors.petrol} strokeWidth={2.4} />
      <Text style={styles.chipTeksti}>{teksti}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shenim: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.kujdesBg,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.kujdes,
  },
  shenimTeksti: { flex: 1, color: colors.kujdes, fontSize: 14, fontFamily: font.w700 },
  karta: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 10, ...hija.karta },
  titulli: { color: colors.ink, fontSize: 17, fontFamily: font.w800 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  fotot: { flexDirection: "row", gap: 8 },
  foto: { flex: 1, height: 84, borderRadius: 14, overflow: "hidden" },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: colors.ikonaBg },
  chipTeksti: { color: colors.petrol, fontSize: 12, fontFamily: font.w800 },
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
