import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FotoEPrones } from "@/components/FotoEPrones";
import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { UrezaLogo } from "@/components/UrezaLogo";
import { colors, font, hija, rrezja } from "@/constants/ureza";
import { CMIMI_I_PARE, CMIMI_TEKST, VIZITA_E_PARE_TEKST } from "@/lib/kushtet";

// Welcome screen (the professor's brand proposal, 9 Dec 2026): on paper, like a document. The
// mark with the name, the promise in one line, a house, the three proofs a Miku brings, and the
// price of a visit before the button, so a newcomer knows what it costs before they start. No
// starry sky and no bridge with towers. The roles are explained on the next screen ("Kush je ti?").

const DESHMITE: { ikona: IconName; emri: string }[] = [
  { ikona: "pin", emri: "GPS" },
  { ikona: "camera", emri: "Foto live" },
  { ikona: "mic", emri: "Zë" },
];

export default function Miresevini() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.permbajtja, { paddingTop: Math.max(insets.top, 24) + 12 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.duration(500)} style={styles.marka}>
          <UrezaLogo size={40} />
          <Text style={styles.markaEmri}>Urëza</Text>
        </Animated.View>

        <Animated.Text entering={FadeInDown.delay(120).duration(600)} style={styles.titulli} accessibilityRole="header">
          Shtëpia jote, e vizituar dhe e dokumentuar.
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(220).duration(600)} style={styles.nentitulli}>
          Jeton jashtë vendit? Një vizitor i besuar në Kosovë e kontrollon shtëpinë tënde dhe i viziton prindërit për
          ty.
        </Animated.Text>

        <Animated.View entering={FadeIn.delay(260).duration(700)} style={styles.foto}>
          <FotoEPrones lloji="shtepi" />
          <View style={styles.deshmite} accessible accessibilityLabel="Çdo vizitë vjen me GPS, foto live dhe zë">
            {DESHMITE.map((d) => (
              <View key={d.emri} style={styles.deshmia}>
                <UrezaIcon name={d.ikona} size={14} color={colors.petrol} strokeWidth={2.4} />
                <Text style={styles.deshmiaTeksti}>{d.emri}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      <Animated.View
        entering={FadeInUp.delay(380).duration(600)}
        style={[styles.fundi, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}
      >
        {/* the price before the button: the first visit, then the usual price, so no surprise later */}
        <View
          style={styles.cmimi}
          accessible
          accessibilityLabel={`${VIZITA_E_PARE_TEKST}, pastaj ${CMIMI_TEKST} për vizitë. Paguhet vetëm vizita e kryer.`}
        >
          <View style={styles.cmimiKrye}>
            <Text style={styles.cmimiVlera}>{CMIMI_I_PARE} €</Text>
            <Text style={styles.cmimiEtiketa}>vizita e parë</Text>
          </View>
          <Text style={styles.cmimiTeksti}>pastaj {CMIMI_TEKST} për vizitë · paguhet vetëm vizita e kryer</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.butoni, pressed && styles.shtypur]}
          onPress={() => router.push("/kush-je")}
          accessibilityRole="button"
          accessibilityLabel="Fillo"
        >
          <Text style={styles.butoniTeksti}>Fillo</Text>
          <UrezaIcon name="arrow" size={22} color={colors.white} strokeWidth={2.4} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.letra },
  permbajtja: { paddingHorizontal: 24, paddingBottom: 16, gap: 14 },
  marka: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  markaEmri: { color: colors.ink, fontSize: 20, fontFamily: font.w800, letterSpacing: 0.3 },
  titulli: { color: colors.ink, fontSize: 34, lineHeight: 40, fontFamily: font.serif700, letterSpacing: -0.3 },
  nentitulli: { color: colors.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: font.w500 },
  foto: { height: 240, borderRadius: rrezja.karta, overflow: "hidden", marginTop: 6, ...hija.karta },
  deshmite: { position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", gap: 8 },
  deshmia: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.letra,
  },
  deshmiaTeksti: { color: colors.ink, fontSize: 14, fontFamily: font.w700 },
  fundi: { paddingHorizontal: 24, paddingTop: 12, gap: 12, backgroundColor: colors.letra },
  cmimi: { gap: 2 },
  cmimiKrye: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  cmimiEtiketa: { color: colors.ink, fontSize: 16, fontFamily: font.w700 },
  cmimiVlera: { color: colors.ink, fontSize: 26, fontFamily: font.w800 },
  cmimiTeksti: { flexShrink: 1, color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  butoni: {
    height: 56,
    borderRadius: rrezja.butoni,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  shtypur: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  butoniTeksti: { color: colors.white, fontSize: 16, fontFamily: font.w800 },
});
