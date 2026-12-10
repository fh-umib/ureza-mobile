import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { colors, hija, rrezja } from "@/constants/ureza";

// One of the professor's five building blocks: the card. White on the screen's background, or
// "letra" (paper) for what reads like a document (a report). One radius and one shadow everywhere.
export function Karta({
  children,
  letra = false,
  style,
}: {
  children: ReactNode;
  letra?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.karta, letra && styles.letra, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  karta: { backgroundColor: colors.white, borderRadius: rrezja.karta, padding: 16, gap: 12, ...hija.karta },
  letra: { backgroundColor: colors.letra, borderWidth: 1, borderColor: "#E6DFCF", shadowOpacity: 0, elevation: 0 },
});
