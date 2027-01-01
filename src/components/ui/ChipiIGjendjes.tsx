import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, font } from "@/constants/ureza";

import { UrezaIcon, type IconName } from "../UrezaIcon";

// One of the professor's five building blocks: the state chip. A state is always colour + icon +
// word, never colour alone. Five tones, one meaning each:
//   gati      done, fine (Raporti gati, Miratuar, Miku i verifikuar)
//   pret      waiting for someone (Pret pranimin, Kërkuar)
//   problem   something is wrong (Problem, Kundërshtuar)
//   info      in progress (Pranuar, Në vizitë)
//   neutral   nothing to say (Pa kontrolluar)
export type ToniIGjendjes = "gati" | "pret" | "problem" | "info" | "neutral";

export const TONET_E_GJENDJES: Record<ToniIGjendjes, { bg: string; fg: string; ikona: IconName }> = {
  gati: { bg: colors.okBg, fg: colors.ok, ikona: "check" },
  pret: { bg: colors.kujdesBg, fg: colors.kujdes, ikona: "clock" },
  problem: { bg: colors.errorBg, fg: colors.error, ikona: "warning" },
  info: { bg: colors.ikonaBg, fg: colors.petrol, ikona: "pin" },
  neutral: { bg: colors.neutralBg, fg: colors.neutral, ikona: "close" },
};

export function ChipiIGjendjes({
  toni,
  teksti,
  ikona,
  madhesia = "e_vogel",
  style,
}: {
  toni: ToniIGjendjes;
  teksti: string;
  ikona?: IconName; // a more exact icon than the tone's own (e.g. "shield" for a verified Miku)
  madhesia?: "e_vogel" | "e_madhe";
  style?: StyleProp<ViewStyle>;
}) {
  const t = TONET_E_GJENDJES[toni];
  const madh = madhesia === "e_madhe";
  return (
    <View style={[styles.chip, madh && styles.chipMadh, { backgroundColor: t.bg }, style]} accessible accessibilityLabel={teksti}>
      <UrezaIcon name={ikona ?? t.ikona} size={madh ? 16 : 13} color={t.fg} strokeWidth={2.6} />
      <Text style={[styles.teksti, madh && styles.tekstiMadh, { color: t.fg }]} numberOfLines={1}>
        {teksti}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 26,
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 13,
    maxWidth: "100%",
  },
  chipMadh: { minHeight: 32, paddingVertical: 2, paddingHorizontal: 12, borderRadius: 16, gap: 6 },
  teksti: { flexShrink: 1, fontSize: 12, fontFamily: font.w800 },
  tekstiMadh: { fontSize: 14 },
});
