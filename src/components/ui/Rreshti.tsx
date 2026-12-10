import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, font, rrezja } from "@/constants/ureza";

import { UrezaIcon, type IconName } from "../UrezaIcon";

// One of the professor's five building blocks: the list row. An icon in a soft tile, a title, an
// optional line under it, and on the right a state chip or an arrow. With `onPress` the whole row is
// a button (at least 52 px) and gets the arrow; without, it only shows.
export function Rreshti({
  ikona,
  titulli,
  nen,
  djathtas,
  onPress,
  ndarje = false,
  accessibilityLabel,
}: {
  ikona?: IconName;
  titulli: string;
  nen?: string;
  djathtas?: ReactNode; // e.g. a <ChipiIGjendjes />
  onPress?: () => void;
  ndarje?: boolean; // a thin line above, inside a card
  accessibilityLabel?: string;
}) {
  const brenda = (
    <>
      {ikona ? (
        <View style={styles.ikona}>
          <UrezaIcon name={ikona} size={18} color={colors.petrol} strokeWidth={2.3} />
        </View>
      ) : null}
      <View style={styles.tekst}>
        <Text style={styles.titulli}>{titulli}</Text>
        {nen ? <Text style={styles.nen}>{nen}</Text> : null}
      </View>
      {djathtas}
      {onPress ? <UrezaIcon name="chevron" size={18} color={colors.petrol} strokeWidth={2.4} /> : null}
    </>
  );
  const etiketa = accessibilityLabel ?? [titulli, nen].filter(Boolean).join(". ");
  return onPress ? (
    <Pressable
      style={({ pressed }) => [styles.rreshti, ndarje && styles.ndarje, pressed && styles.shtypur]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiketa}
    >
      {brenda}
    </Pressable>
  ) : (
    <View style={[styles.rreshti, ndarje && styles.ndarje]} accessible accessibilityLabel={etiketa}>
      {brenda}
    </View>
  );
}

const styles = StyleSheet.create({
  rreshti: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  ndarje: { borderTopWidth: 1, borderTopColor: colors.background },
  shtypur: { opacity: 0.85 },
  ikona: { width: 36, height: 36, borderRadius: rrezja.ikona, backgroundColor: colors.ikonaBg, alignItems: "center", justifyContent: "center" },
  tekst: { flex: 1, minWidth: 0, gap: 2 },
  titulli: { color: colors.ink, fontSize: 16, lineHeight: 21, fontFamily: font.w700 },
  nen: { color: colors.textSecondary, fontSize: 14, lineHeight: 19, fontFamily: font.w500 },
});
