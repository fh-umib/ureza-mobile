import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UrezaIcon, type IconName } from "@/components/UrezaIcon";
import { UrezaLogo } from "@/components/UrezaLogo";
import { colors, font, rrezja } from "@/constants/ureza";
import { VIZITA_E_PARE_TEKST } from "@/lib/kushtet";

// Welcome screen (the professor's brand proposal, 9 Dec 2026): on paper, like a document. The
// mark with the name, the kit's house illustration from edge to edge, the promise in one line, the
// three proofs a Miku brings, and one small line with the price of the first visit above the
// button, so a newcomer knows what it costs before they start. No starry sky and no bridge with
// towers. The roles are explained on the next screen ("Kush je ti?").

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

        <Animated.View entering={FadeIn.delay(120).duration(700)} style={styles.ilustrimi}>
          <Image
            source={require("@/assets/images/ilustrimi-shtepia.jpg")}
            style={styles.ilustrimiFoto}
            contentFit="cover"
            accessibilityLabel="Ilustrim i një shtëpie buzë rrugës"
          />
        </Animated.View>

        <Animated.Text entering={FadeInDown.delay(220).duration(600)} style={styles.titulli} accessibilityRole="header">
          Shtëpia jote, e vizituar dhe e dokumentuar.
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(300).duration(600)} style={styles.nentitulli}>
          Jeton jashtë vendit? Një vizitor i besuar në Kosovë e kontrollon shtëpinë tënde dhe i viziton prindërit për
          ty.
        </Animated.Text>

        <Animated.View
          entering={FadeInDown.delay(360).duration(600)}
          style={styles.deshmite}
          accessible
          accessibilityLabel="Çdo vizitë vjen me GPS, foto live dhe zë"
        >
          {DESHMITE.map((d) => (
            <View key={d.emri} style={styles.deshmia}>
              <UrezaIcon name={d.ikona} size={14} color={colors.petrol} strokeWidth={2.4} />
              <Text style={styles.deshmiaTeksti}>{d.emri}</Text>
            </View>
          ))}
        </Animated.View>
      </ScrollView>

      <Animated.View
        entering={FadeInUp.delay(380).duration(600)}
        style={[styles.fundi, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}
      >
        {/* the price in one small line above the button, so there is no surprise later */}
        <View
          style={styles.cmimi}
          accessible
          accessibilityLabel={`${VIZITA_E_PARE_TEKST}. Paguan pasi e sheh raportin.`}
        >
          <Text style={styles.cmimiEuro}>€</Text>
          <Text style={styles.cmimiTeksti}>{VIZITA_E_PARE_TEKST} · paguan pasi e sheh raportin</Text>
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
  ilustrimi: { marginHorizontal: -24, marginBottom: 6 },
  ilustrimiFoto: { width: "100%", aspectRatio: 3 / 2 },
  titulli: { color: colors.ink, fontSize: 34, lineHeight: 40, fontFamily: font.serif700, letterSpacing: -0.3 },
  nentitulli: { color: colors.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: font.w500 },
  deshmite: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  deshmia: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.ikonaBg,
  },
  deshmiaTeksti: { color: colors.petrol, fontSize: 14, fontFamily: font.w700 },
  fundi: { paddingHorizontal: 24, paddingTop: 12, gap: 12, backgroundColor: colors.letra },
  cmimi: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  cmimiEuro: { color: colors.petrol, fontSize: 14, fontFamily: font.w800 },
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
