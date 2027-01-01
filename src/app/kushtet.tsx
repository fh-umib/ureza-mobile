import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EkraniMeHero } from "@/components/EkraniMeHero";
import { KartaEKushteve } from "@/components/KartaEKushteve";
import { UrezaIcon } from "@/components/UrezaIcon";
import { colors, font } from "@/constants/ureza";
import { CMIMI_TEKST, KUSHTET, KUSHTET_VERSIONI, NDARJA_TEKST } from "@/lib/kushtet";
import { dataEPlote } from "@/lib/vizitat";
import { kthehu } from "@/lib/kthehu";

// "Kushtet e vizitës": what a visit includes, the price and its split, who is responsible, the
// report and the 48 hours to object, consent and privacy. Opened from the request form, Ballina,
// Profili and the Miku's first steps. The full text is the contract of each visit (/kontrata/[id]).
export default function Kushtet() {
  const router = useRouter();

  return (
    <EkraniMeHero
      kicker="URËZA"
      title="Kushtet"
      subtitle={`${CMIMI_TEKST} për vizitë · pa surpriza.`}
      kthehu={{ etiketa: "Mbrapa", onPress: kthehu }}
    >
      <View style={styles.cmimi}>
        <View>
          <Text style={styles.cmimiKicker}>ÇMIMI PËR VIZITË</Text>
          <Text style={styles.cmimiVlera}>{CMIMI_TEKST}</Text>
          <Text style={styles.cmimiNdarja}>{NDARJA_TEKST}</Text>
        </View>
        <View style={styles.cmimiPikat}>
          <Pika tekst="GPS + foto + zë" />
          <Pika tekst="Raport me shkrim" />
          <Pika tekst="48 orë për kundërshtim" />
        </View>
      </View>

      {KUSHTET.map((s) => (
        <KartaEKushteve key={s.titulli} seksioni={s} />
      ))}

      <Pressable
        style={({ pressed }) => [styles.lidhje, pressed && styles.shtypur]}
        onPress={() => router.push("/privatesia")}
        accessibilityRole="link"
      >
        <UrezaIcon name="shield" size={20} color={colors.petrol} strokeWidth={2.2} />
        <Text style={styles.lidhjeTeksti}>Njoftimi për privatësi</Text>
        <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} />
      </Pressable>

      <Text style={styles.versioni}>Versioni i kushteve: {dataEPlote(KUSHTET_VERSIONI)}</Text>
    </EkraniMeHero>
  );
}

function Pika({ tekst }: { tekst: string }) {
  return (
    <View style={styles.cmimiPika}>
      <UrezaIcon name="check" size={14} color={colors.letra} strokeWidth={2.8} />
      <Text style={styles.cmimiPikaTeksti}>{tekst}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cmimi: {
    backgroundColor: colors.hero,
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  cmimiKicker: { color: colors.letra, fontSize: 12, fontFamily: font.w800, letterSpacing: 1.4 },
  cmimiVlera: { color: colors.white, fontSize: 34, lineHeight: 46, fontFamily: font.w800 },
  cmimiNdarja: { color: colors.onHeroText, fontSize: 12, lineHeight: 16, fontFamily: font.w600, maxWidth: 150 },
  cmimiPikat: { gap: 6, flexShrink: 1 },
  cmimiPika: { flexDirection: "row", alignItems: "center", gap: 6 },
  cmimiPikaTeksti: { color: colors.onHeroText, fontSize: 14, fontFamily: font.w600, flexShrink: 1 },
  lidhje: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  lidhjeTeksti: { flex: 1, color: colors.petrol, fontSize: 16, fontFamily: font.w800 },
  shtypur: { opacity: 0.85 },
  versioni: { color: colors.textSecondary, fontSize: 14, textAlign: "center", fontFamily: font.w400 },
});
